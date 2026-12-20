/** Closed vocabulary shared with Core. Never display vendor diagnostics or free-form errors. */
export type StopReason =
  | "missing_proof"
  | "approval_required"
  | "delivery_unconfirmed"
  | "provider_rejected"
  | "rate_limited"
  | "unavailable"
  | "other";

export function readReason(reason: unknown): StopReason | null {
  if (typeof reason !== "string") return null;
  switch (reason.trim().toLowerCase().replaceAll("-", "_")) {
    case "proof_required":
    case "proof_missing":
    case "missing_proof":
      return "missing_proof";
    case "waiting_approval":
    case "pending_approval":
    case "approval_required":
      return "approval_required";
    case "delivery_unconfirmed":
      return "delivery_unconfirmed";
    case "refused":
    case "provider_rejected":
      return "provider_rejected";
    case "too_many_requests":
    case "rate_limit":
    case "rate_limited":
      return "rate_limited";
    case "provider_unavailable":
    case "timeout":
    case "busy":
    case "unavailable":
      return "unavailable";
    case "other":
      return "other";
    default:
      return null;
  }
}

export function failureReason(status: number, data: unknown): StopReason {
  if (status === 429) return "rate_limited";
  if (data && typeof data === "object") {
    const row = data as Record<string, unknown>;
    const code = readReason(row.stop_reason) ?? readReason(row.code) ?? readReason(row.reason);
    if (code) return code;
  }
  return status === 0 || status === 408 || status >= 500 ? "unavailable" : "other";
}

export const STOP_TEXT = {
  en: {
    missing_proof: "Evidence is missing. Add the requested source or document to the record, then review the request.",
    approval_required: "Approval is required. Check the proposed action and who it affects before approving or declining.",
    delivery_unconfirmed: "This action may already have happened. Check the destination record and its history before taking further action. Resana will not resend it.",
    provider_rejected: "The provider declined the request. Check the connected account and revise the request before sending it again.",
    rate_limited: "Too many requests. Wait for the service limit to reset, then check the status.",
    unavailable: "The service is unavailable. Check the status after the service reconnects.",
    other: "The result could not be confirmed. Check your access and review the record before trying again.",
    previous: "Showing the previous suggestion for this text.",
    changed: "Your text changed. Review the current version and refine it again.",
    refresh: "Check run status",
    review: "Edit request",
    unknown: "Check recent runs before submitting another request.",
    decision: "The decision is unconfirmed. Check the run before taking another action.",
    completed: "Completed steps",
  },
  fa: {
    missing_proof: "مدرک کافی نیست. منبع یا سند خواسته‌شده را به پرونده اضافه کنید و درخواست را بازبینی کنید.",
    approval_required: "تأیید لازم است. پیش از تأیید یا رد، اقدام پیشنهادی و افراد مرتبط را بررسی کنید.",
    delivery_unconfirmed: "ممکن است این اقدام انجام شده باشد. ابتدا پروندهٔ مقصد و سابقهٔ آن را بررسی کنید. رسانا آن را دوباره ارسال نمی‌کند.",
    provider_rejected: "سرویس‌دهنده درخواست را نپذیرفت. حساب متصل را بررسی و درخواست را پیش از ارسال دوباره اصلاح کنید.",
    rate_limited: "تعداد درخواست‌ها بیش از حد مجاز است. پس از رفع محدودیت، وضعیت را بررسی کنید.",
    unavailable: "سرویس در دسترس نیست. پس از برقراری ارتباط، وضعیت را بررسی کنید.",
    other: "نتیجه مشخص نیست. پیش از تلاش دوباره، دسترسی خود و وضعیت پرونده را بررسی کنید.",
    previous: "پیشنهاد قبلی برای همین متن نمایش داده می‌شود.",
    changed: "متن شما تغییر کرده است. نسخهٔ فعلی را بررسی و دوباره ویرایش کنید.",
    refresh: "بررسی وضعیت اجرا",
    review: "ویرایش درخواست",
    unknown: "پیش از ارسال دوباره، اجراهای اخیر را بررسی کنید.",
    decision: "ثبت تصمیم تأیید نشده است. پیش از اقدام دوباره، وضعیت اجرا را بررسی کنید.",
    completed: "گام‌های انجام‌شده",
  },
} as const;
