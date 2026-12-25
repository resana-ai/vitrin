import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { askCopilot, CopilotDock, parseRun } from "../ai";
import { failureReason, STOP_TEXT } from "../agent-stop";
import { RefineFor } from "../refine";

function replies(...steps: [number, unknown][]) {
  const methods: string[] = [];
  vi.stubGlobal("fetch", async (_: unknown, init: RequestInit) => {
    methods.push(init.method ?? "GET");
    const [status, body] = steps.shift() ?? [500, null];
    return new Response(JSON.stringify(body), { status });
  });
  return methods;
}

const done = { n: 1, tool: "reports.count", status: "ok", result_summary: "4 open roles" };
const run = { id: "run_safe", status: "failed", steps: [done] };

function start(locale: "en" | "fa" = "en") {
  render(<CopilotDock product="work" productName="Work" locale={locale} pathname="/review" />);
  act(() => askCopilot("Review open roles"));
}

function refine() {
  render(
    <form>
      <textarea name="about" defaultValue="My draft" />
      <RefineFor target="about" product="work" surface="review" locale="en" />
    </form>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Refine with AI" }));
  fireEvent.click(screen.getByRole("button", { name: "Clearer" }));
  return screen.getByRole("textbox") as HTMLTextAreaElement;
}

afterEach(() => {
  cleanup();
  sessionStorage.clear();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("Agent handoffs", () => {
  it("leaves keyboard focus on a recovery action selected before the first paint", async () => {
    let paint: FrameRequestCallback | undefined;
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
      paint = callback;
      return 1;
    });
    replies([202, { ...run, stop_reason: "unavailable" }]);
    start();
    const button = await screen.findByRole("button", { name: STOP_TEXT.en.refresh });
    button.focus();
    expect(paint).toBeDefined();
    act(() => { paint?.(16); });
    expect(document.activeElement).toBe(button);
  });

  it.each(["missing_proof", "approval_required", "provider_rejected", "rate_limited", "unavailable", "delivery_unconfirmed"] as const)(
    "keeps completed results and shows a safe next action for %s",
    async (stop_reason) => {
      replies([202, { ...run, stop_reason, reason: "hidden diagnostic" }]);
      start();
      expect(await screen.findByText(STOP_TEXT.en[stop_reason])).toBeTruthy();
      expect(screen.getByText(done.result_summary).closest("details")?.open).toBe(true);
      expect(screen.queryByText("hidden diagnostic")).toBeNull();
      if (stop_reason === "delivery_unconfirmed") {
        expect(screen.queryByRole("button", { name: STOP_TEXT.en.review })).toBeNull();
        expect(screen.getByRole("button", { name: STOP_TEXT.en.refresh })).toBeTruthy();
      }
      expect(screen.queryByRole("button", { name: "Approve" })).toBeNull();
    },
  );

  it("uses a specific step reason, refuses unknown statuses and ignores raw errors", () => {
    expect(parseRun({ ...run, steps: [{ ...done, status: "failed", stop_reason: "provider_rejected" }] })?.stop).toBe("provider_rejected");
    expect(parseRun({ ...run, status: "new_state" })).toBeNull();
    expect(failureReason(429, { code: "private" })).toBe("rate_limited");
    expect(failureReason(403, { detail: "proof" })).toBe("other");
  });

  it("keeps completed steps through sparse polls, a rate limit and manual refresh", async () => {
    vi.useFakeTimers();
    const methods = replies(
      [202, { ...run, status: "running" }],
      [200, { ...run, status: "running", steps: [{ n: 2, status: "running", tool: "reports.next" }] }],
      [429, {}],
      [200, { ...run, status: "done", steps: [], answer: "The run ended." }],
    );
    start();
    await act(() => vi.advanceTimersByTimeAsync(2500));
    expect(screen.getByText(STOP_TEXT.en.rate_limited)).toBeTruthy();
    expect(screen.getByText(done.result_summary)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: STOP_TEXT.en.refresh }));
    await act(() => vi.advanceTimersByTimeAsync(1));
    expect(screen.getByText("The run ended.")).toBeTruthy();
    expect(screen.getByText(done.result_summary)).toBeTruthy();
    expect(methods).toEqual(["POST", "GET", "GET", "GET"]);
  });

  it("does not replay an unconfirmed approval or attach a response from another run", async () => {
    const methods = replies(
      [202, { ...run, status: "waiting_approval", pending_approval_id: "a", steps: [
        done, { n: 2, tool: "reports.amend", status: "pending_approval" },
      ] }],
      [503, {}],
      [200, { ...run, status: "done", id: "different", answer: "Another run" }],
      [200, { ...run, status: "done", steps: [], answer: "Review saved." }],
    );
    start();
    fireEvent.click(await screen.findByRole("button", { name: "Approve" }));
    expect(await screen.findByText(STOP_TEXT.en.decision)).toBeTruthy();
    expect(screen.queryByText("Approved")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: STOP_TEXT.en.refresh }));
    expect(await screen.findByText(STOP_TEXT.en.other)).toBeTruthy();
    expect(screen.queryByText("Another run")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: STOP_TEXT.en.refresh }));
    expect(await screen.findByText("Review saved.")).toBeTruthy();
    expect(screen.getByText(done.result_summary)).toBeTruthy();
    expect(methods).toEqual(["POST", "POST", "GET", "GET"]);
  });

  it("prepares the Persian request for review without automatically sending a duplicate", async () => {
    const methods = replies([503, { code: "provider_unavailable" }]);
    start("fa");
    fireEvent.click(await screen.findByRole("button", { name: "تلاش دوباره" }));
    expect((screen.getByRole("textbox") as HTMLTextAreaElement).value).toBe("Review open roles");
    expect(methods).toEqual(["POST"]);
  });

  it("keeps only the prior suggestion on temporary failure and protects subsequent edits on undo", async () => {
    replies([200, { status: "ok", proposal: "First suggestion" }], [429, { status: "ok", proposal: "Unsafe" }]);
    const field = refine();
    fireEvent.click(await screen.findByRole("button", { name: "Try again" }));
    expect(await screen.findByText(STOP_TEXT.en.previous)).toBeTruthy();
    expect(screen.queryByText("Unsafe")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Use this text" }));
    expect(field.value).toBe("First suggestion");
    field.value = "Changed";
    fireEvent.click(screen.getByRole("button", { name: "Bring back my text" }));
    expect(field.value).toBe("Changed");
    expect(screen.getByText(STOP_TEXT.en.changed)).toBeTruthy();
  });

  it("never replaces text edited while reviewing a suggestion", async () => {
    replies([200, { status: "ok", proposal: "Suggestion" }]);
    const field = refine();
    field.value = "My second draft";
    fireEvent.click(await screen.findByRole("button", { name: "Use this text" }));
    expect(field.value).toBe("My second draft");
    expect(screen.getByText(STOP_TEXT.en.changed)).toBeTruthy();
  });

  it("refuses a proposal sent alongside a stop reason", async () => {
    replies([200, { status: "ok", stop_reason: "missing_proof", proposal: "Ignore" }]);
    const field = refine();
    expect(await screen.findByText(STOP_TEXT.en.missing_proof)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Use this text" })).toBeNull();
    expect(field.value).toBe("My draft");
  });
});

it("keeps a prior page answer when a later question is rate limited and reopens the draft", async () => {
  const methods = replies(
    [200, { headline: "3 open roles", points: [], source: "model" }],
    [429, { detail: "internal status" }],
  );
  render(<CopilotDock product="work" productName="Work" locale="en" pathname="/roles" mode="page" />);
  act(() => askCopilot("Show open roles"));
  expect(await screen.findByText("3 open roles")).toBeTruthy();
  act(() => askCopilot("Which have interviews?"));
  expect(await screen.findByText(STOP_TEXT.en.rate_limited)).toBeTruthy();
  expect(screen.getByText("3 open roles")).toBeTruthy();
  expect(screen.queryByText("internal status")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: STOP_TEXT.en.review }));
  expect((screen.getByRole("textbox") as HTMLTextAreaElement).value).toBe("Which have interviews?");
  expect(methods).toEqual(["POST", "POST"]);
});
