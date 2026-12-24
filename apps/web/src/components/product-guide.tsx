import { ArrowLeft, FileInput, Globe, Plus, ScanSearch } from "lucide-react";
import { Link } from "@/i18n/navigation";

export function ProductGuide({ fa }: { fa: boolean }) {
  const steps = [
    {
      Icon: FileInput,
      title: fa ? "رزومه را بسازید" : "Make the résumé",
      description: fa
        ? "با فایل PDF یا Word، فایل لینکدین یا توضیح خودتان شروع کنید. تا خودتان تأیید نکنید، چیزی وارد رزومه نمی‌شود."
        : "Start from a PDF or Word file, a LinkedIn export or your own description. What is read stays out of the résumé until you confirm it.",
    },
    {
      Icon: ScanSearch,
      title: fa ? "با آگهی مقایسه کنید" : "Compare it with a job",
      description: fa
        ? "متن آگهی را بچسبانید تا ببینید چه چیزهایی در رزومه هست و چه چیزهایی کم است. نسخهٔ جدید کنار رزومهٔ اصلی می‌ماند."
        : "Paste the job's text to see what is covered and what is missing. The new copy stays beside your main résumé.",
    },
    {
      Icon: Globe,
      title: fa ? "بفرستید یا منتشر کنید" : "Send or publish it",
      description: fa
        ? "PDF، ‏Word یا متن ساده دانلود کنید، لینکی با مهلت مشخص بسازید یا صفحهٔ خودتان را منتشر کنید. لینک و صفحه را هر وقت بخواهید می‌بندید."
        : "Get a PDF, Word or plain text file, make a link with an end date or publish your own page. You can close links and the page at any time.",
    },
  ];
  return (
    <section className="product-guide" aria-labelledby="guide-title">
      <div>
        <h2 id="guide-title">{fa ? "از سابقه تا درخواست شغل" : "From experience to application"}</h2>
        <p>
          {fa
            ? "با حساب رسانا وارد شوید. پنج تطبیق با آگهی در هر ماه رایگان است."
            : "Sign in with Resana. Five job matches a month are free."}
        </p>
        <Link href="/resumes/new">
          {fa ? "ساختن رزومه" : "Write a résumé"}
          <ArrowLeft aria-hidden className="size-5 ltr:rotate-180" />
        </Link>
      </div>
      <div>
        {steps.map(({ Icon, title, description }, index) => (
          <details key={title} open={index === 0}>
            <summary>
              <Icon aria-hidden />
              {title}
              <Plus aria-hidden />
            </summary>
            <p>{description}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
