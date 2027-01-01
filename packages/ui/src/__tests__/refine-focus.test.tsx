import { Profiler } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { RefineFor, RefineText } from "../refine";

const labels = {
  en: {
    open: "Refine with AI",
    fix: "Fix mistakes",
    use: "Use this text",
    undo: "Bring back my text",
    retry: "Try again",
    from: "i wrote a note.",
    to: "I wrote a note.",
  },
  fa: {
    open: "بهتر کردن با هوش مصنوعی",
    fix: "درست کردن غلط‌ها",
    use: "همین متن خوب است",
    undo: "برگرداندن متن خودم",
    retry: "تلاش دوباره",
    from: "تمرین کردم",
    to: "تمرین کردم.",
  },
};

function click(name: string) {
  const button = screen.getByRole("button", { name });
  button.focus();
  fireEvent.click(button);
  return button;
}

function begin(locale: keyof typeof labels = "en") {
  const text = labels[locale];
  let finish!: (response: Response) => void;
  const done = new Promise<Response>((resolve) => {
    finish = resolve;
  });
  const fetcher = vi.fn((_url: string, _options: RequestInit) => done);
  vi.stubGlobal("fetch", fetcher);
  // Record the first commit, before passive effects can hide a lost handoff.
  const reviewFocus: boolean[] = [];
  function observeReview() {
    const review = document.querySelector("[data-refine-review]");
    if (review) reviewFocus.push(document.activeElement === review);
  }
  render(
    <form>
      <fieldset><textarea name="about" defaultValue={text.from} /></fieldset>
      <Profiler id="review" onRender={observeReview}>
        <RefineFor target="about" product="masir" surface="week.reflection" locale={locale} />
      </Profiler>
      <input aria-label="Other input" />
    </form>,
  );
  const opener = click(text.open);
  click(text.fix);
  const field = document.querySelector("textarea") as HTMLTextAreaElement;
  const signal = fetcher.mock.calls[0]?.[1].signal;
  const reply = (ok = true) => {
    finish(Response.json({ status: "ok", proposal: text.to, notes: [], missing: [] }, { status: ok ? 200 : 503 }));
  };
  return { field, opener, panel: screen.getByRole("region"), signal, reply, reviewFocus };
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it.each(["en", "fa"] as const)("keeps Escape active while waiting and discards late replies in %s", async (locale) => {
  const { field, opener, panel, signal, reply } = begin(locale);
  expect(document.activeElement).toBe(panel);
  fireEvent.keyDown(panel, { key: "Escape" });
  expect(signal?.aborted).toBe(true);
  expect(document.activeElement).toBe(opener);
  reply();
  await waitFor(() => expect(screen.queryByRole("region")).toBeNull());
  expect(field.value).toBe(labels[locale].from);
});

it.each(["en", "fa"] as const)("preserves review, acceptance and undo focus in %s", async (locale) => {
  const { field, reply, reviewFocus } = begin(locale);
  const text = labels[locale];
  reply();
  const use = await screen.findByRole("button", { name: text.use });
  expect(reviewFocus[0]).toBe(true);
  await waitFor(() => expect(document.activeElement).toBe(use.closest('[role="status"]')));
  expect(field.value).toBe(text.from);
  click(text.use);
  expect(field.value).toBe(text.to);
  expect(document.activeElement).toBe(screen.getByRole("button", { name: text.undo }));
  click(text.undo);
  expect(field.value).toBe(text.from);
  expect(document.activeElement).toBe(screen.getByRole("button", { name: text.fix }));
});

it.each([true, false])("leaves focus outside the panel when a late response arrives (success %s)", async (ok) => {
  const { field, reply } = begin();
  const outside = screen.getByLabelText("Other input");
  outside.focus();
  reply(ok);
  await screen.findByRole("button", { name: ok ? labels.en.use : labels.en.retry });
  expect(document.activeElement).toBe(outside);
  expect(field.value).toBe(labels.en.from);
});

it("keeps failure recovery reachable without selecting or retrying a result", async () => {
  const { field, reply } = begin();
  reply(false);
  const retry = await screen.findByRole("button", { name: labels.en.retry });
  await waitFor(() => expect(document.activeElement).toBe(retry.closest('[role="status"]')));
  expect(field.value).toBe(labels.en.from);
  expect(fetch).toHaveBeenCalledTimes(1);
});

it.each(["en", "fa"] as const)("never cuts off a proposal for a short native field in %s", async (locale) => {
  const { field, reply } = begin(locale);
  const text = labels[locale];
  const input = vi.fn();
  field.addEventListener("input", input);
  field.maxLength = text.to.length - 1;
  reply();
  await screen.findByRole("button", { name: text.use });
  click(text.use);
  expect(field.value).toBe(text.from);
  expect(input).not.toHaveBeenCalled();
  expect(screen.queryByRole("button", { name: text.undo })).toBeNull();
  expect(screen.getByRole("status").textContent).toMatch(locale === "fa" ? /حد مجاز/ : /longer than this field/);
  expect(document.activeElement).toBe(screen.getByRole("button", { name: text.fix }));
});

it("checks a controlled field's current limit immediately before writing", async () => {
  let limit = 400;
  const write = vi.fn();
  vi.stubGlobal("fetch", async () => Response.json({ status: "ok", proposal: labels.en.to }));
  render(
    <RefineText
      product="masir"
      surface="week.reflection"
      locale="en"
      read={() => labels.en.from}
      write={write}
      maxLength={() => limit}
    />,
  );
  click(labels.en.open);
  click(labels.en.fix);
  await screen.findByRole("button", { name: labels.en.use });
  limit = 0;
  click(labels.en.use);
  expect(write).not.toHaveBeenCalled();
  expect(screen.getByRole("status").textContent).toMatch(/longer than this field/);
});

it("keeps the undo action available when a controlled field refuses restoration", async () => {
  const text = labels.en;
  let value = text.from;
  const write = (next: string): void | false => {
    if (next === text.from) return false;
    value = next;
  };
  vi.stubGlobal("fetch", async () => Response.json({ status: "ok", proposal: text.to }));
  render(
    <RefineText
      product="masir"
      surface="week.reflection"
      locale="en"
      read={() => value}
      write={write}
      maxLength={-1}
    />,
  );
  click(text.open);
  click(text.fix);
  await screen.findByRole("button", { name: text.use });
  click(text.use);
  expect(value).toBe(text.to);
  click(text.undo);
  expect(value).toBe(text.to);
  expect(document.activeElement).toBe(screen.getByRole("button", { name: text.undo }));
});

it.each(["readOnly", "disabled", "fieldset"] as const)("does not modify a field made %s after opening", async (flag) => {
  const { field, reply } = begin();
  if (flag === "fieldset") field.closest("fieldset")?.setAttribute("disabled", "");
  else field[flag] = true;
  reply();
  await screen.findByRole("button", { name: labels.en.use });
  click(labels.en.use);
  expect(field.value).toBe(labels.en.from);
  expect(screen.queryByRole("button", { name: labels.en.undo })).toBeNull();
  expect(screen.getByRole("status").textContent).toBeTruthy();
});
