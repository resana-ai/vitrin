import { render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { expect, it } from "vitest";
import fa from "@/i18n/messages/fa.json";
import type { Content } from "@/lib/resume";
import { ResumeView } from "./resume-view";

const content: Content = {
  basics: { full_name: { fa: "نگار صادقی", en: "Negar Sadeghi" }, contacts: { email: "negar@example.com", location: { city: { fa: "تهران" } } } },
  experience: [{ position: { fa: "طراح", en: "Designer" }, company: { fa: "راهکار", en: "Rahkar" }, start_date: "2021-04", highlights: [{ text: { fa: "یک کار" } }] }],
  skills: [{ name: { fa: "پژوهش" } }, { name: { fa: "Figma" } }],
};
const show = (lang: "fa" | "en", value = content) =>
  render(
    <NextIntlClientProvider locale="fa" messages={fa} timeZone="Asia/Tehran">
      <ResumeView content={value} lang={lang} />
    </NextIntlClientProvider>,
  );

it("reads right to left in Persian, with Persian commas and an open end", () => {
  show("fa");
  const paper = screen.getByRole("article");
  expect(paper).toHaveAttribute("dir", "rtl");
  expect(paper).toHaveTextContent("پژوهش، Figma");
  expect(paper).toHaveTextContent("اکنون");
  expect(screen.queryByRole("heading", { name: fa.cv.fa.education })).toBeNull();
});

it("reads in English on a Persian page too", () => {
  show("en");
  expect(screen.getByRole("article")).toHaveAttribute("dir", "ltr");
  expect(screen.getByRole("heading", { name: "Negar Sadeghi" })).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: fa.cv.en.experience })).toBeInTheDocument();
});

it("survives an empty résumé", () => {
  show("fa", {});
  expect(screen.getByRole("heading", { name: fa.cv.fa.noName })).toBeInTheDocument();
});

it("says so when nothing is written in a language, instead of showing the other one", () => {
  render(
    <NextIntlClientProvider locale="fa" messages={fa} timeZone="Asia/Tehran">
      <ResumeView content={{ basics: { full_name: { fa: "نگار صادقی" } } }} lang="en" missing={<p>بدون متن</p>} />
    </NextIntlClientProvider>,
  );
  expect(screen.getByText("بدون متن")).toBeInTheDocument();
  expect(screen.queryByRole("article")).toBeNull();
});
