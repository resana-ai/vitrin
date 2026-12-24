import { FileText, Globe, ListChecks, ScanSearch } from "lucide-react";

export function features(fa: boolean) {
  return [
    {
      href: "/resumes",
      Icon: FileText,
      device: "cardfile" as const,
      label: fa ? "ساختن رزومه" : "Write a résumé",
      instructions: fa
        ? "از یک رزومهٔ خالی، توضیح خودتان یا فایل قبلی شروع کنید. متن فارسی و انگلیسی کنار هم می‌ماند و هر تغییر خودکار ذخیره می‌شود. نسخه‌های قبلی را هر وقت بخواهید برمی‌گردانید."
        : "Start empty, from your own description or from an old file. The Persian and English texts stay together and every change is saved. You can go back to an earlier version at any time.",
    },
    {
      href: "/facts",
      Icon: ListChecks,
      device: "journal" as const,
      label: fa ? "سوابق من" : "My facts",
      instructions: fa
        ? "شغل، تحصیل، مهارت و نتیجهٔ کارتان را اینجا تأیید می‌کنید. دستیار نوشتن فقط از همین سوابق و متن خود رزومه استفاده می‌کند."
        : "Confirm your jobs, studies, skills and results here. The writing assistant uses only these facts and the text of the résumé itself.",
    },
    {
      href: "/tailor",
      Icon: ScanSearch,
      device: "goal" as const,
      label: fa ? "تطبیق با آگهی" : "Match a job",
      instructions: fa
        ? "متن آگهی را بچسبانید. ویترین نشان می‌دهد آگهی چه خواسته، کدامش در رزومه هست و کدامش نیست، و یک نسخهٔ جدید برای همان شغل می‌سازد. جمله‌های پیشنهادی را یکی‌یکی قبول یا رد می‌کنید."
        : "Paste the job's text. Vitrin shows which requirements the résumé covers and makes a copy for that job. You accept or reject each suggested sentence.",
    },
    {
      href: "/page",
      Icon: Globe,
      device: "identity" as const,
      label: fa ? "صفحهٔ من" : "My page",
      instructions: fa
        ? "آدرس دلخواه را بردارید، رزومه را انتخاب کنید و صفحه را منتشر کنید. ایمیل و تلفن شما نشان داده نمی‌شود و بازدیدکننده با فرم پیام می‌دهد."
        : "Choose an address and a résumé, then publish. Your email and phone are not shown; visitors write to you through a form.",
    },
  ] as const;
}
