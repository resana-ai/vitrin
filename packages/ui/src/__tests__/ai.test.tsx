import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  AiDraftButton,
  AiDraftFor,
  AiExplain,
  AiInsight,
  AiLabel,
  AiProse,
  AiSort,
  AiTag,
  CopilotDock,
  askCopilot,
  briefPage,
  parseRun,
  sanitizeAssist,
  toolName,
  useAiLabels,
} from "../ai";

type Call = { url: string; method: string; body: Record<string, unknown> | null };

function mockFetch(answer: (call: Call) => { status: number; body: unknown }) {
  const calls: Call[] = [];
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const call: Call = {
      url: String(input),
      method: init?.method ?? "GET",
      body: typeof init?.body === "string" ? (JSON.parse(init.body) as Record<string, unknown>) : null,
    };
    calls.push(call);
    const { status, body } = answer(call);
    return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
  });
  vi.stubGlobal("fetch", fetchMock);
  return calls;
}

const run = (status: string, extra: Record<string, unknown> = {}) => ({
  id: "run_1",
  status,
  steps: [],
  answer: "",
  pending_approval_id: null,
  ...extra,
});

beforeEach(() => {
  sessionStorage.clear();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("sanitizeAssist", () => {
  it("keeps what the contract allows and caps the rest", () => {
    const out = sanitizeAssist({
      headline: "  Three people start next week  ",
      points: [
        { text: "Risk: Two contracts are unsigned", tone: "risk" },
        { text: "One laptop is ordered", tone: "sparkly" },
        { text: "" },
        ...Array.from({ length: 8 }, (_, index) => ({ text: `extra ${index}`, tone: "good" })),
      ],
      label: { value: "at_risk", confidence: 7, rationale: "Unsigned two days before the start" },
      actions: [{ label: "Send reminders", prompt: "Remind both people to sign" }, { label: "No prompt" }],
      draft: "",
      source: "rules",
    });
    expect(out?.headline).toBe("Three people start next week");
    expect(out?.points).toHaveLength(5);
    expect(out?.points[0]).toEqual({ text: "Two contracts are unsigned", tone: "risk" });
    expect(out?.points[1]).toEqual({ text: "One laptop is ordered", tone: "neutral" });
    expect(out?.label).toEqual({ value: "at_risk", confidence: 1, rationale: "Unsigned two days before the start" });
    expect(out?.actions).toEqual([{ label: "Send reminders", prompt: "Remind both people to sign" }]);
    expect(out?.draft).toBeNull();
    expect(out?.source).toBe("rules");
  });

  it("returns nothing for an empty or malformed answer", () => {
    expect(sanitizeAssist(null)).toBeNull();
    expect(sanitizeAssist("text")).toBeNull();
    expect(sanitizeAssist({ headline: "", points: [], label: null })).toBeNull();
  });
});

describe("parseRun and toolName", () => {
  it("reads a run and keeps only short argument previews", () => {
    const parsed = parseRun(
      run("waiting_approval", {
        pending_approval_id: "apr_1",
        steps: [
          {
            n: 1,
            thought: "Send the reminder",
            tool: "pazira.send_reminder",
            status: "pending_approval",
            arguments: { new_hire_id: "nh_1", note: "x".repeat(400), empty: "", nested: { a: 1 } },
          },
        ],
      }),
    );
    expect(parsed?.status).toBe("waiting_approval");
    expect(parsed?.approvalId).toBe("apr_1");
    expect(parsed?.steps[0]?.args.map(([key]) => key)).toEqual(["new hire id", "note", "nested"]);
    expect(parsed?.steps[0]?.args[1]?.[1]).toHaveLength(140);
    expect(parseRun({ status: "done" })).toBeNull();
  });

  it("names a tool the way a person would", () => {
    expect(toolName("pazira.list_new_hires")).toBe("Pazira · list new hires");
    expect(toolName("resana.delegate")).toBe("Resana · delegate");
    expect(toolName("search")).toBe("search");
  });
});

describe("AiProse", () => {
  it("renders light markdown as elements and never as markup", () => {
    const { container } = render(
      <AiProse
        text={
          "## Next week\nTwo people **start** on `Monday`.\n\n- Sign the [contract](/new-hires/nh_1/contract)\n- Read [the guide](https://example.com/guide)\n\n1. First\n2. Second\n\n<script>alert(1)</script> and [bad](javascript:alert(1))"
        }
      />,
    );
    expect(screen.getByText("start").tagName).toBe("STRONG");
    expect(screen.getByText("Monday").tagName).toBe("CODE");
    expect(screen.getByRole("link", { name: "contract" })).toHaveAttribute("href", "/new-hires/nh_1/contract");
    const outside = screen.getByRole("link", { name: "the guide" });
    expect(outside).toHaveAttribute("target", "_blank");
    expect(outside).toHaveAttribute("rel", "noopener noreferrer");
    expect(container.querySelectorAll("ul li")).toHaveLength(2);
    expect(container.querySelectorAll("ol li")).toHaveLength(2);
    expect(container.querySelector("script")).toBeNull();
    expect(screen.getAllByRole("link")).toHaveLength(2);
    expect(container.textContent).toContain("<script>alert(1)</script>");
  });

  it("lays a table out as a table", () => {
    const { container } = render(
      <AiProse
        text={
          "Where everyone stands:\n\n| Applicant | Stage | Evidence |\n|---|---|---|\n| **Sara** | Technical interview | 7 years of Python\\n12 services in production |\n| Leila | Phone screen | FastAPI |\n\nTwo are waiting."
        }
      />,
    );
    expect(container.querySelectorAll("table")).toHaveLength(1);
    expect(screen.getAllByRole("columnheader").map((cell) => cell.textContent)).toEqual(["Applicant", "Stage", "Evidence"]);
    expect(container.querySelectorAll("tbody tr")).toHaveLength(2);
    expect(screen.getByText("Sara").tagName).toBe("STRONG");
    expect(container.querySelector("tbody tr td:last-child br")).not.toBeNull();
    expect(container.textContent).not.toContain("|");
    expect(container.textContent).not.toContain("---");
    expect(container.querySelector(".rai-prose > p:last-child")?.textContent).toBe("Two are waiting.");
  });

  it("keeps one numbered list going when each entry carries its own bullets", () => {
    const { container } = render(
      <AiProse text={"1. **Kaveh** starts on Monday\n- Contract: sent\n- Tasks: 2 open\n\n1. **Arman** starts on Wednesday\n- Still a draft\n\nBoth need a nudge."} />,
    );
    expect(container.querySelectorAll("ol")).toHaveLength(1);
    expect(container.querySelectorAll("ol > li")).toHaveLength(2);
    expect(container.querySelectorAll("ol > li:first-child ul li")).toHaveLength(2);
    expect(container.querySelector(".rai-prose > p:last-child")?.textContent).toBe("Both need a nudge.");
  });
});

describe("CopilotDock", () => {
  const dock = () =>
    render(
      <>
        <main>
          <h1>New hires</h1>
          <p>Three people start next week.</p>
        </main>
        <CopilotDock
          product="pazira"
          productName="Pazira"
          locale="en"
          pathname="/new-hires"
          suggestions={["Who starts next week?", "What is still missing?"]}
          fullHref="https://core.example.com/copilot?from=pazira"
        />
      </>,
    );

  it("stays closed until asked, then answers in place with the page as context", async () => {
    const calls = mockFetch(() => ({ status: 202, body: run("done", { answer: "**Sara** starts on Monday." }) }));
    dock();
    const panel = screen.getByRole("complementary", { hidden: true });
    expect(panel).toHaveAttribute("data-open", "false");
    expect(panel).toHaveAttribute("inert");
    act(() => askCopilot("Who starts next week?"));
    expect(panel).toHaveAttribute("data-open", "true");
    expect(panel).not.toHaveAttribute("inert");
    expect(await screen.findByText("Sara")).toBeInTheDocument();
    expect(calls).toHaveLength(1);
    expect(calls[0]?.url).toBe("/api/copilot/runs");
    expect(calls[0]?.body?.locale).toBe("en");
    expect(calls[0]?.body?.goal).toBe('Who starts next week?\n\n[Asked from Pazira, page /new-hires, "New hires"]');
    expect(within(panel).getByText("Who starts next week?")).toBeInTheDocument();
  });

  it("follows a running run until it is done", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let reads = 0;
    const calls = mockFetch((call) => {
      if (call.method === "POST") return { status: 202, body: run("running") };
      reads += 1;
      return reads < 2
        ? {
            status: 200,
            body: run("running", { steps: [{ n: 1, tool: "pazira.list_new_hires", status: "running", arguments: {} }] }),
          }
        : {
            status: 200,
            body: run("done", {
              answer: "Two contracts are unsigned.",
              steps: [{ n: 1, thought: "Read the list", tool: "pazira.list_new_hires", status: "ok", arguments: {} }],
            }),
          };
    });
    dock();
    act(() => askCopilot("What is still missing?"));
    await act(() => vi.advanceTimersByTimeAsync(1200));
    expect(screen.getByText("Working: Pazira · list new hires")).toBeInTheDocument();
    await act(() => vi.advanceTimersByTimeAsync(1200));
    expect(screen.getByText("Two contracts are unsigned.")).toBeInTheDocument();
    expect(screen.getByText("What I did (1 step)")).toBeInTheDocument();
    expect(calls.filter((call) => call.method === "GET").map((call) => call.url)).toEqual([
      "/api/copilot/runs/run_1",
      "/api/copilot/runs/run_1",
    ]);
  });

  it("waits for the person before anything that changes something", async () => {
    const calls = mockFetch((call) =>
      call.url.endsWith("/decisions")
        ? { status: 202, body: run("done", { answer: "The reminder is sent." }) }
        : {
            status: 202,
            body: run("waiting_approval", {
              pending_approval_id: "apr_9",
              steps: [
                {
                  n: 1,
                  thought: "Send Sara a reminder to sign",
                  tool: "pazira.send_reminder",
                  status: "pending_approval",
                  arguments: { new_hire_id: "nh_1" },
                },
              ],
            }),
          },
    );
    dock();
    act(() => askCopilot("Remind Sara to sign"));
    expect(await screen.findByText("Needs your approval")).toBeInTheDocument();
    expect(screen.getByText("Send Sara a reminder to sign")).toBeInTheDocument();
    expect(screen.getByText("Pazira · send reminder")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Approve" }));
    expect(await screen.findByText("The reminder is sent.")).toBeInTheDocument();
    expect(screen.getByText("Approved")).toBeInTheDocument();
    const decision = calls.find((call) => call.url.endsWith("/decisions"));
    expect(decision?.url).toBe("/api/copilot/runs/run_1/decisions");
    expect(decision?.body).toEqual({ approval_id: "apr_9", decision: "approve" });
  });

  it("says so when Copilot cannot start, and offers another try", async () => {
    mockFetch(() => ({ status: 503, body: { title: "down" } }));
    dock();
    act(() => askCopilot("Who starts next week?"));
    expect(await screen.findByText(/Copilot could not finish this/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
  });

  it("briefs the person on the page they are on", async () => {
    const calls = mockFetch(() => ({
      status: 200,
      body: {
        headline: "Three people start next week.",
        points: [{ text: "Two contracts are unsigned", tone: "risk" }],
        actions: [{ label: "Chase the contracts", prompt: "Remind everyone with an unsigned contract" }],
        source: "model",
      },
    }));
    dock();
    act(() => briefPage());
    expect(await screen.findByText("Three people start next week.")).toBeInTheDocument();
    expect(calls[0]?.url).toBe("/api/copilot/assist");
    expect(calls[0]?.body).toMatchObject({
      product: "pazira",
      surface: "page",
      task: "summarize",
      locale: "en",
      title: "New hires",
      context: { path: "/new-hires" },
    });
    expect(String((calls[0]?.body?.context as { page_text: string }).page_text)).toContain("Three people start next week.");
    fireEvent.click(screen.getByRole("button", { name: "Chase the contracts" }));
    await waitFor(() => expect(calls.some((call) => call.url === "/api/copilot/runs")).toBe(true));
  });

  it("does not pass a summary written without a model off as a brief", async () => {
    let round = 0;
    mockFetch(() => {
      round += 1;
      return round === 1
        ? { status: 200, body: { headline: "New hires", points: [{ text: "Path: /new-hires" }], source: "rules" } }
        : { status: 200, body: { headline: "Three people start next week.", points: [], source: "model" } };
    });
    dock();
    act(() => briefPage());
    expect(await screen.findByText("AI is not available right now.")).toBeInTheDocument();
    expect(screen.queryByText("Path: /new-hires")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("Three people start next week.")).toBeInTheDocument();
  });

  it("offers the page's questions first, sends on Enter and closes on Escape", async () => {
    const calls = mockFetch(() => ({ status: 202, body: run("done", { answer: "Done." }) }));
    dock();
    const opener = screen.getByRole("button", { name: "Resana Copilot" });
    fireEvent.click(opener);
    const panel = screen.getByRole("complementary");
    expect(within(panel).getByRole("button", { name: "Brief me on this page" })).toBeInTheDocument();
    expect(within(panel).getByRole("button", { name: "What is still missing?" })).toBeInTheDocument();
    expect(within(panel).getByRole("link", { name: "Open the full Copilot" })).toHaveAttribute(
      "href",
      "https://core.example.com/copilot?from=pazira",
    );
    const field = within(panel).getByRole("textbox");
    fireEvent.change(field, { target: { value: "ok" } });
    fireEvent.keyDown(field, { key: "Enter" });
    expect(calls).toHaveLength(0);
    fireEvent.change(field, { target: { value: "Who is late?" } });
    fireEvent.keyDown(field, { key: "Enter" });
    expect(await screen.findByText("Done.")).toBeInTheDocument();
    expect(field).toHaveValue("");
    fireEvent.keyDown(field, { key: "Escape" });
    expect(panel).toHaveAttribute("data-open", "false");
  });

  it("answers from the page itself where there is no Copilot to run", async () => {
    const calls = mockFetch(() => ({
      status: 200,
      body: { headline: "Sara starts first, on Monday.", points: [{ text: "Her contract is unsigned", tone: "risk" }], source: "model" },
    }));
    render(
      <>
        <main>
          <h1>New hires</h1>
          <p>Sara starts on Monday.</p>
        </main>
        <CopilotDock product="ahanroba" productName="Ahanroba" locale="en" pathname="/talent" mode="page" />
      </>,
    );
    act(() => askCopilot("Who starts first?"));
    expect(await screen.findByText("Sara starts first, on Monday.")).toBeInTheDocument();
    expect(screen.getByText("Answers from this page of Ahanroba")).toBeInTheDocument();
    expect(screen.queryByText("This page, in brief")).not.toBeInTheDocument();
    expect(calls).toHaveLength(1);
    expect(calls[0]?.url).toBe("/api/copilot/assist");
    expect(calls[0]?.body).toMatchObject({
      product: "ahanroba",
      surface: "page",
      task: "explain",
      instruction: "Who starts first?",
      context: { path: "/talent" },
    });
  });

  it("keeps a chat for the person it belongs to and forgets anyone else's", async () => {
    mockFetch(() => ({ status: 202, body: run("done", { answer: "Done." }) }));
    sessionStorage.setItem(
      "resana:copilot:pazira:Sara",
      JSON.stringify([{ id: "m1", role: "user", text: "Sara's private question" }]),
    );
    sessionStorage.setItem(
      "resana:copilot:pazira:Negar",
      JSON.stringify([{ id: "m2", role: "user", text: "Negar's earlier question" }]),
    );
    render(<CopilotDock product="pazira" productName="Pazira" locale="en" pathname="/tasks" owner="Negar" />);
    fireEvent.click(screen.getByRole("button", { name: "Resana Copilot" }));
    expect(await screen.findByText("Negar's earlier question")).toBeInTheDocument();
    expect(screen.queryByText("Sara's private question")).not.toBeInTheDocument();
    expect(sessionStorage.getItem("resana:copilot:pazira:Sara")).toBeNull();
    act(() => askCopilot("What is due today?"));
    expect(await screen.findByText("Done.")).toBeInTheDocument();
    await waitFor(() => expect(sessionStorage.getItem("resana:copilot:pazira:Negar")).toContain("What is due today?"));
  });

  it("answers in Persian when the page is Persian", async () => {
    const calls = mockFetch(() => ({ status: 202, body: run("done", { answer: "انجام شد." }) }));
    render(<CopilotDock product="pazira" productName="پذیرا" locale="fa" pathname="/tasks" />);
    act(() => askCopilot("چه کسی هفته‌ی آینده شروع می‌کند؟"));
    expect(await screen.findByText("انجام شد.")).toBeInTheDocument();
    expect(calls[0]?.body?.locale).toBe("fa");
    expect(screen.getByRole("heading", { name: "دستیار رسانا" })).toBeInTheDocument();
  });
});

describe("AiInsight", () => {
  const context = { starting: 3, unsigned: 2 };

  it("reads the page's numbers and offers the next step to Copilot", async () => {
    const calls = mockFetch(() => ({
      status: 200,
      body: {
        headline: "Two of three contracts are unsigned.",
        points: [{ text: "Sara starts on Monday without a contract", tone: "risk" }],
        label: { value: "at_risk", confidence: 0.82, rationale: "Unsigned close to the start" },
        actions: [{ label: "Send reminders", prompt: "Remind people with unsigned contracts" }],
        source: "model",
      },
    }));
    const asked = vi.fn();
    window.addEventListener("resana:copilot-ask", (event) => asked((event as CustomEvent).detail));
    render(
      <AiInsight
        product="pazira"
        surface="new_hires"
        locale="en"
        task="classify"
        title="New hires"
        context={context}
        labels={[
          { value: "on_track", title: "On track", tone: "good" },
          { value: "at_risk", title: "At risk", tone: "risk" },
        ]}
      />,
    );
    expect(screen.getByRole("region", { name: "AI read" })).toHaveAttribute("aria-busy", "true");
    expect(await screen.findByText("Two of three contracts are unsigned.")).toBeInTheDocument();
    expect(screen.getByText("At risk")).toBeInTheDocument();
    expect(screen.getByText(/82% sure/)).toBeInTheDocument();
    expect(calls[0]?.body).toMatchObject({
      product: "pazira",
      surface: "new_hires",
      task: "classify",
      context,
      labels: [
        { value: "on_track", description: "On track" },
        { value: "at_risk", description: "At risk" },
      ],
    });
    fireEvent.click(screen.getByRole("button", { name: "Send reminders" }));
    expect(asked).toHaveBeenCalledWith({ goal: "Remind people with unsigned contracts" });
    fireEvent.click(screen.getByRole("button", { name: "Read again" }));
    await waitFor(() => expect(calls).toHaveLength(2));
    expect(calls[1]?.body?.refresh).toBe(true);
  });

  it("leaves the page alone when AI is not there", async () => {
    mockFetch(() => ({ status: 404, body: { title: "Not found" } }));
    const { container } = render(<AiInsight product="pazira" surface="tasks" locale="en" context={context} />);
    await waitFor(() => expect(container).toBeEmptyDOMElement());
  });

  it("marks a summary that was written without a model, and asks the model once more", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let asked = 0;
    const calls = mockFetch(() => {
      asked += 1;
      return asked === 1
        ? { status: 200, body: { headline: "New hires", points: [{ text: "starting: 3" }], source: "rules" } }
        : { status: 200, body: { headline: "Three people start, *two* unsigned.", points: [], source: "model" } };
    });
    render(<AiInsight product="pazira" surface="new_hires" locale="en" context={context} />);
    expect(await screen.findByText(/Without AI/)).toBeInTheDocument();
    await act(() => vi.advanceTimersByTimeAsync(5200));
    expect(await screen.findByText(/Three people start/)).toBeInTheDocument();
    expect(screen.queryByText(/Without AI/)).not.toBeInTheDocument();
    expect(calls).toHaveLength(2);
    expect(calls[1]?.body?.refresh).toBe(true);
    await act(() => vi.advanceTimersByTimeAsync(12000));
    expect(calls).toHaveLength(2);
  });
});

describe("AiExplain and AiDraftButton", () => {
  it("explains only when asked", async () => {
    const calls = mockFetch(() => ({
      status: 200,
      body: { headline: "Most people leave before the interview.", points: [], actions: [], source: "model" },
    }));
    render(<AiExplain product="fori" surface="reports.funnel" locale="en" title="Hiring funnel" context={{ applied: 21 }} />);
    expect(calls).toHaveLength(0);
    const toggle = screen.getByRole("button", { name: "Explain this" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(toggle);
    expect(await screen.findByText("Most people leave before the interview.")).toBeInTheDocument();
    expect(calls[0]?.body).toMatchObject({ task: "explain", surface: "reports.funnel", title: "Hiring funnel" });
    fireEvent.click(screen.getByRole("button", { name: "Hide" }));
    expect(screen.queryByText("Most people leave before the interview.")).not.toBeInTheDocument();
  });

  it("hands a draft to the form, and says so when there is none", async () => {
    let ok = true;
    const calls = mockFetch(() =>
      ok ? { status: 200, body: { headline: "", draft: "Welcome to the team, Sara.", source: "model" } } : { status: 503, body: {} },
    );
    const onDraft = vi.fn();
    render(
      <AiDraftButton product="pazira" surface="welcome_note" locale="en" context={{ name: "Sara" }} onDraft={onDraft} label="Write it for me" />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Write it for me" }));
    await waitFor(() => expect(onDraft).toHaveBeenCalledWith("Welcome to the team, Sara."));
    expect(calls[0]?.body).toMatchObject({ task: "draft", refresh: true });
    ok = false;
    fireEvent.click(screen.getByRole("button", { name: "Write it for me" }));
    expect(await screen.findByText("AI is not available right now.")).toBeInTheDocument();
    expect(onDraft).toHaveBeenCalledTimes(1);
  });
});

describe("AiDraftFor", () => {
  it("drafts into a field of its form from what the form already says, and leaves secrets out", async () => {
    const calls = mockFetch(() => ({
      status: 200,
      body: { headline: "", draft: "Hello Kamran, yes, 5 pm works. See you at the Shahran branch.", source: "model" },
    }));
    render(
      <form>
        <input type="hidden" name="thread_id" defaultValue="thr_1" />
        <input type="password" name="pin" defaultValue="1234" />
        <select name="template" defaultValue="time">
          <option value="">No template</option>
          <option value="time">Another time</option>
        </select>
        <textarea name="text" maxLength={100} defaultValue="" aria-label="Reply" />
        <AiDraftFor
          target="text"
          product="fori"
          surface="inbox_reply"
          locale="en"
          label="Draft a reply"
          context={{ thread: [{ from: "applicant", text: "Can I come at 5?" }] }}
        />
      </form>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Draft a reply" }));
    const field = screen.getByRole("textbox", { name: "Reply" });
    await waitFor(() => expect(field).toHaveValue("Hello Kamran, yes, 5 pm works. See you at the Shahran branch."));
    expect(calls[0]?.body).toMatchObject({
      task: "draft",
      surface: "inbox_reply",
      context: { thread: [{ from: "applicant", text: "Can I come at 5?" }], form: { template: "Another time" } },
    });
    expect(JSON.stringify(calls[0]?.body)).not.toContain("thr_1");
    expect(JSON.stringify(calls[0]?.body)).not.toContain("1234");
  });
});

describe("useAiLabels", () => {
  const OPTIONS = [
    { value: "doing_well", title: "Doing well", tone: "good" as const },
    { value: "needs_attention", title: "Needs attention", tone: "risk" as const },
  ];

  function Rows({ items }: { items: { id: string; text: string }[] }) {
    const verdicts = useAiLabels({ product: "pazira", surface: "checkins", locale: "en", labels: OPTIONS, items });
    return (
      <ul>
        {items.map((item) => (
          <li key={item.id} data-testid={item.id}>
            <AiLabel id={item.id} verdicts={verdicts} options={OPTIONS} locale="en" />
          </li>
        ))}
      </ul>
    );
  }

  it("sorts a whole list with one call and shows why", async () => {
    const calls = mockFetch(() => ({
      status: 200,
      body: {
        items: [
          { id: "c1", label: "doing_well", confidence: 0.9, rationale: "Says the first week went smoothly" },
          { id: "c2", label: "needs_attention", confidence: 0.7, rationale: "Still has no laptop" },
          { id: "c3", label: null, confidence: 0, rationale: "" },
        ],
        source: "model",
      },
    }));
    render(
      <Rows
        items={[
          { id: "c1", text: "The first week went smoothly." },
          { id: "c2", text: "I still have no laptop." },
          { id: "c3", text: "" },
        ]}
      />,
    );
    expect(screen.getByTestId("c1").querySelector("[data-loading]")).not.toBeNull();
    expect(await screen.findByText("Doing well")).toBeInTheDocument();
    expect(screen.getByText("Needs attention").closest(".rai-label")).toHaveAttribute("data-tone", "risk");
    expect(screen.getByText("Needs attention").closest(".rai-label")).toHaveAttribute(
      "title",
      "Still has no laptop · 70% sure",
    );
    expect(screen.getByTestId("c3")).toBeEmptyDOMElement();
    expect(calls).toHaveLength(1);
    expect(calls[0]?.url).toBe("/api/copilot/classify");
    expect((calls[0]?.body?.items as unknown[]).length).toBe(3);
  });

  it("tags rows anywhere under a sorted list, and nothing outside one", async () => {
    const calls = mockFetch(() => ({
      status: 200,
      body: { items: [{ id: "c1", label: "needs_attention", confidence: 0.6, rationale: "No laptop yet" }], source: "model" },
    }));
    render(
      <>
        <AiSort
          product="pazira"
          surface="checkins"
          locale="en"
          options={OPTIONS}
          items={[{ id: "c1", text: "I still have no laptop." }]}
          instruction="Judge how the new hire is doing"
        >
          <article data-testid="inside">
            <AiTag id="c1" />
          </article>
        </AiSort>
        <article data-testid="outside">
          <AiTag id="c1" />
        </article>
      </>,
    );
    expect(await within(screen.getByTestId("inside")).findByText("Needs attention")).toBeInTheDocument();
    expect(screen.getByTestId("outside")).toBeEmptyDOMElement();
    expect(calls[0]?.body?.instruction).toBe("Judge how the new hire is doing");
  });

  it("shows no label at all when the classifier is not there", async () => {
    mockFetch(() => ({ status: 404, body: {} }));
    render(<Rows items={[{ id: "c1", text: "Fine." }]} />);
    await waitFor(() => expect(screen.getByTestId("c1")).toBeEmptyDOMElement());
  });
});
