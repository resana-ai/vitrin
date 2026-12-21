import type { Meta, StoryObj } from "@storybook/react-vite";
import { BadgeCheck, Gift, Home, Link2, Plus, Settings, Users } from "lucide-react";
import { useState } from "react";
import { Alert } from "../src/alert";
import { AppShell } from "../src/app-shell";
import { Avatar } from "../src/avatar";
import { Badge } from "../src/badge";
import { Button } from "../src/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../src/card";
import { BarList, Funnel } from "../src/chart";
import { CheckboxField } from "../src/checkbox";
import { DatePicker } from "../src/date-picker";
import { EmptyState } from "../src/empty-state";
import { Field } from "../src/field";
import { formatNumber, formatPercent, localizeDigits } from "../src/lib/format";
import { Input } from "../src/input";
import { Kanban } from "../src/kanban";
import { OtpInput } from "../src/otp-input";
import { PageHeader } from "../src/page-header";
import { ProductIcon } from "../src/product-icon";
import { ProductSwitcher } from "../src/product-switcher";
import { Progress } from "../src/progress";
import { Segmented } from "../src/segmented";
import { Select } from "../src/select";
import { Stat } from "../src/stat";
import { Steps } from "../src/steps";
import { SwitchField } from "../src/switch";
import { Table, TBody, TD, TH, THead, TR } from "../src/table";
import { ThemeToggle } from "../src/theme";
import { Timeline } from "../src/timeline";
import { toast } from "../src/toast";

const meta: Meta = { title: "Resana/Gallery" };
export default meta;

/** A realistic HR console screen composed only of design-system parts. */
export const Console: StoryObj = { render: () => <ConsoleScreen /> };

function ConsoleScreen() {
  const [view, setView] = useState("board");
  return (
    <AppShell
      navLabel="منوی اصلی"
      pathname="/referrals"
      brand={
        <>
          <ProductIcon product="moaref" size={36} />
          <div className="leading-tight">
            <p className="text-base font-extrabold">معرف</p>
            <p className="text-xs text-muted">فروشگاه نمونه</p>
          </div>
        </>
      }
      nav={[
        {
          items: [
            { href: "/", label: "خانه", icon: <Home /> },
            { href: "/referrals", label: "معرفی‌ها", icon: <Users />, badge: <Badge tone="product">۱۲</Badge> },
            { href: "/rewards", label: "پاداش‌ها", icon: <Gift /> },
            { href: "/links", label: "لینک‌ها", icon: <Link2 /> },
          ],
        },
        { title: "سازمان", items: [{ href: "/settings", label: "تنظیمات", icon: <Settings /> }] },
      ]}
      topbarEnd={
        <>
          <ProductSwitcher current="moaref" />
          <ThemeToggle />
          <Avatar name="نگار احمدی" size="sm" />
        </>
      }
    >
      <PageHeader
        title="معرفی‌ها"
        description="معرفی‌هایی که کاندید تأیید کرده است. معرف در ارزیابی همان کاندید نیست."
        breadcrumbs={[{ label: "خانه", href: "/" }, { label: "معرفی‌ها" }]}
        actions={
          <>
            <Segmented
              label="نما"
              value={view}
              onValueChange={setView}
              options={[
                { value: "list", label: "فهرست" },
                { value: "board", label: "بورد" },
              ]}
            />
            <Button
              onClick={() =>
                toast({ title: "معرفی ثبت شد", tone: "success", description: "پیامک تأیید برای کاندید رفت." })
              }
            >
              <Plus /> معرفی جدید
            </Button>
          </>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="معرفی تأییدشده"
          value={localizeDigits(42, "fa")}
          delta={0.12}
          deltaText="+۱۲٪"
          trend={[3, 5, 4, 8, 7, 11]}
          icon={<Users />}
        />
        <Stat label="سهم معرفی در استخدام" value={formatPercent(0.31, "fa")} hint="۶ ماه اخیر" icon={<BadgeCheck />} />
        <Stat label="پاداش مصوب این ماه" value={formatNumber(30_000_000, "fa")} unit="تومان" icon={<Gift />} />
        <Stat label="معرفی راکد" value={localizeDigits(3, "fa")} delta={0.5} deltaText="+۲" goodWhen="down" />
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-[2fr_1fr]">
        <Kanban
          emptyText="خالی"
          onMove={() => {}}
          columns={[
            {
              id: "submitted",
              title: "ثبت‌شده",
              tone: "info",
              cards: [
                {
                  id: "1",
                  label: "سینا",
                  content: <ReferralCard name="سینا رحیمی" job="برنامه‌نویس اندروید" flag={false} />,
                },
              ],
            },
            {
              id: "review",
              title: "در حال بررسی",
              tone: "warning",
              cards: [
                { id: "2", label: "مینا", content: <ReferralCard name="مینا کاظمی" job="پشتیبانی مشتری" flag /> },
              ],
            },
            { id: "interview", title: "مصاحبه", tone: "ai", cards: [] },
            { id: "hired", title: "استخدام", tone: "success", cards: [] },
          ]}
        />
        <Card>
          <CardHeader>
            <CardTitle>قیف معرفی</CardTitle>
            <CardDescription>مهر ۱۴۰۵</CardDescription>
          </CardHeader>
          <CardContent>
            <Funnel
              caption="قیف معرفی"
              conversionLabel={(r) => formatPercent(r, "fa")}
              stages={[
                { label: "کلیک یکتا", value: 840, display: localizeDigits(840, "fa") },
                { label: "تأیید کاندید", value: 126, display: localizeDigits(126, "fa") },
                { label: "مصاحبه", value: 38, display: localizeDigits(38, "fa") },
                { label: "استخدام", value: 11, display: localizeDigits(11, "fa") },
              ]}
            />
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}

function ReferralCard({ name, job, flag }: { name: string; job: string; flag: boolean }) {
  return (
    <div className="flex flex-col gap-2 pe-8">
      <div className="flex items-center gap-2">
        <Avatar name={name} size="sm" />
        <div className="min-w-0">
          <p className="truncate text-sm font-bold">{name}</p>
          <p className="truncate text-xs text-muted">{job}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5">
        <Badge tone="neutral">همکار سابق</Badge>
        {flag ? (
          <Badge tone="warning" dot>
            تعارض منافع
          </Badge>
        ) : null}
      </div>
    </div>
  );
}

/** Forms, inputs and the mobile flows (apply, consent, signing). */
export const Forms: StoryObj = { render: () => <FormsScreen /> };

function FormsScreen() {
  const [date, setDate] = useState<string | null>("2026-10-22");
  const [otp, setOtp] = useState("");
  return (
    <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>اطلاعات نیروی جدید</CardTitle>
          <CardDescription>همه‌ی تاریخ‌ها جلالی‌اند و به UTC ذخیره می‌شوند.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <Steps
            current={1}
            steps={[
              { id: "a", label: "آفر" },
              { id: "b", label: "قرارداد" },
              { id: "c", label: "مدارک" },
              { id: "d", label: "روز اول" },
            ]}
          />
          <Field label="نام و نام خانوادگی" required>
            <Input placeholder="مثلاً سینا رحیمی" />
          </Field>
          <Field label="موبایل" hint="کد تأیید به همین شماره می‌آید." error="شماره‌ی موبایل معتبر نیست">
            <Input type="tel" defaultValue="0912" />
          </Field>
          <Field label="تاریخ شروع">
            <DatePicker value={date} onChange={setDate} />
          </Field>
          <Field label="نوع قرارداد">
            <Select
              placeholder="انتخاب کنید"
              options={[
                { value: "full", label: "دائم تمام‌وقت" },
                { value: "temp", label: "موقت" },
              ]}
            />
          </Field>
          <SwitchField label="نمایش نام من روی کارت" description="دوستت می‌بیند چه کسی او را معرفی کرده است." />
          <CheckboxField label="متن قوانین نسخه‌ی ۳ را خواندم و می‌پذیرم" />
          <Progress value={45} label="مدارک" valueText="۴ از ۹" />
        </CardContent>
      </Card>
      <div className="flex flex-col gap-6">
        <Card tone="flow">
          <CardHeader>
            <CardTitle>امضای قرارداد</CardTitle>
            <CardDescription>کد ۶ رقمی پیامک‌شده به ۰۹۱۲•••۴۵۶۷ را وارد کنید.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center gap-4">
            <OtpInput label="کد پیامکی" value={otp} onChange={setOtp} />
            <Button size="lg" block>
              امضا می‌کنم
            </Button>
          </CardContent>
        </Card>
        <Alert tone="warning" title="۲ مدرک ناقص است">
          کارت ملی و گواهی عدم سوءپیشینه تا ۵ آبان لازم است.
        </Alert>
        <Card>
          <CardContent>
            <Timeline
              items={[
                { id: "1", title: "آفر پذیرفته شد", time: "۲ روز پیش", tone: "success" },
                { id: "2", title: "قرارداد برای امضا رفت", time: "دیروز", tone: "product" },
                { id: "3", title: "یادآوری مدارک", description: "پیامک و ایمیل", time: "امروز", tone: "warning" },
              ]}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export const DataAndEmpty: StoryObj = {
  render: () => (
    <div className="mx-auto grid max-w-5xl gap-6">
      <Table>
        <THead>
          <TR>
            <TH>شعبه</TH>
            <TH>اپلای</TH>
            <TH>حضور</TH>
            <TH>وضعیت</TH>
          </TR>
        </THead>
        <TBody>
          {[
            ["ونک", 128, 0.82, "success"],
            ["تجریش", 96, 0.71, "warning"],
            ["نارمک", 41, 0.55, "danger"],
          ].map(([branch, applies, show, tone]) => (
            <TR key={branch as string}>
              <TD className="font-medium">{branch}</TD>
              <TD className="tabular">{localizeDigits(applies as number, "fa")}</TD>
              <TD className="tabular">{formatPercent(show as number, "fa")}</TD>
              <TD>
                <Badge tone={tone as "success"} dot>
                  {tone === "success" ? "روی برنامه" : tone === "warning" ? "نیاز به توجه" : "عقب"}
                </Badge>
              </TD>
            </TR>
          ))}
        </TBody>
      </Table>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardContent>
            <BarList
              caption="اپلای به تفکیک کانال"
              data={[
                { label: "QR ویترین", value: 210, display: localizeDigits(210, "fa") },
                { label: "دیوار", value: 160, display: localizeDigits(160, "fa") },
                { label: "بات بله", value: 95, display: localizeDigits(95, "fa") },
              ]}
            />
          </CardContent>
        </Card>
        <Card>
          <EmptyState
            product="pazira"
            title="هنوز نیروی جدیدی ندارید"
            description="اولین نیروی جدید را اضافه کنید تا آفر، قرارداد و چک‌لیست تیم‌ها خودکار ساخته شود."
            steps={["قالب قرارداد را انتخاب کنید", "نیروی جدید را اضافه کنید", "لینک پرتال را بفرستید"]}
            actions={<Button>افزودن نیروی جدید</Button>}
          />
        </Card>
      </div>
    </div>
  ),
};
