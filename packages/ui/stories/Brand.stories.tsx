import type { Meta, StoryObj } from "@storybook/react-vite";
import { PRODUCTS, SIDE_LABEL, SIDES } from "../src/brand/products";
import { Button } from "../src/button";
import { ProductIcon, ProductLogo, ProductMark } from "../src/product-icon";

const meta: Meta = { title: "Resana/Brand" };
export default meta;

/** The modular family: same module weight, rounded ends and gaps — only the shape differs. */
export const Products: StoryObj = {
  render: () => (
    <div className="mx-auto flex max-w-5xl flex-col gap-10">
      <div className="flex flex-wrap items-center gap-6">
        <ProductLogo product="resana" lang="en" height={40} label="resana.ai" />
        <ProductLogo product="resana" lang="fa" height={40} label="رسانا" />
      </div>
      {SIDES.map((side) => (
        <section key={side} className="flex flex-col gap-4">
          <h2 className="text-sm font-bold text-muted">{SIDE_LABEL[side].fa}</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {PRODUCTS.filter((p) => p.side === side).map((p) => (
              <div key={p.id} className="flex flex-col items-center gap-2 text-center">
                <ProductIcon product={p.id} size={72} label={p.name.en} />
                <p className="text-sm font-bold">{p.name.fa}</p>
                <p className="text-xs text-muted">{p.tagline.fa}</p>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  ),
};

export const HirePrimary: StoryObj = {
  render: () => (
    <div className="flex flex-col gap-8">
      {(["moaref", "pazira", "fori"] as const).map((id) => (
        <div key={id} data-product={id} className="flex flex-wrap items-center gap-6">
          <ProductIcon product={id} size={56} />
          <ProductMark product={id} size={40} />
          <ProductLogo product={id} lang="fa" height={36} />
          <ProductLogo product={id} lang="en" height={36} />
          <Button>اقدام اصلی</Button>
          <Button variant="product">اقدام محصول</Button>
          <span className="rounded-full bg-product-soft px-3 py-1 text-sm text-product-fg">رنگ تأکید</span>
        </div>
      ))}
    </div>
  ),
};
