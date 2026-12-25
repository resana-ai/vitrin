// Shared server code for Resana web apps. The OAuth server still rotates each
// token once. Never put these settings, keys or results in a browser bundle.
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, randomUUID } from "node:crypto";
import type { Redis } from "ioredis";

type Pair = { access_token: string; refresh_token?: string };
const product = "vitrin";
const windowMs = 20_000;
const leaseMs = 20_000;
const pending = new Map<string, Promise<Pair | null>>();
const completed = new Map<string, { value: Pair; expires: number }>();
let connection: Promise<Redis> | undefined;

function configured() {
  const url = process.env.RESANA_RENEWAL_REDIS_URL;
  const secret = process.env.RESANA_RENEWAL_SECRET;
  if (!url && !secret) return null;
  if (!url || !/^rediss?:\/\//.test(url) || !secret || secret.length < 32) {
    throw new Error("Incomplete renewal store configuration");
  }
  return { url, secret };
}

async function connect(url: string) {
  const { Redis: Client } = await import("ioredis");
  const db = new Client(url, {
    lazyConnect: true, connectTimeout: 1500, commandTimeout: 1500,
    enableOfflineQueue: false, autoResendUnfulfilledCommands: false,
    maxRetriesPerRequest: 0, retryStrategy: () => null,
  });
  db.on("error", () => { /* Commands surface the outage. Never log Redis URLs or tokens. */ });
  db.once("end", () => { connection = undefined; });
  await db.connect();
  return db;
}

function store(url: string) {
  return (connection ??= connect(url).catch(() => {
    connection = undefined;
    throw new Error("Renewal store unavailable");
  }));
}

// Redis gets only opaque identifiers and short-lived authenticated ciphertext.
// A misconfigured replica cannot read a receipt or independently win the lock.
function slot(refresh: string) {
  return "resana:renew:v1:" + product + ":" + createHash("sha256").update(refresh).digest("hex");
}

function seal(value: Pair, key: Buffer) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const body = Buffer.concat([cipher.update(JSON.stringify(value), "utf8"), cipher.final()]);
  return "ok:" + Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64url");
}

function open<T extends Pair>(receipt: string, key: Buffer): T {
  const data = Buffer.from(receipt.slice(3), "base64url");
  const cipher = createDecipheriv("aes-256-gcm", key, data.subarray(0, 12));
  cipher.setAuthTag(data.subarray(12, 28));
  return JSON.parse(Buffer.concat([cipher.update(data.subarray(28)), cipher.final()]).toString("utf8")) as T;
}

const publish = `
  if redis.call("get", KEYS[1]) ~= ARGV[1] then return 0 end
  redis.call("set", KEYS[1], ARGV[2], "PX", ARGV[3])
  return 1
`;

async function shared<T extends Pair>(
  config: {url: string; secret: string}, refresh: string, exchange: () => Promise<T | null>, reuseOnly: boolean,
): Promise<T | null> {
  const db = await store(config.url);
  const id = slot(refresh);
  const key = createHmac("sha256", config.secret).update("resana-refresh-v1:" + product + ":").update(refresh).digest();
  const owner = "inflight:" + randomUUID();
  if (!reuseOnly && await db.set(id, owner, "PX", leaseMs, "NX")) {
    // Only the owner contacts Core. If the reply is lost, keep the lease
    // until timeout instead of immediately consuming the same token again.
    const tokens = await exchange();
    const receipt = tokens ? seal(tokens, key) : "revoked";
    const accepted = await db.eval(publish, 1, id, owner, receipt, windowMs);
    if (accepted === 1) return tokens;
    if (await db.get(id) === "revoked") return null;
    throw new Error("Renewal lease expired");
  }
  const deadline = Date.now() + leaseMs;
  do {
    const receipt = await db.get(id);
    if (!receipt || receipt === "revoked") {
      if (receipt) return null;
      break;
    }
    if (receipt.startsWith("ok:")) {
      const tokens = open<T>(receipt, key);
      if (tokens.refresh_token && await db.get(slot(tokens.refresh_token)) === "revoked") return null;
      return tokens;
    }
    if (!receipt.startsWith("inflight:")) break;
    await new Promise((resolve) => setTimeout(resolve, 50));
  } while (Date.now() < deadline);
  throw new Error("Renewal unavailable");
}

/** Share a single exchange between tabs. Refusal returns null. Outages throw
 * so that the handler can preserve its cookies and offer a retry. */
export async function shareRenewal<T extends Pair>(
  refresh: string, exchange: () => Promise<T | null>, reuseOnly = false,
): Promise<T | null> {
  const config = configured();
  if (config) return shared(config, refresh, exchange, reuseOnly);

  const now = Date.now();
  for (const [k, result] of completed) if (result.expires <= now) completed.delete(k);
  const existing = completed.get(refresh);
  if (existing) return existing.value as T;
  const running = pending.get(refresh);
  if (running) return running as Promise<T | null>;
  if (reuseOnly) throw new Error("Renewal unavailable");
  const task: Promise<T | null> = exchange().then((value) => {
    if (pending.get(refresh) !== task) return null;
    if (value) {
      const result = { value, expires: Date.now() + windowMs };
      completed.set(refresh, result);
      const timer = setTimeout(() => {
        if (completed.get(refresh) === result) completed.delete(refresh);
      }, windowMs);
      timer.unref?.();
    }
    return value;
  }).finally(() => {
    if (pending.get(refresh) === task) pending.delete(refresh);
  });
  pending.set(refresh, task);
  return task;
}

/** Invalidate an old result before asking Core to revoke the token family. */
export async function endRenewal(refresh: string): Promise<void> {
  pending.delete(refresh);
  for (const [k, { value }] of completed) {
    if (k === refresh || value.refresh_token === refresh) {
      completed.delete(k);
      if (value.refresh_token) pending.delete(value.refresh_token);
    }
  }
  const config = configured();
  if (!config) return;
  const db = await store(config.url);
  await db.set(slot(refresh), "revoked", "PX", windowMs + leaseMs);
}
