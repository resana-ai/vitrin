import { render, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Field } from "../field";
import { fieldIcon } from "../field-sign";
import { Input } from "../input";
import { PlatformIcon, platformLabel, platformOf } from "../platform-icon";
import { UIProvider } from "../provider";
import { topicIcon } from "../topics";

describe("PlatformIcon", () => {
  it("draws the real logo, also under the names older data use", () => {
    expect(renderToStaticMarkup(<PlatformIcon name="telegram" label="تلگرام" />)).toMatch(
      /data-platform="telegram".*<img src="data:image\/svg\+xml;base64,[^"]+" alt="تلگرام"/,
    );
    expect(platformOf("twitter")).toBe("x");
    expect(platformOf("LinkedIn")).toBe("linkedin");
    expect(platformLabel("bale", "en")).toBe("Bale");
  });
  it("never invents a logo", () => {
    for (const name of ["karboom", "toString", "__proto__", "", null, undefined])
      expect(renderToStaticMarkup(<PlatformIcon name={name} />)).toBe("");
  });
});

describe("signs", () => {
  it("gives a sign to headings that had none", () => {
    for (const title of [
      "چه گذشت",
      "خواسته‌ها",
      "توضیح کاندید",
      "وب‌هوک‌ها",
      "جاسازی در سایت",
      "پیشنهادها",
      "اطلاعات صفحه",
    ])
      expect(topicIcon(title), title).not.toBeNull();
  });
  it("chooses the sign of a field by its label", () => {
    expect(fieldIcon("ایمیل")).toBe(fieldIcon("E-mail"));
    expect(fieldIcon("شهر")).toBe(fieldIcon("City"));
    expect(fieldIcon("شمارهٔ تماس") && fieldIcon("شماره تماس")).toBe(fieldIcon("Mobile phone"));
    expect(fieldIcon("نام شرکت")).toBe(fieldIcon("Company name"));
    expect(fieldIcon("xyz")).toBeNull();
  });
  it("leaves the accessible name to the words and can be left out", () => {
    const { container, rerender } = render(
      <UIProvider locale="fa">
        <Field label="شهر">
          <Input />
        </Field>
      </UIProvider>,
    );
    expect(screen.getByLabelText("شهر")).toBeTruthy();
    expect(container.querySelector('[data-slot="field-sign"][aria-hidden] svg')).not.toBeNull();
    rerender(
      <UIProvider locale="fa">
        <Field label="شهر" icon={false}>
          <Input />
        </Field>
      </UIProvider>,
    );
    expect(container.querySelector('[data-slot="field-sign"]')).toBeNull();
  });
});
