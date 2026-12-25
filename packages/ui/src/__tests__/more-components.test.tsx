import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { type ReactNode, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { Alert } from "../alert";
import { Avatar, AvatarStack } from "../avatar";
import { Button } from "../button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "../card";
import { ColumnChart, Donut, Sparkline } from "../chart";
import { CheckboxField } from "../checkbox";
import { CopyButton } from "../copy-button";
import { DatePicker } from "../date-picker";
import {
  ConfirmDialog,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../dialog";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../dropdown-menu";
import { FileDrop } from "../file-drop";
import { Textarea } from "../input";
import { InlineLoading, LoadingScreen } from "../loading";
import { LocaleSwitcher } from "../locale-switcher";
import { PageHeader } from "../page-header";
import { CursorPager, LoadMore } from "../pagination";
import { Popover, PopoverContent, PopoverTrigger } from "../popover";
import { ProductSwitcher } from "../product-switcher";
import { ProgressRing } from "../progress";
import { UIProvider } from "../provider";
import { RadioGroup } from "../radio-group";
import { Segmented } from "../segmented";
import { NativeSelect, Select } from "../select";
import { Kbd, Separator } from "../separator";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "../sheet";
import { Skeleton, SkeletonCards, SkeletonTable } from "../skeleton";
import { Stat } from "../stat";
import { SwitchField } from "../switch";
import { Table, TableCaption, TBody, TD, TH, THead, TR } from "../table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../tabs";
import { Timeline } from "../timeline";
import { Tooltip, TooltipProvider } from "../tooltip";

const fa = (ui: ReactNode) => render(<UIProvider locale="fa">{ui}</UIProvider>);
const en = (ui: ReactNode) => render(<UIProvider locale="en">{ui}</UIProvider>);

describe("overlays", () => {
  it("opens a dialog and closes it with the close button", async () => {
    fa(
      <Dialog>
        <DialogTrigger asChild>
          <Button>باز کن</Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>عنوان</DialogTitle>
            <DialogDescription>توضیح</DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>,
    );
    await userEvent.click(screen.getByRole("button", { name: "باز کن" }));
    expect(await screen.findByRole("dialog", { name: "عنوان" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "بستن" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("confirms consequential actions", async () => {
    const onConfirm = vi.fn();
    fa(
      <ConfirmDialog
        trigger={<Button>رد پاداش</Button>}
        title="پاداش رد شود؟"
        description="معرف دلیل را می‌بیند."
        confirmLabel="رد کن"
        cancelLabel="انصراف"
        tone="danger"
        onConfirm={onConfirm}
      >
        <Textarea aria-label="دلیل" />
      </ConfirmDialog>,
    );
    await userEvent.click(screen.getByRole("button", { name: "رد پاداش" }));
    expect(await screen.findByRole("alertdialog", { name: "پاداش رد شود؟" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "رد کن" }));
    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it("opens a sheet", async () => {
    fa(
      <Sheet>
        <SheetTrigger asChild>
          <Button>فیلترها</Button>
        </SheetTrigger>
        <SheetContent side="end">
          <SheetTitle>فیلترها</SheetTitle>
        </SheetContent>
      </Sheet>,
    );
    await userEvent.click(screen.getByRole("button", { name: "فیلترها" }));
    expect(await screen.findByRole("dialog", { name: "فیلترها" })).toBeInTheDocument();
  });

  it("opens menus and popovers", async () => {
    const onSelect = vi.fn();
    fa(
      <>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button>منو</Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuLabel>اقدام‌ها</DropdownMenuLabel>
            <DropdownMenuItem onSelect={onSelect}>ویرایش</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuCheckboxItem checked>نمایش بسته‌ها</DropdownMenuCheckboxItem>
            <DropdownMenuItem tone="danger">حذف</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <Popover>
          <PopoverTrigger asChild>
            <Button>راهنما</Button>
          </PopoverTrigger>
          <PopoverContent>متن راهنما</PopoverContent>
        </Popover>
      </>,
    );
    await userEvent.click(screen.getByRole("button", { name: "منو" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "ویرایش" }));
    expect(onSelect).toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "راهنما" }));
    expect(await screen.findByText("متن راهنما")).toBeInTheDocument();
  });

  it("shows tooltips on focus", async () => {
    fa(
      <TooltipProvider>
        <Tooltip content="کپی لینک">
          <Button>لینک</Button>
        </Tooltip>
      </TooltipProvider>,
    );
    await userEvent.tab();
    expect((await screen.findAllByText("کپی لینک")).length).toBeGreaterThan(0);
  });
});

describe("form controls", () => {
  it("selects options, toggles and radios", async () => {
    function Form() {
      const [unit, setUnit] = useState("toman");
      const [view, setView] = useState("list");
      return (
        <>
          <Select
            aria-label="واحد"
            value={unit}
            onValueChange={setUnit}
            options={[
              { value: "toman", label: "تومان" },
              { value: "rial", label: "ریال" },
            ]}
          />
          <NativeSelect aria-label="شهر" defaultValue="thr">
            <option value="thr">تهران</option>
          </NativeSelect>
          <CheckboxField label="قوانین را می‌پذیرم" description="نسخه‌ی ۳" />
          <SwitchField label="نمایش نام من" description="روی کارت و صفحه" />
          <RadioGroup
            aria-label="شیفت"
            variant="cards"
            options={[
              { value: "am", label: "صبح" },
              { value: "pm", label: "عصر", description: "۱۴ تا ۲۲" },
            ]}
          />
          <Segmented
            label="نما"
            value={view}
            onValueChange={setView}
            options={[
              { value: "list", label: "فهرست" },
              { value: "board", label: "بورد" },
            ]}
          />
          <output>{`${unit}-${view}`}</output>
        </>
      );
    }
    fa(<Form />);
    await userEvent.click(screen.getByRole("checkbox", { name: "قوانین را می‌پذیرم" }));
    expect(screen.getByRole("checkbox", { name: "قوانین را می‌پذیرم" })).toBeChecked();
    await userEvent.click(screen.getByRole("switch", { name: "نمایش نام من" }));
    expect(screen.getByRole("switch", { name: "نمایش نام من" })).toBeChecked();
    await userEvent.click(screen.getByRole("radio", { name: /عصر/ }));
    expect(screen.getByRole("radio", { name: /عصر/ })).toBeChecked();
    await userEvent.click(screen.getByRole("radio", { name: "بورد" }));
    expect(screen.getByRole("status")).toHaveTextContent("toman-board");
    expect(screen.getByRole("combobox", { name: "واحد" })).toHaveTextContent("تومان");
  });

  it("picks a date from the popover", async () => {
    const onChange = vi.fn();
    fa(<DatePicker value="2026-10-22" today="2026-10-22" onChange={onChange} name="start_date" />);
    expect(screen.getByRole("button", { name: /مهر/ })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /مهر/ }));
    await userEvent.click(await screen.findByRole("button", { name: "امروز" }));
    expect(onChange).toHaveBeenCalledWith(expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/));
  });

  it("validates dropped files", async () => {
    const onChange = vi.fn();
    const onReject = vi.fn();
    function Harness() {
      const [file, setFile] = useState<File | null>(null);
      return (
        <FileDrop
          label="رزومه"
          accept="application/pdf"
          maxBytes={1024}
          value={file}
          onChange={(f) => {
            onChange(f);
            setFile(f);
          }}
          onReject={onReject}
          progress={40}
        />
      );
    }
    fa(<Harness />);
    const input = document.querySelector("input[type=file]") as HTMLInputElement;
    await userEvent.upload(input, new File(["x".repeat(2048)], "big.pdf", { type: "application/pdf" }));
    expect(onReject).toHaveBeenCalledWith("size");
    await userEvent.upload(input, new File(["%PDF"], "cv.pdf", { type: "application/pdf" }));
    expect(onChange).toHaveBeenCalled();
    expect(screen.getByText("cv.pdf")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "حذف" }));
    expect(screen.queryByText("cv.pdf")).not.toBeInTheDocument();
  });

  it("copies share links", async () => {
    const user = userEvent.setup();
    fa(<CopyButton text="https://moaref.resana.ai/r/aB3dE9xQ" label="کپی لینک" />);
    await user.click(screen.getByRole("button", { name: "کپی لینک" }));
    expect(await screen.findByText("کپی شد")).toBeInTheDocument();
    expect(await navigator.clipboard.readText()).toBe("https://moaref.resana.ai/r/aB3dE9xQ");
  });
});

describe("layout and display", () => {
  it("renders cards, alerts, headers and tables", () => {
    fa(
      <>
        <PageHeader
          title="معرفی‌ها"
          description="همه‌ی معرفی‌های تأییدشده"
          breadcrumbs={[{ label: "خانه", href: "/" }, { label: "معرفی‌ها" }]}
          actions={<Button>خروجی</Button>}
          meta={<span>۱۲ مورد</span>}
        />
        <Card tone="flow" interactive>
          <CardHeader>
            <CardTitle>برنامه‌ی ۱۴۰۵</CardTitle>
            <CardDescription>فعال</CardDescription>
          </CardHeader>
          <CardContent>محتوا</CardContent>
          <CardFooter>پاورقی</CardFooter>
        </Card>
        <Alert tone="danger" title="ارسال ناموفق" action={<Button size="sm">دوباره</Button>}>
          اتصال ATS پاسخ نداد.
        </Alert>
        <Alert tone="ai">پیشنهاد AI</Alert>
        <Table>
          <TableCaption>فهرست</TableCaption>
          <THead>
            <TR>
              <TH>نام</TH>
            </TR>
          </THead>
          <TBody>
            <TR>
              <TD>سینا</TD>
            </TR>
          </TBody>
        </Table>
        <Separator />
        <Kbd>K</Kbd>
      </>,
    );
    expect(screen.getByRole("heading", { level: 1, name: "معرفی‌ها" })).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("ارسال ناموفق");
    expect(screen.getByRole("table", { name: "فهرست" })).toBeInTheDocument();
    // the scroll container can be reached and scrolled from the keyboard
    const scroller = screen.getByRole("table", { name: "فهرست" }).parentElement as HTMLElement;
    expect(scroller).toHaveAttribute("tabindex", "0");
    expect(screen.getByRole("link", { name: "خانه" })).toHaveAttribute("href", "/");
  });

  it("titles a card at the heading level its page needs", () => {
    fa(
      <>
        <CardTitle>عنوان پیش‌فرض</CardTitle>
        <CardTitle as="h2">زیر عنوان صفحه</CardTitle>
      </>,
    );
    expect(screen.getByRole("heading", { level: 3, name: "عنوان پیش‌فرض" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "زیر عنوان صفحه" })).toHaveAttribute(
      "data-slot",
      "card-title",
    );
  });

  it("renders stats, timelines, avatars and charts", () => {
    fa(
      <>
        <Stat
          label="معرفی تأییدشده"
          value="۴۲"
          delta={0.12}
          deltaText="+۱۲٪"
          trend={[1, 3, 2, 5]}
          icon={<svg />}
          hint="نسبت به ماه قبل"
        />
        <Stat label="غیبت" value="۸٪" delta={0.05} deltaText="+۵٪" goodWhen="down" />
        <Timeline
          items={[
            { id: "1", title: "ثبت شد", time: "دیروز", datetime: "2026-10-21T10:00:00Z", tone: "product" },
            { id: "2", title: "استخدام شد", description: "شروع ۱ آبان", tone: "success" },
          ]}
        />
        <Avatar name="نگار احمدی" />
        <Avatar name="Reza" src="/a.png" size="sm" />
        <AvatarStack names={["الف", "ب", "ج", "د", "ه"]} max={3} />
        <ColumnChart
          caption="معرفی هفتگی"
          data={[
            { label: "ه۱", value: 3 },
            { label: "ه۲", value: 5 },
          ]}
        />
        <Donut
          caption="سهم معرفی"
          data={[
            { label: "معرفی", value: 31 },
            { label: "سایر", value: 69 },
          ]}
          center="۳۱٪"
        />
        <Sparkline values={[1, 2, 3]} />
        <ProgressRing value={70} label="تکمیل" />
        <Skeleton className="h-4" />
        <SkeletonTable label="بارگذاری" rows={2} />
        <SkeletonCards label="بارگذاری کارت‌ها" count={2} />
        <LoadingScreen label="در حال آماده‌سازی" />
        <InlineLoading label="ذخیره" />
      </>,
    );
    expect(screen.getByText("۴۲")).toBeInTheDocument();
    expect(screen.getByText("استخدام شد")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "نگار احمدی" })).toBeInTheDocument();
    expect(screen.getByText("+2")).toBeInTheDocument();
    expect(screen.getByRole("table", { name: "سهم معرفی" })).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "تکمیل" })).toHaveAttribute("aria-valuenow", "70");
  });

  it("paginates with cursors", async () => {
    const onLoadMore = vi.fn();
    const { rerender } = fa(<LoadMore hasMore onLoadMore={onLoadMore} />);
    await userEvent.click(screen.getByRole("button", { name: "بیشتر" }));
    expect(onLoadMore).toHaveBeenCalled();
    rerender(
      <UIProvider locale="fa">
        <LoadMore hasMore={false} onLoadMore={onLoadMore} />
        <CursorPager
          prevHref="/r?cursor=a"
          nextHref="/r?cursor=b"
          prevLabel="قبلی"
          nextLabel="بعدی"
          summary="۲۰ مورد"
        />
      </UIProvider>,
    );
    expect(screen.getByText("همه نمایش داده شد")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /بعدی/ })).toHaveAttribute("href", "/r?cursor=b");
  });

  it("switches tabs", async () => {
    fa(
      <Tabs defaultValue="a">
        <TabsList aria-label="بخش‌ها">
          <TabsTrigger value="a">قوانین</TabsTrigger>
          <TabsTrigger value="b">آگهی‌ها</TabsTrigger>
        </TabsList>
        <TabsContent value="a">متن قوانین</TabsContent>
        <TabsContent value="b">فهرست آگهی‌ها</TabsContent>
      </Tabs>,
    );
    await userEvent.click(screen.getByRole("tab", { name: "آگهی‌ها" }));
    expect(screen.getByRole("tabpanel")).toHaveTextContent("فهرست آگهی‌ها");
  });

  it("lists every Resana product in the switcher and links locales", async () => {
    en(
      <>
        <ProductSwitcher current="fori" />
        <LocaleSwitcher
          options={[
            { locale: "fa", href: "/fa/jobs" },
            { locale: "en", href: "/en/jobs" },
          ]}
        />
      </>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Resana products" }));
    expect(await screen.findByRole("link", { name: /Fori/ })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: /Moaref/ })).toHaveAttribute("href", "https://moaref.resana.ai");
    expect(screen.getAllByRole("listitem")).toHaveLength(17);
    await userEvent.keyboard("{Escape}");
    await userEvent.click(screen.getByRole("button", { name: "Language" }));
    expect(await screen.findByRole("menuitem", { name: "فارسی" })).toHaveAttribute("href", "/fa/jobs");
  });
});
