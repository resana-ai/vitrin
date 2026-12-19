import type { Decorator, Preview } from "@storybook/react-vite";
import { type ReactNode, useEffect } from "react";
import { UIProvider } from "../src/provider";
import { Toaster } from "../src/toast";
import { TooltipProvider } from "../src/tooltip";
import "./storybook.css";

function ResanaFrame({
  locale,
  theme,
  product,
  children,
}: {
  locale: "fa" | "en";
  theme: string;
  product: string;
  children: ReactNode;
}) {
  useEffect(() => {
    const html = document.documentElement;
    html.lang = locale;
    html.dir = locale === "fa" ? "rtl" : "ltr";
    html.dataset.theme = theme;
    html.dataset.product = product;
  }, [locale, theme, product]);
  return (
    <UIProvider locale={locale}>
      <TooltipProvider>
        <div className="min-h-dvh bg-bg p-6 font-sans text-fg">{children}</div>
        <Toaster />
      </TooltipProvider>
    </UIProvider>
  );
}

/** Every story renders in fa/en × light/dark × product accent, like the products themselves. */
const withResana: Decorator = (Story, context) => (
  <ResanaFrame
    locale={context.globals.locale as "fa" | "en"}
    theme={context.globals.theme as string}
    product={context.globals.product as string}
  >
    <Story />
  </ResanaFrame>
);

const preview: Preview = {
  decorators: [withResana],
  globalTypes: {
    locale: {
      description: "Language",
      toolbar: {
        icon: "globe",
        items: [
          { value: "fa", title: "فارسی" },
          { value: "en", title: "English" },
        ],
        dynamicTitle: true,
      },
    },
    theme: {
      description: "Theme",
      toolbar: { icon: "mirror", items: ["light", "dark"], dynamicTitle: true },
    },
    product: {
      description: "Product accent",
      toolbar: { icon: "paintbrush", items: ["moaref", "pazira", "fori"], dynamicTitle: true },
    },
  },
  initialGlobals: { locale: "fa", theme: "light", product: "moaref" },
  parameters: {
    layout: "fullscreen",
    a11y: { test: "error" },
    controls: { expanded: true },
  },
};

export default preview;
