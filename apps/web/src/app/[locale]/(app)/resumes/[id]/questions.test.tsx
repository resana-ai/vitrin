import { act, fireEvent, screen } from "@testing-library/react";
import { useState } from "react";
import { beforeEach, expect, it, vi } from "vitest";
import type { Content } from "@/lib/resume";
import { renderUI } from "@/test/intl";
import { Questions } from "./questions";

const api = vi.hoisted(() => ({ answerQuestion: vi.fn(), rewriteLine: vi.fn(), decide: vi.fn() }));
vi.mock("@/lib/mutations", () => api);
vi.mock("@/i18n/navigation", () => ({
  Link: (props: React.ComponentProps<"a">) => <a {...props} />,
  useRouter: () => ({ refresh: vi.fn() }),
}));

const line = "Built a reporting tool";
const improved = "Built a reporting tool used by 65 analysts";
function interview(initial = line) {
  function Interview() {
    const [content, change] = useState({
      experience: ["Studio", "Workshop"].map((company) => ({
        company: { en: company },
        highlights: [{ text: { en: initial, fa: "گزارش فروش" } }],
      })),
    } as unknown as Content);
    return <>
      <Questions resumeId="draft" content={content} lang="en" change={change} />
      <output data-testid="record">{JSON.stringify(content)}</output>
    </>;
  }
  renderUI(<Interview />, "en");
}
const press = (name: string) => act(async () => { fireEvent.click(screen.getByRole("button", { name })); });
const typeAnswer = () => fireEvent.change(screen.getByLabelText("Your answer"), { target: { value: " 65 analysts " } });
const saved = () => screen.getByTestId("record").textContent ?? "";
beforeEach(() => {
  api.answerQuestion.mockReset().mockResolvedValue({ ok: true });
  api.rewriteLine.mockReset().mockResolvedValue({ ok: true, data: { suggestion_id: "s1", rewritten_text: improved } });
  api.decide.mockReset().mockResolvedValue({ ok: true });
});

it("asks about each employer separately even when their bullet points match", async () => {
  interview();
  expect(screen.getByText("Studio")).toBeVisible();
  await press("Next question");
  expect(screen.getByText("Workshop")).toBeVisible();
  await press("Next question");
  expect(screen.getByText("No more questions.")).toBeVisible();
  expect(api.answerQuestion).not.toHaveBeenCalled();
});

it("leaves measurable results alone", () => {
  interview(improved);
  expect(screen.queryByText("Save the answer")).toBeNull();
});

it("keeps the answer after a failed save, then waits for an explicit decision on the rewrite", async () => {
  api.answerQuestion.mockResolvedValueOnce({ ok: false, error: { title: "Please reconnect" } });
  interview();
  expect(screen.getByText("Save the answer")).toBeDisabled();
  typeAnswer();
  await press("Save the answer");
  expect(screen.getByText("Please reconnect")).toBeVisible();
  expect(screen.getByLabelText("Your answer")).toHaveValue(" 65 analysts ");
  expect(api.rewriteLine).not.toHaveBeenCalled();
  await press("Save the answer");
  expect(api.answerQuestion).toHaveBeenLastCalledWith("65 analysts");
  expect(api.rewriteLine).toHaveBeenCalledWith("draft", "/experience/0/highlights/0/text/en", line);
  expect(saved()).not.toContain(improved);
  await press("Accept");
  expect(api.decide).toHaveBeenCalledWith("s1", "accepted");
  expect(saved()).toContain(improved);
  expect(saved()).toContain("گزارش فروش");
  expect(screen.getByText("Workshop")).toBeVisible();
});

it("keeps the answer editable and warns about a possible write when the response is lost", async () => {
  api.answerQuestion.mockRejectedValueOnce(new Error("interrupted"));
  interview();
  typeAnswer();
  await press("Save the answer");
  expect(screen.getByText(/Check My facts/)).toBeVisible();
  expect(screen.getByLabelText("Your answer")).toHaveValue(" 65 analysts ");
  expect(screen.getByRole("button", { name: "Save the answer" })).toBeEnabled();
  expect(api.answerQuestion).toHaveBeenCalledOnce();
  expect(api.rewriteLine).not.toHaveBeenCalled();
});

it.each(["interrupted", "blank", "unchanged"])("lets the person finish by hand after a confirmed answer and a %s rewrite", async (outcome) => {
  if (outcome === "interrupted") api.rewriteLine.mockRejectedValueOnce(new Error("interrupted"));
  else api.rewriteLine.mockResolvedValueOnce({ ok: true, data: { suggestion_id: "s1", rewritten_text: outcome === "blank" ? "  " : line } });
  interview();
  typeAnswer();
  await press("Save the answer");
  expect(screen.getByText("No better wording was suggested")).toBeVisible();
  expect(screen.getByRole("textbox")).toHaveValue(line);
  fireEvent.change(screen.getByRole("textbox"), { target: { value: improved } });
  await press("Accept");
  expect(saved()).toContain(improved);
  expect(api.answerQuestion).toHaveBeenCalledOnce();
  expect(api.decide).not.toHaveBeenCalled();
});

it("leaves the original line in place after a rejected rewrite", async () => {
  interview();
  typeAnswer();
  await press("Save the answer");
  await press("Reject");
  expect(api.decide).toHaveBeenCalledWith("s1", "rejected");
  expect(saved()).not.toContain(improved);
});

it.each([true, false])("offers manual editing without resaving the answer when the model is unavailable (%s)", async (offline) => {
  api.rewriteLine.mockResolvedValueOnce(offline
    ? { ok: false, error: { title: "Model unavailable" } }
    : { ok: true, data: { needs_user_clarification: true } });
  interview();
  typeAnswer();
  await press("Save the answer");
  expect(screen.getByText(offline ? "Model unavailable" : "No better wording was suggested")).toBeVisible();
  fireEvent.change(screen.getByRole("textbox"), { target: { value: improved } });
  await press("Accept");
  expect(saved()).toContain(improved);
  expect(api.answerQuestion).toHaveBeenCalledTimes(1);
  expect(api.decide).not.toHaveBeenCalled();
});
