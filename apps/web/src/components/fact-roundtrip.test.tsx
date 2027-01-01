import { fireEvent, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { FactForm } from "@/app/[locale]/(app)/facts/fact-form";
import { factTitle } from "@/lib/facts";
import { addFact, changeFact } from "@/lib/mutations";
import type { Fact } from "@/lib/types";
import { renderUI } from "@/test/intl";

const fixture = vi.hoisted(() => ({ call: vi.fn(), locale: "fa" as "en" | "fa" }));
vi.mock("@/lib/api/raw", () => ({ call: fixture.call }));
vi.mock("next/cache", () => ({ refresh: vi.fn() }));
vi.mock("next-intl/server", () => ({ getLocale: async () => fixture.locale }));
vi.mock("@/i18n/navigation", () => ({ getPathname: vi.fn() }));
vi.mock("@/lib/session", () => ({ getMe: vi.fn() }));

const payload = {
  title: { en: "Copy editor", fa: "ویراستار" },
  company: { en: "Atlas", fa: "اطلس" },
  description: { en: "Literary reviews", fa: "نقد ادبی" },
  start_date: "2025-01",
  highlights: [{ en: "Book club", fa: "باشگاه کتاب" }],
};
const fact: Fact = {
  id: "sample_1", type: "employment", payload, provenance: "manual", status: "confirmed",
  evidence_ref: null, confidence: null, import_id: null, created_at: "2026-01-01T00:00:00Z",
};

it("shows the saved English title and employer on the English facts page", () => {
  expect(factTitle(fact, "en")).toBe("Copy editor, Atlas");
});

it.each(["en", "fa"] as const)("edits one translation in a bilingual employment fact and preserves its other fields (%s)", async (locale) => {
  fixture.locale = locale;
  fixture.call.mockReset().mockResolvedValue({ response: { ok: true, status: 200 } });
  renderUI(<FactForm fact={fact} name={payload.title[locale]} />, locale);
  fireEvent.click(screen.getByRole("button"));
  const form = (await screen.findByRole("dialog")).querySelector("form")!;
  const title = form.querySelector("input[name=title]")!;
  expect(title).toHaveValue(payload.title[locale]);
  expect(form.querySelector("textarea[name=description]")).toHaveValue(payload.description[locale]);
  const changed = locale === "en" ? "Senior editor" : "ویراستار ارشد";
  fireEvent.change(title, { target: { value: changed } });
  expect(await changeFact(new FormData(form))).toMatchObject({ ok: true });
  expect(fixture.call).toHaveBeenCalledWith("PATCH", "/v1/facts/sample_1", {
    body: { payload: { ...payload, title: { ...payload.title, [locale]: changed } } },
  });
});

it("clears a translated description without deleting the other language or copying fallback text", async () => {
  fixture.locale = "fa";
  fixture.call.mockReset().mockResolvedValue({ response: { ok: true, status: 200 } });
  const original = { ...payload, company: { en: "Atlas" } };
  renderUI(<FactForm fact={{ ...fact, payload: original }} name={payload.title.fa} />, "fa");
  fireEvent.click(screen.getByRole("button"));
  const form = (await screen.findByRole("dialog")).querySelector("form")!;
  fireEvent.change(form.querySelector("textarea[name=description]")!, { target: { value: "" } });
  expect(await changeFact(new FormData(form))).toMatchObject({ ok: true });
  expect(fixture.call).toHaveBeenCalledWith("PATCH", "/v1/facts/sample_1", {
    body: { payload: { ...original, description: { en: payload.description.en } } },
  });
});

it.each(["en", "fa"] as const)("preserves imported dates and fields the %s editor cannot represent", async (locale) => {
  fixture.locale = locale;
  fixture.call.mockReset().mockResolvedValue({ response: { ok: true, status: 200 } });
  const imported = {
    ...payload,
    company: { name: "Atlas", division: "Books" },
    description: "Editing\r\nFact checking",
    start_date: locale === "en" ? "June 1, 2024" : "خرداد ۱۴۰۳",
    end_date: 2025,
  };
  renderUI(<FactForm fact={{ ...fact, payload: imported }} name={payload.title[locale]} />, locale);
  fireEvent.click(screen.getByRole("button"));
  const form = (await screen.findByRole("dialog")).querySelector("form")!;
  expect(form.querySelector("input[name=company]")).toHaveValue("");
  expect(form.querySelector("input[name=start_date]")).toHaveValue(imported.start_date);
  const title = locale === "en" ? "Editor" : "دبیر";
  fireEvent.change(form.querySelector("input[name=title]")!, { target: { value: title } });
  expect(await changeFact(new FormData(form))).toMatchObject({ ok: true });
  expect(fixture.call).toHaveBeenCalledWith("PATCH", "/v1/facts/sample_1", {
    body: { payload: { ...imported, title: { ...imported.title, [locale]: title } } },
  });
});

it("normalizes only date digits when creating a fact and changing a written date", async () => {
  fixture.locale = "fa";
  fixture.call.mockReset().mockResolvedValue({ response: { ok: true, status: 200 } });
  const input = new FormData();
  input.set("type", "employment");
  input.set("title", "Copy editor");
  input.set("start_date", "٢٠٢٤-۰۶");
  input.set("end_date", "June ۱, ۲۰۲۵");
  expect(await addFact(input)).toMatchObject({ ok: true });
  const stored = { title: "Copy editor", start_date: "2024-06", end_date: "June 1, 2025" };
  expect(fixture.call).toHaveBeenCalledWith("POST", "/v1/facts", { body: { type: "employment", payload: stored } });
  input.set("id", fact.id);
  input.set("fact_locale", "fa");
  input.set("payload", JSON.stringify(stored));
  input.set("end_date", "شهریور ۱۴۰۴");
  expect(await changeFact(input)).toMatchObject({ ok: true });
  expect(fixture.call).toHaveBeenLastCalledWith("PATCH", "/v1/facts/sample_1", {
    body: { payload: { ...stored, end_date: "شهریور 1404" } },
  });
});
