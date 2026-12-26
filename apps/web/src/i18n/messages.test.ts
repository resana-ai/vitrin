import { describe, expect, it } from "vitest";
import en from "./messages/en.json";
import fa from "./messages/fa.json";

function flat(value: unknown, prefix = ""): Record<string, string> {
  if (typeof value === "string") return { [prefix]: value };
  return Object.entries(value as Record<string, unknown>).reduce(
    (all, [key, inner]) => ({ ...all, ...flat(inner, prefix ? `${prefix}.${key}` : key) }),
    {},
  );
}

// An ICU plural may repeat the same argument in multiple branches in one language only.
const placeholders = (text: string) => [...new Set([...text.matchAll(/\{(\w+)\s*[,}]/g)].map((m) => m[1]))].sort();

describe("messages", () => {
  const english = flat(en);
  const persian = flat(fa);

  it("have the same keys in Persian and English", () => {
    expect(Object.keys(persian).sort()).toEqual(Object.keys(english).sort());
  });

  it("have no empty text", () => {
    expect(Object.entries({ ...english }).filter(([, text]) => text.trim() === "")).toEqual([]);
    expect(Object.entries({ ...persian }).filter(([, text]) => text.trim() === "")).toEqual([]);
  });

  it("use the same placeholders in both languages", () => {
    const wrong = Object.keys(english).filter((key) => placeholders(english[key]!).join() !== placeholders(persian[key]!).join());
    expect(wrong).toEqual([]);
  });

  it("write Persian with Persian letters (ی and ک), not the Arabic forms", () => {
    const arabic = Object.entries(persian).filter(([, text]) => /[يك]/.test(text));
    expect(arabic).toEqual([]);
  });

  it("never name a model", () => {
    const text = JSON.stringify([english, persian]).toLowerCase();
    for (const word of ["gpt", "claude", "gemini", "llama", "openai", "anthropic"]) expect(text).not.toContain(word);
  });
});
