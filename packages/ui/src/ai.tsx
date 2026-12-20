"use client";

import {
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";

import { AgentMap, readMetrics } from "./agent-map";
import { failureReason, readReason, STOP_TEXT, type StopReason } from "./agent-stop";
import { useDraftField } from "./draft-field";

export type AiLang = "en" | "fa";
export type AiTone = "neutral" | "good" | "warn" | "risk";
export type AiTask = "summarize" | "classify" | "suggest" | "explain" | "draft";

export interface AiPoint {
  text: string;
  tone: AiTone;
}

export interface AiVerdict {
  value: string;
  confidence: number;
  rationale: string;
}

export interface AiAction {
  label: string;
  prompt: string;
}

export interface AiAssist {
  headline: string;
  points: AiPoint[];
  label: AiVerdict | null;
  actions: AiAction[];
  draft: string | null;
  source: "model" | "rules";
}

export interface AiLabelOption {
  value: string;
  title: string;
  description?: string;
  tone?: AiTone;
}

export interface AiRequest {
  product: string;
  surface: string;
  task: AiTask;
  locale: AiLang;
  title?: string;
  context: Record<string, unknown>;
  labels?: { value: string; description: string }[];
  instruction?: string;
  refresh?: boolean;
}

export interface AskDetail {
  goal?: string;
  brief?: boolean;
}

const ASK = "resana:copilot-ask";
const TONES: readonly AiTone[] = ["neutral", "good", "warn", "risk"];
const ENDPOINT = "/api/copilot";

const TEXT = {
  en: {
    title: "Resana Copilot",
    on: (product: string) => `Working with you in ${product}`,
    onPage: (product: string) => `Answers from this page of ${product}`,
    placeholderPage: "Ask about what is on this page",
    placeholder: "Ask about this page, or hand over the next step",
    send: "Send",
    close: "Close Copilot",
    newChat: "New chat",
    openFull: "Open the full Copilot",
    hello: "Ask about what you see, or let me take the next step.",
    helloNote: "I read what you can read here, and anything that changes something waits for your yes.",
    brief: "Brief me on this page",
    briefTitle: "This page, in brief",
    thinking: "Thinking",
    working: (tool: string) => `Working: ${tool}`,
    approval: "Needs your approval",
    approve: "Approve",
    reject: "Reject",
    approved: "Approved",
    rejected: "Rejected",
    failed: "Copilot could not finish this.",
    retry: "Try again",
    unavailable: "AI is not available right now.",
    did: (count: number) => `What I did (${count} ${count === 1 ? "step" : "steps"})`,
    note: "AI answers from what you can see. Check before you act.",
    you: "You",
    insight: "AI read",
    refresh: "Read again",
    explain: "Explain this",
    hide: "Hide",
    draft: "Draft with AI",
    drafting: "Writing",
    sure: (percent: number) => `${percent}% sure`,
    rules: "Without AI: a plain summary of the numbers",
    classified: "Sorted by AI",
  },
  fa: {
    title: "دستیار رسانا",
    on: (product: string) => `همراه شما در ${product}`,
    onPage: (product: string) => `پاسخ از همین صفحه‌ی ${product}`,
    placeholderPage: "درباره‌ی آنچه در این صفحه است بپرسید",
    placeholder: "درباره‌ی این صفحه بپرسید یا قدم بعدی را بسپارید",
    send: "ارسال",
    close: "بستن دستیار",
    newChat: "گفت‌وگوی تازه",
    openFull: "باز کردن دستیار کامل",
    hello: "درباره‌ی آنچه می‌بینید بپرسید، یا قدم بعدی را به من بسپارید.",
    helloNote: "هر چه شما اینجا می‌بینید من هم می‌خوانم، و هر تغییری منتظر تأیید شما می‌ماند.",
    brief: "خلاصه‌ی این صفحه",
    briefTitle: "این صفحه در یک نگاه",
    thinking: "در حال فکر کردن",
    working: (tool: string) => `در حال انجام: ${tool}`,
    approval: "نیازمند تأیید شما",
    approve: "تأیید",
    reject: "رد",
    approved: "تأیید شد",
    rejected: "رد شد",
    failed: "دستیار نتوانست این کار را تمام کند.",
    retry: "تلاش دوباره",
    unavailable: "هوش مصنوعی در حال حاضر در دسترس نیست.",
    did: (count: number) => `کارهایی که انجام دادم (${count} گام)`,
    note: "پاسخ هوش مصنوعی بر پایه‌ی آنچه می‌بینید. پیش از اقدام بررسی کنید.",
    you: "شما",
    insight: "برداشت هوش مصنوعی",
    refresh: "خواندن دوباره",
    explain: "توضیح بده",
    hide: "بستن",
    draft: "پیش‌نویس با هوش مصنوعی",
    drafting: "در حال نوشتن",
    sure: (percent: number) => `اطمینان ${percent}٪`,
    rules: "بدون هوش مصنوعی: خلاصه‌ی ساده‌ی عددها",
    classified: "دسته‌بندی با هوش مصنوعی",
  },
};

function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(" ");
}

function str(value: unknown, limit: number): string {
  return typeof value === "string" ? value.trim().slice(0, limit) : "";
}

function uid(): string {
  return `m${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function askCopilot(goal?: string): void {
  window.dispatchEvent(new CustomEvent<AskDetail>(ASK, { detail: goal ? { goal } : {} }));
}

export function briefPage(): void {
  window.dispatchEvent(new CustomEvent<AskDetail>(ASK, { detail: { brief: true } }));
}

export function sanitizeAssist(data: unknown): AiAssist | null {
  if (!data || typeof data !== "object") return null;
  const record = data as Record<string, unknown>;
  const points = (Array.isArray(record.points) ? record.points : [])
    .map((item): AiPoint => {
      const value = (item ?? {}) as Record<string, unknown>;
      const tone = TONES.includes(value.tone as AiTone) ? (value.tone as AiTone) : "neutral";
      return { text: str(value.text, 240).replace(/^(?:good|warn(?:ing)?|risk|neutral)\s*[:–-]\s*/i, ""), tone };
    })
    .filter((point) => point.text)
    .slice(0, 5);
  const actions = (Array.isArray(record.actions) ? record.actions : [])
    .map((item): AiAction => {
      const value = (item ?? {}) as Record<string, unknown>;
      return { label: str(value.label, 60), prompt: str(value.prompt, 300) };
    })
    .filter((action) => action.label && action.prompt)
    .slice(0, 3);
  const label = sanitizeVerdict(record.label);
  const headline = str(record.headline, 160);
  const draft = typeof record.draft === "string" && record.draft.trim().length <= 4000
    ? record.draft.trim() || null : null;
  if (!headline && !points.length && !label && !draft) return null;
  return { headline, points, label, actions, draft, source: record.source === "rules" ? "rules" : "model" };
}

export function sanitizeVerdict(data: unknown): AiVerdict | null {
  if (!data || typeof data !== "object") return null;
  const record = data as Record<string, unknown>;
  const value = str(record.value ?? record.label, 40);
  if (!value) return null;
  const raw = typeof record.confidence === "number" && Number.isFinite(record.confidence) ? record.confidence : 0;
  return { value, confidence: Math.min(1, Math.max(0, raw)), rationale: str(record.rationale, 240) };
}

async function send(url: string, init: RequestInit): Promise<{ status: number; data: unknown }> {
  try {
    const response = await fetch(url, {
      ...init,
      credentials: "same-origin",
      headers: { Accept: "application/json", ...(init.body ? { "Content-Type": "application/json" } : {}) },
    });
    const data: unknown = await response.json().catch(() => null);
    return { status: response.status, data };
  } catch {
    return { status: 0, data: null };
  }
}

export async function assist(endpoint: string, request: AiRequest, signal?: AbortSignal): Promise<AiAssist | null> {
  const { status, data } = await send(`${endpoint}/assist`, {
    method: "POST",
    body: JSON.stringify(request),
    ...(signal ? { signal } : {}),
  });
  return status === 200 ? sanitizeAssist(data) : null;
}

export function toolName(tool: string): string {
  const [head = "", ...rest] = tool.split(".");
  const name = (rest.length ? rest.join(" ") : head).replace(/[_-]+/g, " ").trim();
  if (!rest.length) return name;
  return `${head.charAt(0).toUpperCase()}${head.slice(1)} · ${name}`;
}

function Icon({ d, className }: { d: string[]; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={className}
    >
      {d.map((path) => (
        <path key={path} d={path} />
      ))}
    </svg>
  );
}

const SPARK = [
  "M11 3l1.9 5.1L18 10l-5.1 1.9L11 17l-1.9-5.1L4 10l5.1-1.9z",
  "M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z",
];
const CLOSE = ["M6 6l12 12", "M18 6L6 18"];
const SEND = ["M12 19V5", "M6 11l6-6 6 6"];
const PLUS = ["M12 5v14", "M5 12h14"];
const EXTERNAL = ["M14 5h5v5", "M19 5l-8 8", "M18 14v4a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h4"];
const REFRESH = ["M20 11a8 8 0 1 0-2.3 5.7", "M20 5v6h-6"];
const CHECK = ["M5 12.5l4.5 4.5L19 7.5"];

function Inline({ text }: { text: string }) {
  const parts: ReactNode[] = [];
  const pattern = /(\*\*[^*\n]+\*\*|\*[^*\s][^*\n]*\*|`[^`\n]+`|\[[^\]\n]+\]\((?:https?:\/\/|\/)[^)\s]+\))/g;
  let last = 0;
  let key = 0;
  for (const match of text.matchAll(pattern)) {
    const token = match[0];
    const at = match.index ?? 0;
    if (at > last) parts.push(text.slice(last, at));
    if (token.startsWith("**")) parts.push(<strong key={key}>{token.slice(2, -2)}</strong>);
    else if (token.startsWith("*")) parts.push(<em key={key}>{token.slice(1, -1)}</em>);
    else if (token.startsWith("`")) parts.push(<code key={key}>{token.slice(1, -1)}</code>);
    else {
      const split = token.indexOf("](");
      const href = token.slice(split + 2, -1);
      const outside = !href.startsWith("/");
      parts.push(
        <a key={key} href={href} {...(outside ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
          {token.slice(1, split)}
        </a>,
      );
    }
    key += 1;
    last = at + token.length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return <>{parts}</>;
}

function cells(line: string): string[] {
  return line
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());
}

function Cell({ text }: { text: string }) {
  const lines = text.split(/\\n|<br\s*\/?>/).filter((line) => line.trim());
  return (
    <>
      {lines.map((line, index) => (
        <span key={index}>
          {index ? <br /> : null}
          <Inline text={line.trim()} />
        </span>
      ))}
    </>
  );
}

export function AiProse({ text }: { text: string }) {
  const blocks: ReactNode[] = [];
  let list: { ordered: boolean; items: { text: string; children: string[] }[] } | null = null;
  let para: string[] = [];
  let table: string[][] = [];
  let headed = false;
  const flushPara = () => {
    if (!para.length) return;
    blocks.push(
      <p key={blocks.length}>
        <Inline text={para.join(" ")} />
      </p>,
    );
    para = [];
  };
  const flushList = () => {
    if (!list) return;
    const items = list.items.map((item, index) => (
      <li key={index}>
        <Inline text={item.text} />
        {item.children.length ? (
          <ul>
            {item.children.map((child, at) => (
              <li key={at}>
                <Inline text={child} />
              </li>
            ))}
          </ul>
        ) : null}
      </li>
    ));
    blocks.push(list.ordered ? <ol key={blocks.length}>{items}</ol> : <ul key={blocks.length}>{items}</ul>);
    list = null;
  };
  const flushTable = () => {
    if (!table.length) return;
    const [head, ...rest] = headed ? table : [undefined, ...table];
    blocks.push(
      <div key={blocks.length} className="rai-table">
        <table>
          {head ? (
            <thead>
              <tr>
                {head.map((cell, index) => (
                  <th key={index} scope="col">
                    <Cell text={cell} />
                  </th>
                ))}
              </tr>
            </thead>
          ) : null}
          <tbody>
            {rest.map((row, index) => (
              <tr key={index}>
                {(row ?? []).map((cell, at) => (
                  <td key={at}>
                    <Cell text={cell} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>,
    );
    table = [];
    headed = false;
  };
  for (const raw of text.replace(/\r/g, "").split("\n")) {
    const line = raw.trim();
    const bullet = /^[-*•]\s+(.*)$/.exec(line);
    const numbered = /^\d+[.)]\s+(.*)$/.exec(line);
    const heading = /^#{1,4}\s+(.*)$/.exec(line);
    const row = /^\|.*\|$/.test(line);
    if (row) {
      flushPara();
      flushList();
      if (/^\|[\s:|-]+\|$/.test(line) && line.includes("-")) headed = table.length === 1;
      else table.push(cells(line));
      continue;
    }
    flushTable();
    if (!line) {
      flushPara();
      if (!list?.ordered) flushList();
    } else if (heading) {
      flushPara();
      flushList();
      blocks.push(
        <p key={blocks.length} className="rai-h">
          <Inline text={heading[1] ?? ""} />
        </p>,
      );
    } else if (bullet && list?.ordered && list.items.length) {
      flushPara();
      list.items[list.items.length - 1]?.children.push(bullet[1] ?? "");
    } else if (bullet || numbered) {
      flushPara();
      const ordered = Boolean(numbered);
      if (!list || list.ordered !== ordered) {
        flushList();
        list = { ordered, items: [] };
      }
      list.items.push({ text: (bullet ?? numbered)?.[1] ?? "", children: [] });
    } else {
      flushList();
      para.push(line);
    }
  }
  flushPara();
  flushList();
  flushTable();
  return <div className="rai-prose">{blocks}</div>;
}

function Points({ points }: { points: AiPoint[] }) {
  if (!points.length) return null;
  return (
    <ul className="rai-points">
      {points.map((point) => (
        <li key={point.text} className="rai-point" data-tone={point.tone}>
          <span aria-hidden className="rai-dot" />
          <span>
            <Inline text={point.text} />
          </span>
        </li>
      ))}
    </ul>
  );
}

function Actions({ actions, onPick }: { actions: AiAction[]; onPick: (prompt: string) => void }) {
  if (!actions.length) return null;
  return (
    <div className="rai-chips">
      {actions.map((action) => (
        <button key={action.prompt} type="button" className="rai-chip" data-ai onClick={() => onPick(action.prompt)}>
          <Icon d={SPARK} />
          <span>{action.label}</span>
        </button>
      ))}
    </div>
  );
}

function Typing({ label }: { label: string }) {
  return (
    <p className="rai-typing">
      <span aria-hidden className="rai-dots">
        <i />
        <i />
        <i />
      </span>
      <span>{label}</span>
    </p>
  );
}

interface Step {
  n: number;
  thought: string;
  tool: string;
  status: string;
  args: [string, string][];
  result: string;
  metrics?: ReturnType<typeof readMetrics>;
  stop: StopReason | null;
}

function succeeded(step: Step): boolean {
  return ["ok", "success", "succeeded", "completed", "done"].includes(step.status);
}

// A short status response can omit earlier steps. Never replace a receipt with
// "running", or associate a receipt with a different tool at the same position.
function reconcile(old: Step[], updates: Step[]): Step[] {
  const steps = new Map(old.map((step) => [step.n, step]));
  for (const step of updates) {
    const previous = steps.get(step.n);
    if (previous && previous.tool === step.tool && succeeded(previous)) {
      if (!succeeded(step)) continue;
      steps.set(step.n, {
        ...step,
        result: step.result || previous.result,
        metrics: step.metrics && Object.keys(step.metrics).length ? step.metrics : previous.metrics ?? {},
      });
    } else {
      steps.set(step.n, step);
    }
  }
  return [...steps.values()].sort((a, b) => a.n - b.n).slice(-40);
}

interface RunMessage {
  id: string;
  role: "run";
  goal: string;
  runId: string | null;
  status: "starting" | "running" | "waiting_approval" | "done" | "failed";
  answer: string;
  steps: Step[];
  approvalId: string | null;
  decided: "approve" | "reject" | null;
  stop?: StopReason | null;
  unconfirmed?: boolean;
}

interface UserMessage {
  id: string;
  role: "user";
  text: string;
}

interface BriefMessage {
  id: string;
  role: "brief";
  status: "loading" | "done" | "failed";
  data: AiAssist | null;
  question?: string;
  stop?: StopReason;
}

async function pageAnswer(endpoint: string, request: AiRequest): Promise<Partial<BriefMessage>> {
  const { status, data } = await send(`${endpoint}/assist`, {
    method: "POST",
    body: JSON.stringify(request),
  });
  const result = status === 200 ? sanitizeAssist(data) : null;
  if (result?.source === "model") return { status: "done", data: result };
  const reason = failureReason(status, data);
  return { status: "failed", stop: status === 200 && reason === "other" ? "unavailable" : reason };
}

type Message = UserMessage | RunMessage | BriefMessage;
type RunUpdate = Pick<RunMessage, "runId" | "status" | "answer" | "steps" | "approvalId" | "stop">;

function preview(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value.slice(0, 140);
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  try {
    return JSON.stringify(value).slice(0, 140);
  } catch {
    return "";
  }
}

export function parseRun(data: unknown): RunUpdate | null {
  if (!data || typeof data !== "object") return null;
  const record = data as Record<string, unknown>;
  const runId = str(record.id, 80);
  if (!runId) return null;
  const known = ["running", "waiting_approval", "done", "failed"];
  if (!known.includes(record.status as string)) return null;
  const status = record.status as RunUpdate["status"];
  const steps = (Array.isArray(record.steps) ? record.steps : []).slice(-40).map((item, index): Step => {
    const value = (item ?? {}) as Record<string, unknown>;
    const raw =
      value.arguments && typeof value.arguments === "object" && !Array.isArray(value.arguments)
        ? (value.arguments as Record<string, unknown>)
        : {};
    const args = Object.entries(raw)
      .map(([key, entry]): [string, string] => [key.replace(/[_-]+/g, " ").slice(0, 40), preview(entry)])
      .filter(([, entry]) => entry)
      .slice(0, 6);
    return {
      n: typeof value.n === "number" ? value.n : index + 1,
      thought: str(value.thought, 600),
      tool: str(value.tool, 120),
      status: str(value.status, 40),
      result: str(value.result_summary, 480),
      metrics: readMetrics(value.metrics),
      stop: readReason(value.stop_reason),
      args,
    };
  });
  return {
    runId,
    status,
    stop: status === "waiting_approval" ? "approval_required" :
      readReason(record.stop_reason) ?? readReason(record.reason) ??
      (status === "failed" ? steps[steps.length - 1]?.stop ?? "other" : null),
    answer: str(record.answer, 8000),
    steps,
    approvalId: str(record.pending_approval_id, 80) || null,
  };
}

function restore(key: string): Message[] {
  try {
    const saved: unknown = JSON.parse(sessionStorage.getItem(key) ?? "[]");
    if (!Array.isArray(saved)) return [];
    return saved
      .filter((item): item is Message => Boolean(item) && typeof item === "object" && typeof item.id === "string" &&
        (item.role === "user" && typeof item.text === "string" || item.role === "brief" ||
        (item.role === "run" && Array.isArray(item.steps) && item.steps.every((s: Step) =>
          s && typeof s.tool === "string" && typeof s.status === "string" && Number.isSafeInteger(s.n) &&
          Array.isArray(s.args)))))
      .slice(-30)
      .map((message): Message => {
        if (message.role === "run" && (message.status === "starting" || (message.status === "running" && !message.runId)))
          return { ...message, status: "failed" };
        if (message.role === "brief" && message.status === "loading") return { ...message, status: "failed" };
        return message;
      });
  } catch {
    return [];
  }
}

function forgetOthers(prefix: string, keep: string): void {
  try {
    const stale: string[] = [];
    for (let index = 0; index < sessionStorage.length; index += 1) {
      const key = sessionStorage.key(index);
      if (key && key !== keep && (key.startsWith(prefix) || key === prefix.slice(0, -1))) stale.push(key);
    }
    for (const key of stale) sessionStorage.removeItem(key);
  } catch {
    return;
  }
}

export interface CopilotDockProps {
  product: string;
  productName: string;
  locale: AiLang;
  pathname: string;
  endpoint?: string;
  suggestions?: string[];
  fullHref?: string | null;
  mode?: "copilot" | "page";
  launcher?: "phone" | "always";
  owner?: string;
}

function readPage(): { title: string; text: string } {
  const main = document.querySelector<HTMLElement>("main");
  const title = (main?.querySelector("h1")?.textContent ?? document.title ?? "").trim().slice(0, 200);
  const text = (main?.innerText ?? main?.textContent ?? "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, 6000);
  return { title, text };
}

export function CopilotDock({
  product,
  productName,
  locale,
  pathname,
  endpoint = ENDPOINT,
  suggestions = [],
  fullHref = null,
  mode = "copilot",
  launcher = "phone",
  owner = "",
}: CopilotDockProps) {
  const t = TEXT[locale];
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const alive = useRef(true);
  const restored = useRef(false);
  const following = useRef(new Set<string>());
  const deciding = useRef(new Set<string>());
  const help = STOP_TEXT[locale];
  const thread = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const where = useRef({ pathname, locale });
  const titleId = useId();
  const storagePrefix = `resana:copilot:${product}:`;
  const storageKey = `${storagePrefix}${owner}`;

  useEffect(() => {
    where.current = { pathname, locale };
  }, [pathname, locale]);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  useEffect(() => {
    if (!restored.current) return;
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(messages.slice(-30)));
    } catch {
      return;
    }
  }, [messages, storageKey]);

  useEffect(() => {
    const node = thread.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [messages, open]);

  const patch = useCallback((id: string, changes: Partial<RunMessage> | Partial<BriefMessage>) => {
    setMessages((list) => list.map((message) => {
      if (message.id !== id) return message;
      if (message.role === "run" && "steps" in changes && changes.steps) {
        if (message.runId && changes.runId !== message.runId) return message;
        return { ...message, ...changes, steps: reconcile(message.steps, changes.steps) };
      }
      return { ...message, ...changes } as Message;
    }));
  }, []);

  const follow = useCallback(
    async (messageId: string, runId: string, once = false) => {
      if (following.current.has(runId)) return;
      following.current.add(runId);
      const started = Date.now();
      let failures = 0;
      try {
        while (alive.current) {
          const elapsed = Date.now() - started;
          if (elapsed > 180000) {
            patch(messageId, { status: "failed", stop: "unavailable" });
            return;
          }
          if (!once) await sleep(elapsed < 15000 ? 1100 : 2400);
          const { status, data } = await send(`${endpoint}/runs/${encodeURIComponent(runId)}`, { method: "GET" });
          const run = status === 200 ? parseRun(data) : null;
          if (!run || run.runId !== runId) {
            failures += 1;
            if (once || failures >= 4 || (status >= 400 && status < 500) || status === 200) {
              patch(messageId, { status: "failed", stop: failureReason(status, data) });
              return;
            }
            continue;
          }
          failures = 0;
          once = false;
          patch(messageId, { ...run, unconfirmed: false });
          if (run.status !== "running") return;
        }
      } finally {
        following.current.delete(runId);
      }
    },
    [endpoint, patch],
  );

  const ask = useCallback(
    async (text: string) => {
      const goal = text.trim().slice(0, 1800);
      if (goal.length < 3) return;
      const id = uid();
      if (mode === "page") {
        setMessages((list) => [
          ...list,
          { id: uid(), role: "user", text: goal },
          { id, role: "brief", status: "loading", data: null, question: goal },
        ]);
        const page = readPage();
        const update = await pageAnswer(endpoint, {
          product,
          surface: "page",
          task: "explain",
          locale: where.current.locale,
          ...(page.title ? { title: page.title } : {}),
          instruction: goal.slice(0, 500),
          context: { path: where.current.pathname, page_text: page.text },
        });
        patch(id, update);
        return;
      }
      setMessages((list) => [
        ...list,
        { id: uid(), role: "user", text: goal },
        { id, role: "run", goal, runId: null, status: "starting", answer: "", steps: [], approvalId: null, decided: null },
      ]);
      const heading = document.querySelector("main h1")?.textContent?.trim().slice(0, 120) ?? "";
      const place = `[Asked from ${productName}, page ${where.current.pathname}${heading ? `, "${heading}"` : ""}]`;
      const { status, data } = await send(`${endpoint}/runs`, {
        method: "POST",
        body: JSON.stringify({ goal: `${goal}\n\n${place}`.slice(0, 2000), locale: where.current.locale }),
      });
      const run = status === 200 || status === 202 ? parseRun(data) : null;
      if (!run?.runId) {
        patch(id, { status: "failed", stop: failureReason(status, data) });
        return;
      }
      patch(id, run);
      if (run.status === "running") void follow(id, run.runId);
    },
    [endpoint, follow, mode, patch, product, productName],
  );

  const brief = useCallback(async () => {
    const id = uid();
    setMessages((list) => [...list, { id, role: "brief", status: "loading", data: null }]);
    const page = readPage();
    const update = await pageAnswer(endpoint, {
      product,
      surface: "page",
      task: "summarize",
      locale: where.current.locale,
      ...(page.title ? { title: page.title } : {}),
      context: { path: where.current.pathname, page_text: page.text },
    });
    patch(id, update);
  }, [endpoint, patch, product]);

  const decide = useCallback(
    async (message: RunMessage, decision: "approve" | "reject") => {
      if (!message.runId || !message.approvalId || deciding.current.has(message.id)) return;
      deciding.current.add(message.id);
      patch(message.id, { decided: null, status: "running", stop: null, unconfirmed: true });
      const { status, data } = await send(`${endpoint}/runs/${encodeURIComponent(message.runId)}/decisions`, {
        method: "POST",
        body: JSON.stringify({ approval_id: message.approvalId, decision }),
      });
      const run = status === 200 || status === 202 ? parseRun(data) : null;
      deciding.current.delete(message.id);
      if (!run || run.runId !== message.runId) {
        patch(message.id, { status: "failed", stop: failureReason(status, data) });
        return;
      }
      patch(message.id, { ...run, decided: run.approvalId === message.approvalId ? null : decision, unconfirmed: false });
      if (run.status === "running") void follow(message.id, run.runId);
    },
    [endpoint, follow, patch],
  );

  const show = useCallback(
    (detail?: AskDetail) => {
      const origin = document.activeElement;
      if (origin instanceof HTMLElement) opener.current = origin;
      setOpen(true);
      if (!restored.current) {
        restored.current = true;
        forgetOthers(storagePrefix, storageKey);
        const saved = restore(storageKey);
        if (saved.length) {
          setMessages((list) => [...saved, ...list]);
          for (const message of saved) {
            if (message.role === "run" && message.runId && message.status === "running")
              void follow(message.id, message.runId);
          }
        }
      }
      if (detail?.brief) void brief();
      else if (detail?.goal) void ask(detail.goal);
      requestAnimationFrame(() => {
        // A fast response can reveal a review or recovery button before this frame.
        // Never pull the keyboard away from a control the person has already reached.
        if (document.activeElement === origin && field.current?.closest('.rai-dock[data-open="true"]')) {
          field.current.focus();
        }
      });
    },
    [ask, brief, follow, storageKey, storagePrefix],
  );

  const close = useCallback(() => {
    setOpen(false);
    opener.current?.focus();
  }, []);

  useEffect(() => {
    const onAsk = (event: Event) => show((event as CustomEvent<AskDetail>).detail);
    window.addEventListener(ASK, onAsk);
    return () => window.removeEventListener(ASK, onAsk);
  }, [show]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (input.trim().length < 3) return;
    void ask(input);
    setInput("");
  };

  const onFieldKey = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      if (input.trim().length >= 3) {
        void ask(input);
        setInput("");
      }
    }
  };

  const reset = () => {
    setMessages([]);
    field.current?.focus();
  };

  return (
    <>
      <button
        type="button"
        className="rai-fab"
        data-hidden={open || undefined}
        data-always={launcher === "always" || undefined}
        onClick={() => show()}
        aria-label={t.title}
      >
        <Icon d={SPARK} className="ai-spark" />
      </button>
      <aside
        className="rai-dock"
        data-open={open}
        aria-labelledby={titleId}
        inert={!open}
        onKeyDown={(event) => {
          if (event.key === "Escape") close();
        }}
      >
        <header className="rai-dock-head">
          <span className="icon-tile" data-tone="ai" data-size="sm" aria-hidden>
            <Icon d={SPARK} className="ai-spark" />
          </span>
          <div className="rai-dock-title">
            <h2 id={titleId}>{t.title}</h2>
            <p>{mode === "page" ? t.onPage(productName) : t.on(productName)}</p>
          </div>
          {messages.length ? (
            <button type="button" className="rai-icon" onClick={reset} aria-label={t.newChat} title={t.newChat}>
              <Icon d={PLUS} />
            </button>
          ) : null}
          {fullHref ? (
            <a className="rai-icon" href={fullHref} target="_blank" rel="noopener" aria-label={t.openFull} title={t.openFull}>
              <Icon d={EXTERNAL} />
            </a>
          ) : null}
          <button type="button" className="rai-icon" onClick={close} aria-label={t.close} title={t.close}>
            <Icon d={CLOSE} />
          </button>
        </header>
        <div className="rai-thread" ref={thread} role="log" aria-live="polite" tabIndex={0} aria-label={t.title}>
          {messages.length === 0 ? (
            <div className="rai-welcome">
              <span className="icon-tile" data-tone="ai" data-size="lg" aria-hidden>
                <Icon d={SPARK} className="ai-spark" />
              </span>
              <p className="rai-welcome-title">{t.hello}</p>
              <p className="rai-welcome-note">{t.helloNote}</p>
              <div className="rai-chips" data-stack>
                <button type="button" className="rai-chip" data-ai data-strong onClick={() => void brief()}>
                  <Icon d={SPARK} />
                  <span>{t.brief}</span>
                </button>
                {suggestions.slice(0, 4).map((goal) => (
                  <button key={goal} type="button" className="rai-chip" onClick={() => void ask(goal)}>
                    <span>{goal}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((message) => {
              if (message.role === "user")
                return (
                  <div key={message.id} className="rai-msg" data-from="user">
                    <span className="rai-sr">{t.you}: </span>
                    {message.text}
                  </div>
                );
              if (message.role === "brief")
                return (
                  <div key={message.id} className="rai-msg" data-from="ai">
                    {message.question ? null : (
                      <p className="rai-eyebrow">
                        <Icon d={SPARK} />
                        {t.briefTitle}
                      </p>
                    )}
                    {message.status === "loading" ? <Typing label={t.thinking} /> : null}
                    {message.status === "failed" ? (
                      <div className="rai-error" data-stop={message.stop ?? "unavailable"} role="status">
                        {!message.stop || message.stop === "unavailable" ? <p>{t.unavailable}</p> : null}
                        <p>{help[readReason(message.stop) ?? "unavailable"]}</p>
                        <button
                          type="button"
                          className="rai-link"
                          onClick={() => {
                            if (!message.question) return void brief();
                            setInput(message.question);
                            field.current?.focus();
                          }}
                        >
                          {message.question ? help.review : t.retry}
                        </button>
                      </div>
                    ) : null}
                    {message.status === "done" && message.data ? (
                      <>
                        {message.data.headline ? <p className="rai-headline">{message.data.headline}</p> : null}
                        <Points points={message.data.points} />
                        <Actions actions={message.data.actions} onPick={(prompt) => void ask(prompt)} />
                      </>
                    ) : null}
                  </div>
                );
              const waiting = message.status === "waiting_approval";
              const pending = waiting && message.approvalId
                ? message.steps.find((step) => ["pending_approval", "waiting_approval"].includes(step.status))
                : undefined;
              const completed = message.steps.filter(succeeded);
              const reason = readReason(message.stop) ?? (waiting ? "approval_required" : "other");
              const latest = message.steps[message.steps.length - 1];
              const busy = message.status === "starting" || message.status === "running";
              return (
                <div key={message.id} className="rai-msg" data-from="ai">
                  {busy ? (
                    <Typing
                      label={latest?.tool && latest.status === "running" ? t.working(toolName(latest.tool)) : t.thinking}
                    />
                  ) : null}
                  {message.status === "done" ? <AiProse text={message.answer} /> : null}
                  {!busy && (waiting || message.status === "failed" || message.stop) ? (
                    <div className="rai-error" role="status" data-stop={reason}>
                      {message.status === "failed" ? <p>{t.failed}</p> : null}
                      <p>{help[reason]}</p>
                      {message.unconfirmed ? <p>{help.decision}</p> : null}
                      {!message.runId ? <p>{help.unknown}</p> : null}
                      {message.runId && !pending ? (
                        <button type="button" className="rai-link" onClick={() => {
                          if (!message.runId) return;
                          patch(message.id, { status: "running", stop: null });
                          void follow(message.id, message.runId, true);
                        }}>
                          {help.refresh}
                        </button>
                      ) : null}
                      {!waiting && (!message.runId || reason === "provider_rejected" || reason === "missing_proof") ? (
                        <button type="button" className="rai-link" onClick={() => {
                          setInput(message.goal);
                          field.current?.focus();
                        }}>
                          {message.runId ? help.review : t.retry}
                        </button>
                      ) : null}
                    </div>
                  ) : null}
                  {waiting && pending ? (
                    <div className="rai-approval">
                      <p className="rai-approval-title">{t.approval}</p>
                      {pending.thought ? <p>{pending.thought}</p> : null}
                      <p className="rai-tool">{toolName(pending.tool)}</p>
                      {pending.args.length ? (
                        <dl className="rai-args">
                          {pending.args.map(([key, value]) => (
                            <div key={key}>
                              <dt>{key}</dt>
                              <dd>{value}</dd>
                            </div>
                          ))}
                        </dl>
                      ) : null}
                      <div className="rai-approval-actions">
                        <button type="button" className="rai-btn" data-kind="primary" onClick={() => void decide(message, "approve")}>
                          <Icon d={CHECK} />
                          {t.approve}
                        </button>
                        <button type="button" className="rai-btn" onClick={() => void decide(message, "reject")}>
                          {t.reject}
                        </button>
                      </div>
                    </div>
                  ) : null}
                  {message.decided && !waiting ? (
                    <p className="rai-foot">{message.decided === "approve" ? t.approved : t.rejected}</p>
                  ) : null}
                  <AgentMap steps={message.steps} locale={locale} />
                  {completed.length ? (
                    <details className="rai-steps" open={message.status !== "done" || Boolean(message.stop)}>
                      <summary>{message.status === "done" ? t.did(completed.length) : help.completed}</summary>
                      <ol>
                        {completed.map((step) => (
                          <li key={step.n} data-status={step.status}>
                            {step.thought || toolName(step.tool)}
                            {step.result ? <p dir="auto">{step.result}</p> : null}
                          </li>
                        ))}
                      </ol>
                    </details>
                  ) : null}
                </div>
              );
            })
          )}
        </div>
        <form className="rai-composer" onSubmit={submit}>
          <div className="rai-field ai-ring">
            <textarea
              ref={field}
              rows={2}
              value={input}
              maxLength={1800}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={onFieldKey}
              placeholder={mode === "page" ? t.placeholderPage : t.placeholder}
              aria-label={mode === "page" ? t.placeholderPage : t.placeholder}
            />
            <button type="submit" className="rai-send" disabled={input.trim().length < 3} aria-label={t.send}>
              <Icon d={SEND} />
            </button>
          </div>
          <p className="rai-note">{t.note}</p>
        </form>
      </aside>
    </>
  );
}

type Loaded = { key: string; status: "loading" | "done" | "failed"; data: AiAssist | null };

export interface AiInsightProps {
  product: string;
  surface: string;
  locale: AiLang;
  context: Record<string, unknown>;
  task?: Exclude<AiTask, "draft">;
  title?: string;
  heading?: string;
  labels?: AiLabelOption[];
  instruction?: string;
  endpoint?: string;
  variant?: "card" | "inline";
  className?: string;
}

function useAssist(endpoint: string, request: AiRequest, enabled: boolean): [Loaded, () => void] {
  const key = JSON.stringify(request);
  const [state, setState] = useState<Loaded>({ key, status: "loading", data: null });
  const [round, setRound] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    let current = true;
    let again: ReturnType<typeof setTimeout> | undefined;
    void assist(endpoint, { ...(JSON.parse(key) as AiRequest), ...(round ? { refresh: true } : {}) }, controller.signal).then(
      (data) => {
        if (!current) return;
        setState({ key, status: data ? "done" : "failed", data });
        if (data?.source === "rules" && round === 0) again = setTimeout(() => setRound(1), 5000);
      },
    );
    return () => {
      current = false;
      controller.abort();
      if (again) clearTimeout(again);
    };
  }, [enabled, endpoint, key, round]);
  const view: Loaded = state.key === key ? state : { key, status: "loading", data: null };
  return [view, () => setRound((value) => value + 1)];
}

function wireLabels(labels?: AiLabelOption[]): { value: string; description: string }[] | undefined {
  return labels?.map((label) => ({ value: label.value, description: label.description ?? label.title }));
}

export function AiVerdictChip({
  verdict,
  options,
  locale,
}: {
  verdict: AiVerdict | null | undefined;
  options?: AiLabelOption[];
  locale: AiLang;
}) {
  if (verdict === undefined) return <span className="rai-label" data-loading aria-hidden />;
  if (!verdict) return null;
  const option = options?.find((item) => item.value === verdict.value);
  const percent = Math.round(verdict.confidence * 100);
  const hint = [verdict.rationale, percent ? TEXT[locale].sure(percent) : ""].filter(Boolean).join(" · ");
  return (
    <span className="rai-label" data-tone={option?.tone ?? "neutral"} title={hint || undefined}>
      <Icon d={SPARK} />
      <span>{option?.title ?? verdict.value.replace(/[_-]+/g, " ")}</span>
      {hint ? <span className="rai-sr"> ({hint})</span> : null}
    </span>
  );
}

export function AiInsight({
  product,
  surface,
  locale,
  context,
  task = "summarize",
  title,
  heading,
  labels,
  instruction,
  endpoint = ENDPOINT,
  variant = "card",
  className,
}: AiInsightProps) {
  const t = TEXT[locale];
  const wired = wireLabels(labels);
  const [state, again] = useAssist(
    endpoint,
    {
      product,
      surface,
      task,
      locale,
      context,
      ...(title ? { title } : {}),
      ...(wired ? { labels: wired } : {}),
      ...(instruction ? { instruction } : {}),
    },
    true,
  );
  if (state.status === "failed") return null;
  const data = state.data;
  if (variant === "inline") {
    return (
      <p className={cx("rai-inline", className)} data-loading={state.status === "loading" || undefined}>
        <Icon d={SPARK} className="ai-spark" />
        {data ? (
          <>
            <span>{data.headline || data.points[0]?.text}</span>
            <AiVerdictChip verdict={data.label} {...(labels ? { options: labels } : {})} locale={locale} />
          </>
        ) : (
          <span className="rai-skeleton" aria-hidden />
        )}
      </p>
    );
  }
  return (
    <section className={cx("rai-insight ai-ring", className)} aria-label={heading ?? t.insight} aria-busy={state.status === "loading"}>
      <header className="rai-insight-head">
        <span className="icon-tile" data-tone="ai" data-size="sm" aria-hidden>
          <Icon d={SPARK} className="ai-spark" />
        </span>
        <p className="rai-eyebrow">{heading ?? t.insight}</p>
        {data ? <AiVerdictChip verdict={data.label} {...(labels ? { options: labels } : {})} locale={locale} /> : null}
        <button type="button" className="rai-icon" onClick={again} aria-label={t.refresh} title={t.refresh}>
          <Icon d={REFRESH} />
        </button>
      </header>
      {data ? (
        <>
          {data.headline ? <p className="rai-headline">{data.headline}</p> : null}
          <Points points={data.points} />
          <Actions actions={data.actions} onPick={askCopilot} />
          {data.source === "rules" ? <p className="rai-foot">{t.rules}</p> : null}
        </>
      ) : (
        <div className="rai-skeletons" aria-hidden>
          <span className="rai-skeleton" />
          <span className="rai-skeleton" data-short />
        </div>
      )}
    </section>
  );
}

export function AiExplain({
  product,
  surface,
  locale,
  context,
  title,
  instruction,
  endpoint = ENDPOINT,
  className,
}: Omit<AiInsightProps, "task" | "labels" | "variant" | "heading">) {
  const t = TEXT[locale];
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const [state, again] = useAssist(
    endpoint,
    {
      product,
      surface,
      task: "explain",
      locale,
      context,
      ...(title ? { title } : {}),
      ...(instruction ? { instruction } : {}),
    },
    open,
  );
  return (
    <div className={cx("rai-explain", className)}>
      <button
        type="button"
        className="rai-chip"
        data-ai
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
      >
        <Icon d={SPARK} />
        <span>{open ? t.hide : t.explain}</span>
      </button>
      {open ? (
        <div id={panelId} className="rai-insight ai-ring" aria-live="polite" aria-busy={state.status === "loading"}>
          {state.status === "loading" ? <Typing label={t.thinking} /> : null}
          {state.status === "failed" ? <p className="rai-error">{t.unavailable}</p> : null}
          {state.data ? (
            <>
              {state.data.headline ? <p className="rai-headline">{state.data.headline}</p> : null}
              <Points points={state.data.points} />
              <Actions actions={state.data.actions} onPick={askCopilot} />
              <div className="rai-insight-foot">
                <p className="rai-foot">{state.data.source === "rules" ? t.rules : t.note}</p>
                <button type="button" className="rai-icon" onClick={again} aria-label={t.refresh} title={t.refresh}>
                  <Icon d={REFRESH} />
                </button>
              </div>
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

type DraftProps = Omit<AiInsightProps, "task" | "labels" | "variant" | "heading" | "context"> & {
  context: Record<string, unknown> | (() => Record<string, unknown> | null);
  onDraft: (text: string) => void;
  label?: string;
};

export function AiDraftButton({
  product,
  surface,
  locale,
  context,
  title,
  instruction,
  onDraft,
  label,
  endpoint = ENDPOINT,
  className,
}: DraftProps) {
  const t = TEXT[locale];
  const [status, setStatus] = useState<"idle" | "busy" | "failed">("idle");
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  const cancel = () => {
    request.current?.abort();
    request.current = null;
    setStatus("idle");
  };
  const run = async () => {
    if (request.current) return cancel();
    const facts = typeof context === "function" ? context() : context;
    if (!facts) return setStatus("idle");
    const controller = new AbortController();
    request.current = controller;
    setStatus("busy");
    const data = await assist(endpoint, {
      product,
      surface,
      task: "draft",
      locale,
      context: facts,
      ...(title ? { title } : {}),
      ...(instruction ? { instruction } : {}),
      refresh: true,
    }, controller.signal);
    if (controller.signal.aborted) return;
    request.current = null;
    if (data?.draft) {
      onDraft(data.draft);
      setStatus("idle");
    } else setStatus("failed");
  };
  return (
    <span className={cx("rai-draft", className)}>
      <button
        type="button"
        className="rai-chip"
        data-ai
        data-drafting={status === "busy" || undefined}
        onClick={() => void run()}
        onKeyDown={(event) => {
          if (!request.current || event.key !== "Escape" || event.nativeEvent.isComposing) return;
          event.preventDefault();
          event.stopPropagation();
          cancel();
        }}
      >
        <Icon d={SPARK} className={status === "busy" ? "ai-spark" : undefined} />
        <span>{status === "busy" ? t.drafting + (locale === "fa" ? " · لغو" : " · Cancel") : (label ?? t.draft)}</span>
      </button>
      <span className="rai-error" role="status">
        {status === "failed" ? t.unavailable : ""}
      </span>
    </span>
  );
}

const SKIPPED = new Set(["hidden", "password", "file", "submit", "button", "reset"]);

export function AiDraftFor({
  target,
  context = {},
  ...props
}: Omit<DraftProps, "onDraft" | "context"> & { target: string; context?: Record<string, unknown> }) {
  const { holder, begin, write, warning } = useDraftField(target, props.locale);
  const read = () => {
    if (!begin()) return null;
    const filled: Record<string, string> = {};
    for (const field of Array.from(holder.current?.closest("form")?.elements ?? [])) {
      if (
        !(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement || field instanceof HTMLSelectElement)
      )
        continue;
      if (!field.name || field.name === target || field.matches(":disabled") || SKIPPED.has(field.type)) continue;
      if (field instanceof HTMLInputElement && (field.type === "checkbox" || field.type === "radio") && !field.checked)
        continue;
      const value =
        field instanceof HTMLSelectElement ? (field.selectedOptions[0]?.textContent ?? field.value) : field.value;
      if (value.trim()) filled[field.name] = value.trim().slice(0, 600);
    }
    return { ...context, form: filled };
  };
  return (
    <span ref={holder} className="rai-draft-for">
      <AiDraftButton key={target} {...props} context={read} onDraft={write} />
      <span className="rai-error" role="status">{warning}</span>
    </span>
  );
}

export interface AiItem {
  id: string;
  text: string;
}

type Verdicts = Record<string, AiVerdict | null>;

export function useAiLabels({
  product,
  surface,
  locale,
  labels,
  items,
  instruction,
  endpoint = ENDPOINT,
  enabled = true,
}: {
  product: string;
  surface: string;
  locale: AiLang;
  labels: AiLabelOption[];
  items: AiItem[];
  instruction?: string;
  endpoint?: string;
  enabled?: boolean;
}): Verdicts | undefined {
  const body = JSON.stringify({
    product,
    surface,
    locale,
    labels: wireLabels(labels),
    items: items.slice(0, 25).map((item) => ({ id: item.id.slice(0, 64), text: item.text.slice(0, 2000) })),
    ...(instruction ? { instruction } : {}),
  });
  const [state, setState] = useState<{ key: string; verdicts: Verdicts } | null>(null);
  const count = items.length;
  useEffect(() => {
    if (!enabled || !count) return;
    const controller = new AbortController();
    let current = true;
    void send(`${endpoint}/classify`, { method: "POST", body, signal: controller.signal }).then(({ status, data }) => {
      if (!current) return;
      const verdicts: Verdicts = {};
      const rows = status === 200 && data && typeof data === "object" ? (data as { items?: unknown }).items : null;
      for (const row of Array.isArray(rows) ? rows : []) {
        const record = (row ?? {}) as Record<string, unknown>;
        const id = str(record.id, 64);
        if (id) verdicts[id] = sanitizeVerdict({ ...record, value: record.label });
      }
      setState({ key: body, verdicts });
    });
    return () => {
      current = false;
      controller.abort();
    };
  }, [body, count, enabled, endpoint]);
  return state?.key === body ? state.verdicts : undefined;
}

export function AiLabel({
  id,
  verdicts,
  options,
  locale,
}: {
  id: string;
  verdicts: Verdicts | undefined;
  options: AiLabelOption[];
  locale: AiLang;
}) {
  if (verdicts === undefined) return <AiVerdictChip verdict={undefined} options={options} locale={locale} />;
  return <AiVerdictChip verdict={verdicts[id] ?? null} options={options} locale={locale} />;
}

const Sorted = createContext<{ verdicts: Verdicts | undefined; options: AiLabelOption[]; locale: AiLang } | null>(null);

export function AiSort({
  product,
  surface,
  locale,
  options,
  items,
  instruction,
  endpoint = ENDPOINT,
  children,
}: {
  product: string;
  surface: string;
  locale: AiLang;
  options: AiLabelOption[];
  items: AiItem[];
  instruction?: string;
  endpoint?: string;
  children: ReactNode;
}) {
  const verdicts = useAiLabels({
    product,
    surface,
    locale,
    labels: options,
    items,
    endpoint,
    ...(instruction ? { instruction } : {}),
  });
  return <Sorted.Provider value={{ verdicts, options, locale }}>{children}</Sorted.Provider>;
}

export function AiTag({ id }: { id: string }) {
  const sorted = useContext(Sorted);
  if (!sorted) return null;
  return <AiLabel id={id} verdicts={sorted.verdicts} options={sorted.options} locale={sorted.locale} />;
}

export function AiBadge({ locale, children }: { locale: AiLang; children?: ReactNode }) {
  return (
    <span className="rai-badge">
      <Icon d={SPARK} />
      <span>{children ?? TEXT[locale].classified}</span>
    </span>
  );
}
