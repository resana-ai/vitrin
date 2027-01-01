import { act, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { Content, PatchStep } from "@/lib/resume";
import { renderUI, translator } from "@/test/intl";
import { Editor } from "./editor";

/** The writing desk with the network replaced: what is saved, when, and what the person sees when it is not. */
const api = vi.hoisted(() => ({ saveResume: vi.fn(), rewriteLine: vi.fn(), translateText: vi.fn(), answerQuestion: vi.fn(), decide: vi.fn(), analyzeResume: vi.fn(), fitResume: vi.fn() }));
const said = vi.hoisted(() => vi.fn());
vi.mock("@/lib/mutations", () => api);
vi.mock("@resana/ui/toast", async (real) => ({ ...(await real<object>()), toast: said }));
vi.mock("@/i18n/navigation", () => ({ Link: (props: React.ComponentProps<"a">) => <a {...props} />, useRouter: () => ({ refresh: vi.fn() }) }));

const t = translator("editor") as unknown as (key: string, values?: Record<string, string | number>) => string;
const ID = "0b5cf3a2-7d1e-4c58-9a3b-1f2e3d4c5b6a";
const LINE = "گزارش‌های فروش را ساختم";
const content = {
  basics: { full_name: { fa: "سارا رضایی" }, headline: { fa: "تحلیلگر داده" } },
  experience: [
    { position: { fa: "تحلیلگر" }, company: { fa: "شرکت آبان" }, highlights: [{ text: { fa: LINE } }] },
    { position: { fa: "کارآموز" }, company: { fa: "شرکت مهر" } },
  ],
} as unknown as Content;

const pass = (ms = 1000) => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));
const name = () => screen.getByLabelText(new RegExp(t("fields.full_name")));
const type = (field: HTMLElement, value: string) => fireEvent.change(field, { target: { value } });
const press = (label: string | RegExp, inside: HTMLElement = document.body) => act(async () => void fireEvent.click(within(inside).getAllByRole("button", { name: label })[0]!));
const section = (id: string) => document.getElementById(`section-${id}`)!;
const steps = () => JSON.stringify(api.saveResume.mock.calls.at(-1)?.[2] as PatchStep[]);
const status = () => screen.getByRole("status", { name: t("saveStatus") }).textContent;
const merged = (fullName: string): Content => ({
  ...content,
  basics: { full_name: { fa: fullName }, headline: { fa: "عنوان ذخیره‌شده در برگهٔ دیگر" } },
});
const show = async () => {
  renderUI(<Editor id={ID} revision={4} content={content} />);
  await pass(0);
};

beforeEach(() => {
  vi.useFakeTimers();
  for (const one of [...Object.values(api), said]) one.mockReset();
  api.decide.mockResolvedValue({ ok: true });
  let revision = 4;
  api.saveResume.mockImplementation(async () => ({ revision: ++revision }));
  vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 503 })));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("saves only what changed, after the person stopped typing", async () => {
  await show();
  type(name(), "سارا");
  await pass(400);
  type(name(), "سارا رضایی نژاد");
  await pass(400);
  expect(api.saveResume).not.toHaveBeenCalled();
  await pass();
  expect(api.saveResume).toHaveBeenCalledOnce();
  expect(api.saveResume.mock.calls[0]?.slice(0, 2)).toEqual([ID, 4]);
  expect(steps()).toContain("سارا رضایی نژاد");
  expect(steps()).not.toContain("شرکت آبان");
  expect(status()).toBe(t("saved"));
});

it("sends what was typed while a save was on its way, over the new revision", async () => {
  await show();
  let first: (answer: unknown) => void = () => {};
  api.saveResume.mockImplementationOnce(() => new Promise((resolve) => (first = resolve)));
  type(name(), "یک");
  await pass();
  type(name(), "دو");
  await pass();
  expect(api.saveResume).toHaveBeenCalledOnce();
  await act(async () => first({ revision: 5 }));
  await pass();
  expect(api.saveResume).toHaveBeenCalledTimes(2);
  expect(api.saveResume.mock.calls[1]?.[1]).toBe(5);
  expect(steps()).toContain("دو");
});

it("asks before it writes over another tab, and warns before the page is left", async () => {
  await show();
  api.saveResume.mockResolvedValueOnce({ conflict: 9 });
  type(name(), "متن من");
  await pass();
  expect(screen.getByText(t("conflict"))).toBeInTheDocument();
  type(name(), "متن من، بیشتر");
  await pass();
  expect(api.saveResume).toHaveBeenCalledOnce();
  const leave = new Event("beforeunload", { cancelable: true });
  window.dispatchEvent(leave);
  expect(leave.defaultPrevented).toBe(true);
  api.saveResume.mockResolvedValueOnce({ revision: 10, content: merged("متن من، بیشتر") });
  await press(t("keepMine"));
  expect(api.saveResume.mock.calls[1]?.[1]).toBe(9);
  expect(steps()).toContain("متن من، بیشتر");
  expect(steps()).not.toContain("headline");
  expect(screen.getByDisplayValue("عنوان ذخیره‌شده در برگهٔ دیگر")).toBeVisible();
  expect(status()).toBe(t("saved"));
});

it("reads the other tab's content when I undo all of my edits before resolving a conflict", async () => {
  await show();
  const opened = (name() as HTMLInputElement).value;
  api.saveResume.mockResolvedValueOnce({ conflict: 9 });
  type(name(), "نام موقت");
  await pass();
  type(name(), opened);
  await pass();
  expect(api.saveResume).toHaveBeenCalledOnce();
  api.saveResume.mockResolvedValueOnce({ revision: 9, content: merged("نام جدید") });
  await press(t("keepMine"));
  expect(api.saveResume).toHaveBeenLastCalledWith(ID, 9, [], true);
  expect(name()).toHaveValue("نام جدید");
  expect(status()).toBe(t("saved"));
  await pass();
  expect(api.saveResume).toHaveBeenCalledTimes(2);
});

it("reconciles only after later edits are saved and asks again for a second conflicting revision", async () => {
  await show();
  let finish!: () => void;
  api.saveResume
    .mockResolvedValueOnce({ conflict: 9 })
    .mockImplementationOnce(() => new Promise((resolve) => {
      finish = () => resolve({ revision: 10, content: merged("اول") });
    }))
    .mockResolvedValueOnce({ conflict: 11 })
    .mockResolvedValueOnce({ revision: 12, content: merged("دوم") });
  type(name(), "اول");
  await pass();
  await press(t("keepMine"));
  type(name(), "دوم");
  await act(async () => finish());
  await pass();
  expect(name()).toHaveValue("دوم");
  expect(api.saveResume).toHaveBeenCalledTimes(3);
  expect(api.saveResume.mock.calls[2]?.[1]).toBe(10);
  expect(steps()).toContain("دوم");
  expect(status()).toBe(t("notSaved"));
  await press(t("keepMine"));
  expect(api.saveResume.mock.calls[3]?.[1]).toBe(11);
  expect(name()).toHaveValue("دوم");
  expect(screen.getByDisplayValue("عنوان ذخیره‌شده در برگهٔ دیگر")).toBeVisible();
  expect(status()).toBe(t("saved"));
});

it("keeps the text and says why when it was not saved", async () => {
  await show();
  api.saveResume.mockResolvedValueOnce({ failed: "ویترین موقتاً در دسترس نیست" });
  type(name(), "متن من");
  await pass();
  expect(screen.getByText("ویترین موقتاً در دسترس نیست")).toBeInTheDocument();
  expect(status()).toBe(t("notSaved"));
  expect(name()).toHaveValue("متن من");
  await press(t("again"));
  expect(status()).toBe(t("saved"));
});

it("writes nothing of the assistant into the résumé before the person accepts it", async () => {
  await show();
  const line = () => screen.getByLabelText(t("line", { n: 1 }));
  api.rewriteLine.mockResolvedValue({ ok: true, data: {
    suggestion_id: "s1", rewritten_text: "گزارش‌های فروش را هر هفته ساختم",
    evidence: [{id: "metric", label: "هر هفته", position: 202}],
  } });
  await press(t("rewrite"));
  expect(api.rewriteLine).toHaveBeenCalledWith(ID, "/experience/0/highlights/0/text/fa", LINE);
  expect(screen.getByRole("link", {name: /هر هفته/})).toHaveAttribute("href", "/facts?view=confirmed&cursor=200#record-metric");
  await pass();
  expect(line()).toHaveValue(LINE);
  expect(api.saveResume).not.toHaveBeenCalled();
  await press(t("reject"));
  expect(api.decide).toHaveBeenLastCalledWith("s1", "rejected");
  expect(line()).toHaveValue(LINE);

  await press(t("rewrite"));
  await press(t("accept"));
  expect(api.decide).toHaveBeenLastCalledWith("s1", "accepted");
  await pass();
  expect(steps()).toContain("هر هفته");

  api.rewriteLine.mockResolvedValue({ ok: true, data: { suggestion_id: "s2", rewritten_text: "متن دیگر" } });
  await press(t("rewrite"));
  type(within(screen.getByRole("group", { name: t("suggestion") })).getByRole("textbox"), "متن خودم");
  await press(t("accept"));
  expect(api.decide).toHaveBeenLastCalledWith("s2", "edited");
  expect(line()).toHaveValue("متن خودم");
});

it("keeps the original sentence when the evidence was withdrawn before confirmation", async () => {
  await show();
  api.rewriteLine.mockResolvedValue({ ok: true, data: { suggestion_id: "s1", rewritten_text: "متن پیشنهادی" } });
  await press(t("rewrite"));
  api.decide.mockResolvedValueOnce({ ok: false, error: { status: 422, title: "منبع دیگر تأیید نشده است" } });
  await press(t("accept"));
  await pass();
  expect(screen.getByRole("alert")).toHaveTextContent("منبع دیگر تأیید نشده است");
  expect(screen.getByLabelText(t("line", { n: 1 }))).toHaveValue(LINE);
  expect(api.saveResume).not.toHaveBeenCalled();
  type(within(screen.getByRole("group", { name: t("suggestion") })).getByRole("textbox"), "نوشتهٔ خودم");
  await press(t("accept"));
  await pass();
  expect(api.decide).toHaveBeenLastCalledWith("s1", "edited");
  expect(steps()).toContain("نوشتهٔ خودم");
});

it("drops a superseded offer and keeps focus when the owner types over the source", async () => {
  await show();
  const line = screen.getByLabelText(t("line", { n: 1 }));
  api.rewriteLine.mockResolvedValueOnce({ ok: true, data: { suggestion_id: "s1", rewritten_text: "نوشتهٔ قدیمی" } });
  await press(t("rewrite"));
  expect(screen.getByRole("group", { name: t("suggestion") })).toBeVisible();
  line.focus();
  type(line, "نوشتهٔ تازه");
  expect(line).toHaveFocus();
  expect(screen.queryByRole("group", { name: t("suggestion") })).toBeNull();
  expect(api.decide).not.toHaveBeenCalled();
  await pass();
  expect(steps()).toContain("نوشتهٔ تازه");
  expect(steps()).not.toContain("نوشتهٔ قدیمی");
});

it("does not restore an old sentence when a delayed decision finishes", async () => {
  await show();
  const line = screen.getByLabelText(t("line", { n: 1 }));
  api.rewriteLine.mockResolvedValueOnce({ ok: true, data: { suggestion_id: "s1", rewritten_text: "نوشتهٔ قدیمی" } });
  await press(t("rewrite"));
  let finish!: () => void;
  api.decide.mockImplementationOnce(() => new Promise((resolve) => { finish = () => resolve({ ok: true }); }));
  await press(t("accept"));
  type(line, "این متن جدید است");
  await act(async () => finish());
  await pass();
  expect(line).toHaveValue("این متن جدید است");
  expect(steps()).not.toContain("نوشتهٔ قدیمی");
});

it("asks for a missing number instead of making one up, and keeps the answer as a fact", async () => {
  await show();
  api.rewriteLine.mockResolvedValueOnce({ ok: true, data: { needs_user_clarification: true, clarification_question: "چند گزارش در ماه؟" } });
  await press(t("rewrite"));
  api.answerQuestion.mockResolvedValue({ ok: true });
  api.rewriteLine.mockResolvedValueOnce({ ok: true, data: { suggestion_id: "s1", rewritten_text: "ماهی ۱۲ گزارش ساختم" } });
  type(screen.getByLabelText(/چند گزارش در ماه/), "۱۲ گزارش");
  await press(t("answer"));
  expect(api.answerQuestion).toHaveBeenCalledWith("۱۲ گزارش");
  expect(screen.getByDisplayValue("ماهی ۱۲ گزارش ساختم")).toBeInTheDocument();
});

it("keeps an unconfirmed answer editable without requesting another rewrite", async () => {
  await show();
  api.rewriteLine.mockResolvedValueOnce({ ok: true, data: { needs_user_clarification: true, clarification_question: "چند گزارش در ماه؟" } });
  await press(t("rewrite"));
  const answer = screen.getByLabelText(/چند گزارش در ماه/);
  type(answer, "۱۲ گزارش");
  api.answerQuestion.mockRejectedValueOnce(new Error("interrupted"));
  await press(t("answer"));
  expect(answer).toBeEnabled();
  expect(answer).toHaveValue("۱۲ گزارش");
  expect(screen.getByRole("alert")).toHaveTextContent(/ذخیره شدن جواب تأیید نشد/);
  expect(api.answerQuestion).toHaveBeenCalledOnce();
  expect(api.rewriteLine).toHaveBeenCalledOnce();
  expect(api.saveResume).not.toHaveBeenCalled();
});

it("does not save the same answer twice when the model fails after the fact was saved", async () => {
  await show();
  api.rewriteLine.mockResolvedValueOnce({ ok: true, data: { needs_user_clarification: true, clarification_question: "چند گزارش در ماه؟" } });
  await press(t("rewrite"));
  type(screen.getByLabelText(/چند گزارش در ماه/), "۱۲ گزارش");
  api.answerQuestion.mockResolvedValue({ ok: true });
  api.rewriteLine.mockResolvedValueOnce({ ok: false, error: { status: 503, title: "دستیار پاسخ نداد" } });
  await press(t("answer"));
  expect(api.answerQuestion).toHaveBeenCalledTimes(1);
  expect(screen.getByLabelText(/چند گزارش در ماه/)).toBeDisabled();
  expect(screen.getByText(t("answerSaved"))).toBeVisible();
  expect(screen.getByRole("alert")).toHaveTextContent("دستیار پاسخ نداد");
  expect(said).not.toHaveBeenCalled();
  expect(screen.getByLabelText(t("line", { n: 1 }))).toHaveValue(LINE);
  api.rewriteLine.mockResolvedValueOnce({ ok: true, data: { suggestion_id: "s1", rewritten_text: "ماهی ۱۲ گزارش ساختم" } });
  await press(t("retryWording"));
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  expect(api.answerQuestion).toHaveBeenCalledTimes(1);
  expect(screen.getByDisplayValue("ماهی ۱۲ گزارش ساختم")).toBeInTheDocument();
});

it("says so when the assistant has no better wording or does not answer", async () => {
  await show();
  api.rewriteLine.mockResolvedValueOnce({ ok: true, data: { rewritten_text: LINE } });
  await press(t("rewrite"));
  expect(said).toHaveBeenLastCalledWith({ title: t("noBetter") });
  api.rewriteLine.mockResolvedValueOnce({ ok: false, error: { status: 503, title: "دستیار پاسخ نداد" } });
  await press(t("rewrite"));
  expect(screen.getByRole("alert")).toHaveTextContent("دستیار پاسخ نداد");
  expect(screen.getByRole("button", { name: t("retryWording") })).toBeEnabled();
  expect(screen.getByLabelText(t("line", { n: 1 }))).toHaveValue(LINE);
});

it("allows one explicit retry and returns focus to the same request after rejecting the wording", async () => {
  await show();
  api.rewriteLine.mockRejectedValueOnce(new Error("interrupted"));
  const start = screen.getAllByRole("button", { name: t("rewrite") })[0]!;
  start.focus();
  await press(t("rewrite"));
  expect(screen.getByRole("alert")).toHaveTextContent(t("noSuggestion"));
  await pass();
  expect(api.rewriteLine).toHaveBeenCalledTimes(1);
  api.rewriteLine.mockResolvedValueOnce({ ok: true, data: { suggestion_id: "s1", rewritten_text: "گزارش هفتگی" } });
  await press(t("retryWording"));
  const pending = screen.getByDisplayValue("گزارش هفتگی");
  expect(pending).toHaveFocus();
  expect(pending).toHaveAccessibleDescription(t("reviewReady"));
  expect(screen.queryByRole("alert")).toBeNull();
  await press(t("reject"));
  expect(screen.getAllByRole("button", { name: t("rewrite") })[0]).toHaveFocus();
  expect(api.rewriteLine).toHaveBeenCalledTimes(2);
  expect(api.answerQuestion).not.toHaveBeenCalled();
  expect(api.saveResume).not.toHaveBeenCalled();
});

it("does not steal focus from a different input while waiting for a rewrite", async () => {
  await show();
  let answer: (response: unknown) => void = () => {};
  api.rewriteLine.mockImplementationOnce(() => new Promise((resolve) => (answer = resolve)));
  await press(t("rewrite"));
  expect(screen.getByText(t("writing"))).toBeVisible();
  name().focus();
  await act(async () => answer({ ok: true, data: { suggestion_id: "s1", rewritten_text: "گزارش هفتگی" } }));
  expect(screen.getByDisplayValue("گزارش هفتگی")).toBeVisible();
  expect(name()).toHaveFocus();
  expect(screen.queryByText(t("writing"))).toBeNull();
});

it("retries the same missing translation after an interruption or an empty suggestion", async () => {
  await show();
  await act(async () => void fireEvent.click(screen.getByRole("radio", { name: t("en") })));
  api.translateText.mockRejectedValueOnce(new Error("interrupted"))
    .mockResolvedValueOnce({ ok: true, data: { translated_text: "   " } })
    .mockResolvedValueOnce({ ok: true, data: { translated_text: "Sara Rezaei" } });
  for (const attempt of [1, 2]) {
    await press(t("translateRest"));
    expect(api.translateText).toHaveBeenCalledTimes(attempt);
    expect(said).toHaveBeenLastCalledWith(expect.objectContaining({ title: t("noSuggestion"), tone: "danger" }));
    expect(screen.queryByRole("group", { name: t("translation") })).toBeNull();
  }
  await press(t("translateRest"));
  expect(api.translateText.mock.calls[2]).toEqual(api.translateText.mock.calls[0]);
  const proposal = screen.getByRole("group", { name: t("translation") });
  expect(within(proposal).getByRole("textbox")).toHaveValue("Sara Rezaei");
  expect(api.saveResume).not.toHaveBeenCalled();
});

it("keeps an interrupted translation inline and returns to the correct language action", async () => {
  await show();
  await act(async () => void fireEvent.click(screen.getByRole("radio", { name: t("en") })));
  const basics = section("basics");
  api.translateText.mockResolvedValueOnce({ ok: true, data: { translated_text: "    " } });
  await press(t("toEn"), basics);
  await pass();
  expect(within(basics).getByRole("alert")).toHaveTextContent(t("noSuggestion"));
  expect(api.translateText).toHaveBeenCalledTimes(1);
  api.translateText.mockResolvedValueOnce({ ok: true, data: { translated_text: "Sara Rezaei" } });
  await press(t("retryTranslation"), basics);
  const review = within(basics).getByRole("group", { name: t("translation") });
  expect(within(review).getByRole("textbox")).toHaveFocus();
  expect(within(review).getByText("سارا رضایی")).toBeVisible();
  await press(t("reject"), review);
  expect(within(basics).getAllByRole("button", { name: t("toEn") })[0]).toHaveFocus();
  expect(api.translateText).toHaveBeenCalledTimes(2);
  expect(api.saveResume).not.toHaveBeenCalled();
});

it.each(["en", "fa"] as const)("keeps a language, its level and its move controls together in %s", async (lang) => {
  const language = { en: "English", fa: "انگلیسی" };
  const position = { en: "AccessibilityDesignerForInternationalProductTeams", fa: "طراح‌دسترس‌پذیری‌محصولات‌بین‌المللی" };
  const example: Content = {
    languages: [{ language, level: "intermediate" }, { language: { en: "Spanish", fa: "اسپانیایی" }, level: "beginner" }],
    experience: [{ position, hidden: true }],
  };
  const labels = translator("editor", lang) as unknown as typeof t;
  renderUI(<Editor id={ID} revision={4} content={example} />, lang);
  await pass(0);
  const heading = within(section("experience")).getByRole("heading", { name: position[lang] });
  expect(heading).not.toHaveClass("truncate");
  expect(heading.parentElement).toHaveClass("flex-wrap");
  expect(within(section("experience")).getByRole("button", { name: labels("putBack", { name: position[lang] }) })).toBeEnabled();
  const row = () => within(section("languages")).getByDisplayValue(language[lang]).closest("li")!;
  expect(row()).toHaveClass("grid-cols-1");
  type(within(row()).getByRole("combobox"), "advanced");
  await press(labels("down", { name: language[lang] }), row());
  expect(row()).toBe(within(section("languages")).getAllByRole("listitem")[1]);
  expect(within(row()).getByRole("combobox", { name: labels("levelOf", { name: language[lang] }) })).toHaveValue("advanced");
  await pass();
  expect(steps()).toContain("advanced");
});

it("adds, moves, hides and removes rows, and saves them", async () => {
  await show();
  const jobs = section("experience");
  const titles = () => within(jobs).getAllByRole("heading", { level: 3 }).map((one) => one.textContent);
  await press(t("down", { name: "تحلیلگر" }), jobs);
  expect(titles()).toEqual(["کارآموز", "تحلیلگر"]);
  await press(t("takeOff", { name: "کارآموز" }), jobs);
  expect(within(jobs).getByText(t("offPage"))).toBeInTheDocument();
  await press(t("add.experience"), jobs);
  expect(titles()).toHaveLength(3);
  await press(t("remove", { name: "تحلیلگر" }), jobs);
  await pass();
  expect(steps()).toContain('"hidden":true');
  expect(titles()).toEqual(["کارآموز", t("row", { n: 2 })]);
  expect(status()).toBe(t("saved"));
});

it("adds a section of the person's own and one that is not usual", async () => {
  await show();
  await press(t("sections.awards"), section("more"));
  await press(t("ownSection"), section("more"));
  type(screen.getByLabelText(new RegExp(t("ownTitle"))), "سخنرانی‌ها");
  await pass();
  expect(section("awards")).toBeInTheDocument();
  expect(JSON.stringify(api.saveResume.mock.calls)).toContain("سخنرانی‌ها");
});

it("puts a translation in only when it is accepted, beside the text that is there", async () => {
  await show();
  await act(async () => void fireEvent.click(screen.getByRole("radio", { name: t("en") })));
  api.translateText.mockResolvedValue({ ok: true, data: { translated_text: "Sara Rezaei" } });
  await press(t("toEn"), section("basics"));
  expect(api.translateText).toHaveBeenCalledWith("سارا رضایی", "en");
  expect(api.saveResume).not.toHaveBeenCalled();
  await press(t("accept"), section("basics"));
  await pass();
  expect(steps()).toContain("Sara Rezaei");
  await act(async () => void fireEvent.click(screen.getByRole("radio", { name: t("fa") })));
  expect(name()).toHaveValue("سارا رضایی");
});

it("says when the pages cannot be drawn, and draws them again on request", async () => {
  await show();
  await act(async () => void fireEvent.click(screen.getByRole("radio", { name: t("fa") })));
  expect(screen.getByText(t("noPages"))).toBeInTheDocument();
  const before = vi.mocked(fetch).mock.calls.length;
  await press(t("again"));
  expect(vi.mocked(fetch).mock.calls.length).toBe(before + 1);
});

it("saves a changed headline, location and the retained portfolio link in one pause", async () => {
  await show();
  const basics = within(section("basics"));
  const field = (key: string) => basics.getByLabelText(t("fields." + key));
  type(field("headline"), "تحلیلگر ارشد");
  type(field("email"), "research@example.test");
  type(field("phone"), "+1 202 555 0100");
  type(field("city"), "شیراز");
  type(field("summary"), "برای تیم فروش گزارش طراحی می‌کنم.");
  type(field("link"), "https://old.example.test");
  await press(t("addLink"), section("basics"));
  const label = (n: number) => t("linkN", { n });
  type(basics.getByLabelText(label(2)), "https://portfolio.example.test");
  await press(t("remove", { name: label(1) }), section("basics"));
  expect(field("link")).toHaveValue("https://portfolio.example.test");
  expect(basics.queryByLabelText(label(2))).toBeNull();
  expect(api.saveResume).not.toHaveBeenCalled();
  await pass();
  expect(api.saveResume).toHaveBeenCalledOnce();
  for (const value of ["تحلیلگر ارشد", "research@example.test", "+1 202 555 0100", "شیراز", "تیم فروش", "portfolio.example.test"]) {
    expect(steps()).toContain(value);
  }
  expect(steps()).not.toContain("old.example.test");
  type(field("link"), "");
  await pass();
  expect(field("link")).toHaveValue("");
  expect(basics.queryByRole("button", { name: t("addLink") })).toBeNull();
  expect(steps()).not.toContain("portfolio.example.test");
});

it("keeps a hidden result attached to its text when moving it and removing a different line", async () => {
  await show();
  const jobs = section("experience");
  const row = document.getElementById("experience-0")!;
  const label = (n: number) => t("line", { n });
  const action = (key: string, n: number) => press(t(key, { name: label(n) }), row);
  const text = "زمان آماده‌سازی را به ۵ دقیقه رساندم.";
  await press(t("addLine"), row);
  type(within(row).getByLabelText(label(2)), text);
  await action("takeOff", 2);
  await action("up", 2);
  expect(within(row).getByLabelText(label(1))).toHaveValue(text);
  await action("putBack", 1);
  await action("down", 1);
  await action("remove", 1);
  expect(within(row).getByLabelText(label(1))).toHaveValue(text);
  expect(within(jobs).queryByDisplayValue(LINE)).toBeNull();
  await pass();
  expect(steps()).toContain(text);
  expect(steps()).not.toContain('"hidden":true');
  expect(api.rewriteLine).not.toHaveBeenCalled();
});

it("saves the project details and one updated skill without changing another language", async () => {
  renderUI(<Editor id={ID} revision={4} content={{ skills: [{ name: { fa: "تحلیل", en: "Analysis" } }] }} />);
  await pass(0);
  const projects = section("projects");
  await press(t("add.projects"), projects);
  const edit = (field: string, value: string) => type(within(projects).getByLabelText(t("fields." + field)), value);
  edit("name", "نقشه کتابخانه‌ها");
  edit("description", "بررسی ساعت‌های شلوغ");
  edit("url", "https://library.example.test");
  edit("start_date", "2024-02");
  type(within(section("skills")).getByDisplayValue("تحلیل"), "تحلیل داده");
  await pass();
  expect(steps()).toContain("کتابخانه");
  expect(steps()).toContain("ساعت‌های شلوغ");
  expect(steps()).toContain("library.example.test");
  expect(steps()).toContain("2024-02");
  expect(steps()).toContain("تحلیل داده");
  await act(async () => void fireEvent.click(screen.getByRole("radio", { name: t("en") })));
  expect(within(section("skills")).getByDisplayValue("Analysis")).toBeInTheDocument();
});
