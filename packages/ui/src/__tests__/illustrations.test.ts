import { describe, expect, it } from "vitest";
import { deviceScene, devices, type Device, productGuide } from "../iso/devices";
import { renderScene } from "../iso/engine";
import { topicDevice } from "../topics";

const subjects = [
  ["booking", "Booking links", "رزرو جلسه"],
  ["calendar", "Calendar", "تقویم تیم"],
  ["availability", "Availability", "زمان‌های آزاد"],
  ["microphone", "Interview practice", "تمرین مصاحبه"],
  ["camera", "Video call", "تماس تصویری"],
  ["waveform", "Recording", "ضبط صدا"],
  ["compare", "Compare revisions", "مقایسه نسخه‌ها"],
  ["contract", "Contract", "قرارداد"],
  ["calculator", "Salary calculator", "ماشین حساب حقوق"],
  ["receipt", "Payroll", "فیش حقوقی"],
  ["identity", "Profile", "پروفایل"],
  ["campus", "Company offices", "شرکت"],
  ["workflow", "Workflow", "گردش کار"],
  ["controls", "Settings", "تنظیمات"],
  ["archive", "History", "تاریخچه"],
  ["certificate", "Credentials", "گواهی"],
  ["approval", "Approval", "تأیید"],
  ["scanner", "Scan a document", "اسکن سند"],
  ["reward", "Reward", "پاداش"],
  ["journal", "Handbook", "راهنما"],
  ["terminal", "API reference", "مرجع API"],
  ["radar", "Sources", "منابع جذب"],
  ["goal", "Goal", "هدف"],
  ["learning", "Lessons", "درس"],
  ["cardfile", "Application files", "پرونده متقاضی"],
  ["inbox", "Inbox", "صندوق پیام"],
  ["balance", "Legal advice", "مشاوره حقوقی"],
  ["relay", "Webhooks", "وب‌هوک‌ها"],
  ["report", "Reports", "گزارش‌ها"],
  ["interview", "Live interview", "مصاحبه زنده"],
] as const;

describe("contextual illustrations", () => {
  it.each(subjects)("selects the %s object from the English and Persian headings", (id, en, fa) => {
    expect(topicDevice(en)).toBe(id);
    expect(topicDevice(fa)).toBe(id);
    const part = deviceScene([id]).parts.find((item) => item.id === id);
    expect(part?.solids.some((item) => item.key)).toBe(true);
    expect(part?.solids.every((item) => item.size.every((n) => Number.isFinite(n) && n > 0))).toBe(true);
  });

  it("draws distinct finite geometry for every registered subject", () => {
    const fingerprints = new Set<string>();
    for (const name of Object.keys(devices) as Device[]) {
      const scene = deviceScene([{ id: "stable", device: name }]);
      const html = renderScene(scene);
      expect(html).not.toMatch(/NaN|Infinity|undefined/);
      expect(html).toContain('data-part="stable"');
      expect(fingerprints.has(html), name).toBe(false);
      fingerprints.add(html);
    }
    expect(fingerprints.size).toBeGreaterThanOrEqual(48);
  });

  it("provides a different resource map for all products without changing the three destinations", () => {
    const routes =
      "kadr niroo fori ahanroba pazira moaref tik tavan shafaf vaght sohbat tajrobe jooya separ masir jaryan vitrin".split(
        " ",
      );
    const scenes = routes.map((product) => {
      const scene = productGuide(product);
      expect(scene.parts.filter((p) => p.pin).map((p) => p.id)).toEqual(["handbook", "workflows", "api"]);
      return renderScene(scene);
    });
    expect(new Set(scenes).size).toBe(routes.length);
    expect(() => productGuide("constructor")).not.toThrow();
  });
});
