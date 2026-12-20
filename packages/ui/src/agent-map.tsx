"use client";

import { type KeyboardEvent, useEffect, useId, useRef, useState } from "react";
import { ProductMark } from "./product-mark";
import { PRODUCTS } from "./brand/products";

const fields = {
  returned:["Items on this page","مورد در این صفحه"],
  total:["Applications","درخواست‌ها"],
  new:["New","تازه"],
  needs_review:["Needs review","نیاز به بررسی"],
  headcount:["Positions","ظرفیت"],
  hired_count:["Filled","تکمیل‌شده"],
  candidates_count:["Applicants","متقاضیان"],
  completed_count:["Completed","تکمیل‌شده"],
  pending_approvals:["Pending approval","در انتظار تأیید"],
  shortlists_ready:["Shortlists ready","فهرست‌های آماده"],
  received:["Applications in period","درخواست در این بازه"],
  open_roles:["Open roles","موقعیت باز"],
  help_requested:["Help requested","درخواست کمک"],
  due_reviews:["Reviews due","موعد بررسی"],
  expired_links:["Expired invitations","دعوت منقضی"],
  unassigned:["Without an owner","بدون مسئول"],
  interview:["Interview","مصاحبه"],
  offer:["Offer","پیشنهاد"],
  hired:["Hired","استخدام"],
  pending:["Pending","در انتظار"],
  confirmed:["Confirmed","تأییدشده"],
  cancelled:["Cancelled","لغوشده"],
  completed:["Completed","انجام‌شده"],
  with_open_time:["With availability","دارای وقت آزاد"],
  upcoming:["Upcoming","پیش رو"],
  open_tasks:["Open tasks","کارهای باز"],
  tasks_this_week:["Tasks this week","کارهای این هفته"],
  open_est_minutes:["Planned minutes","دقیقهٔ برآوردشده"],
  with_next_action:["With a next step","دارای گام بعدی"],
  reviewed:["Reviewed cases","پروندهٔ بررسی‌شده"],
  never_analysed:["Awaiting first analysis","بدون تحلیل اولیه"],
  members:["Memberships","عضویت‌ها"],
  with_personal_link:["With a personal link","دارای پیوند شخصی"],
  with_tool_endpoint:["Tool address configured","نشانی ابزار تنظیم شده"],
  closed:["Closed","بسته"],
  open:["Open","باز"],
  awaiting_user:["Waiting for you","منتظر شما"],
  failed:["Failed","ناموفق"],
  submitted:["Submitted","ارسال‌شده"],
} as const;

type Locale = "fa" | "en";
type Counter = keyof typeof fields;
type Counts = Partial<Record<Counter, number>>;
interface Step {
  n: number;
  tool: string;
  status: string;
  metrics?: Counts;
}

// The receipt carries measured page counts only. Never render arbitrary tool output.
export function readMetrics(input: unknown): Counts {
  const result: Counts = {};
  if (!input || typeof input !== "object" || Array.isArray(input)) return result;
  for (const key of Object.keys(fields) as Counter[]) {
    if (!Object.prototype.hasOwnProperty.call(input, key)) continue;
    const value = (input as Record<string, unknown>)[key];
    if (typeof value === "number" && Number.isSafeInteger(value) && value >= 0 && value <= 1e15) {
      result[key] = value;
    }
  }
  return result;
}

function identity(tool: string, locale: Locale) {
  const id = tool.split(".")[0];
  const product = PRODUCTS.find((item) => item.id === id);
  return {
    name: product?.name[locale] ?? (locale === "fa" ? "رسانا" : "Resana"),
    mark: <ProductMark product={product?.id ?? "resana"} size={23} />,
  };
}

const states = {
  ready: ["Finished", "انجام شد"],
  approval: ["Needs approval", "نیاز به تأیید"],
  refused: ["Declined", "رد شد"],
  failed: ["Could not finish", "انجام نشد"],
  running: ["In progress", "در حال اجرا"],
  unknown: ["Unconfirmed", "تأیید نشده"],
} as const;

function phase(status: string) {
  if (["ok", "success", "succeeded", "completed", "done"].includes(status)) return "ready";
  if (["pending_approval", "waiting_approval", "awaiting_approval"].includes(status)) return "approval";
  if (["failed", "error"].includes(status)) return "failed";
  if (["rejected", "denied", "cancelled"].includes(status)) return "refused";
  if (["running", "queued", "started", "pending"].includes(status)) return "running";
  return "unknown";
}

const actions = {
  list: ["List", "فهرست"],
  get: ["Details", "جزئیات"],
  search: ["Search", "جست‌وجو"],
  create: ["Create", "ایجاد"],
  invite: ["Invite", "دعوت"],
  send: ["Send", "ارسال"],
  update: ["Update", "ویرایش"],
  read: ["Read", "خواندن"],
} as const;

function actionName(tool: string, lang: 0 | 1) {
  const verb = tool.split(".").pop()?.split("_")[0] ?? "";
  return Object.prototype.hasOwnProperty.call(actions, verb) ? actions[verb as keyof typeof actions][lang] : "";
}

function stepKey(step: Step) {
  return String(step.n) + ":" + step.tool;
}

/** Read-only activity inspector. All effects, approvals and retries stay in Copilot. */
export function AgentMap({ steps, locale }: { steps: readonly Step[]; locale: Locale }) {
  const [picked, pick] = useState<string | null>(null);
  const [issues, showIssues] = useState(false);
  const panel = useId();
  const rail = useRef<HTMLDivElement>(null);
  const rtl = locale === "fa";
  const lang = rtl ? 1 : 0;
  const numbers = new Intl.NumberFormat(rtl ? "fa-IR" : "en");
  const checked = steps.filter((s) => s && Number.isSafeInteger(s.n) && typeof s.tool === "string" && s.tool);
  const attention = checked.filter((s) => !["ready", "running"].includes(phase(s.status)));
  const filtering = issues && attention.length > 0;
  const visible = filtering ? attention : checked;
  const selected = visible.find((s) => stepKey(s) === picked) ?? attention[attention.length - 1] ?? visible[visible.length - 1];
  const current = selected && stepKey(selected);
  useEffect(() => {
    if (issues && !attention.length) showIssues(false);
  }, [issues, attention.length]);
  useEffect(() => {
    const row = rail.current;
    const item = row?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (!row || !item || row.scrollWidth <= row.clientWidth) return;
    // Limit automatic scrolling during polling to the rail. Keep the reader's page still.
    const box = row.getBoundingClientRect();
    const target = item.getBoundingClientRect();
    if (target.left < box.left || target.right > box.right) {
      row.scrollLeft += (target.left + target.right - box.left - box.right) / 2;
    }
  }, [current, filtering]);
  if (!selected) return null;
  const state = phase(selected.status);
  const stats = state === "ready" ? readMetrics(selected.metrics) : {};
  const keys = Object.keys(stats) as Counter[];
  const description = identity(selected.tool, locale);
  const action = actionName(selected.tool, lang);
  const title = rtl ? "فعالیت دستیار" : "Agent activity";
  const stepText = (n: number) => (rtl ? "گام " : "Step ") + numbers.format(n);
  function navigate(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const delta = rtl ? -1 : 1;
    const offset = event.key === "ArrowRight" ? delta : event.key === "ArrowLeft" ? -delta : 0;
    const next = event.key === "Home" ? 0 : event.key === "End" ? visible.length - 1 :
      offset ? (index + offset + visible.length) % visible.length : -1;
    const item = visible[next];
    if (!item) return;
    event.preventDefault();
    pick(stepKey(item));
    rail.current?.querySelectorAll<HTMLButtonElement>("[data-map-step]")[next]?.focus({ preventScroll: true });
  }
  return (
    <section className="rai-map" aria-label={title} dir={rtl ? "rtl" : "ltr"}>
      <div className="rai-map-top">
        <strong>{title}</strong>
        {attention.length > 0 ? (
          <button type="button" aria-pressed={filtering} onClick={() => { showIssues(!filtering); pick(null); }}>
            {rtl ? "نیاز به پیگیری" : "Needs attention"}
            <span aria-hidden>{numbers.format(attention.length)}</span>
          </button>
        ) : <span>{numbers.format(checked.length)} {rtl ? "گام" : checked.length === 1 ? "step" : "steps"}</span>}
      </div>
      <div className="rai-map-track" ref={rail} role="group" aria-label={rtl ? "انتخاب گام" : "Choose a step"}>
        {visible.map((step, index) => {
          const status = phase(step.status);
          const product = identity(step.tool, locale);
          const active = stepKey(step) === current;
          const label = [stepText(step.n), product.name, actionName(step.tool, lang), states[status][lang]].filter(Boolean).join(" · ");
          return (
            <button key={stepKey(step)} type="button" data-map-step={step.n} data-phase={status}
              title={label} aria-label={label} aria-controls={panel} aria-pressed={active}
              tabIndex={active ? 0 : -1} onKeyDown={(event) => navigate(event, index)}
              onClick={() => pick(stepKey(step))}>
              <span aria-hidden>{product.mark}</span>
              <small>{numbers.format(step.n)}</small>
            </button>
          );
        })}
      </div>
      <div className="rai-map-inspect" id={panel} aria-live="polite" aria-atomic="true">
        <div><strong>{description.name}{action ? " · " + action : ""}</strong><span>{states[state][lang]}</span></div>
        {keys.length > 0 && (
          <dl>
            {keys.map((key) => (
              <div key={key}><dt>{fields[key][lang]}</dt><dd>{numbers.format(stats[key]!)}</dd></div>
            ))}
          </dl>
        )}
      </div>
    </section>
  );
}
