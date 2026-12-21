/**
 * The Resana product family (docs/README.md §2). Names and taglines are the canonical ones from the
 * group READMEs; the accent is each product's UI highlight colour within the shared palette.
 */

export type ProductId =
  | "jaryan"
  | "vitrin"
  | "separ"
  | "jooya"
  | "masir"
  | "tajrobe"
  | "kadr"
  | "niroo"
  | "fori"
  | "moaref"
  | "pazira"
  | "ahanroba"
  | "shafaf"
  | "tavan"
  | "tik"
  | "sohbat"
  | "vaght";

export type BrandId = ProductId | "resana";

export type Side = "talent" | "hire" | "shared";

export type Accent = "copper" | "red-copper" | "violet" | "sky";

export interface ProductInfo {
  id: ProductId;
  name: { en: string; fa: string };
  tagline: { en: string; fa: string };
  side: Side;
  accent: Accent;
  url: string;
}

const p = (
  id: ProductId,
  en: string,
  fa: string,
  side: Side,
  accent: Accent,
  taglineEn: string,
  taglineFa: string,
): ProductInfo => ({
  id,
  name: { en, fa },
  tagline: { en: taglineEn, fa: taglineFa },
  side,
  accent,
  url: `https://${id}.resana.ai`,
});

export const PRODUCTS: readonly ProductInfo[] = [
  p("jaryan", "Jaryan", "جریان", "talent", "sky", "Every job in one place", "همه‌ی آگهی‌ها، یک جا"),
  p("vitrin", "Vitrin", "ویترین", "talent", "copper", "CV and professional page", "رزومه و صفحه‌ی حرفه‌ای"),
  p("separ", "Separ", "سپر", "talent", "violet", "Offers, contracts and rights", "آفر، قرارداد و حقوق کار"),
  p("jooya", "Jooya", "جویا", "talent", "copper", "Your AI job agent", "ایجنت شغلی شخصی"),
  p("masir", "Masir", "مسیر", "talent", "violet", "Career path planner", "مسیر شغلی تا نقش هدف"),
  p("tajrobe", "Tajrobe", "تجربه", "talent", "copper", "Sessions with mentors", "جلسه با منتور باتجربه"),
  p("kadr", "Kadr", "کادر", "hire", "sky", "ATS for hiring teams", "ATS تیمی"),
  p("niroo", "Niroo", "نیرو", "hire", "violet", "AI recruiter for small businesses", "ریکروتر AI کسب‌وکار کوچک"),
  p("fori", "Fori", "فوری", "hire", "copper", "High-volume frontline hiring", "استخدام انبوه نیروی صف"),
  p("moaref", "Moaref", "معرف", "hire", "violet", "Employee referrals", "برنامه‌ی معرفی کارمندان"),
  p("pazira", "Pazira", "پذیرا", "hire", "sky", "Onboarding and contracts", "آنبوردینگ و قرارداد"),
  p("ahanroba", "Ahanroba", "آهنربا", "hire", "red-copper", "Sourcing and talent CRM", "جذب استعداد و CRM"),
  p("shafaf", "Shafaf", "شفاف", "shared", "sky", "Salaries and companies", "حقوق‌ها و شرکت‌ها"),
  p("tavan", "Tavan", "توان", "shared", "copper", "Skill tests and badges", "آزمون مهارت و نشان"),
  p("tik", "Tik", "تیک", "shared", "sky", "Verification and references", "احراز و استعلام"),
  p("sohbat", "Sohbat", "صحبت", "shared", "violet", "AI interviews", "مصاحبه با AI"),
  p("vaght", "Vaght", "وقت", "shared", "copper", "Scheduling with a Jalali calendar", "زمان‌بندی با تقویم جلالی"),
];

export function getProduct(id: ProductId): ProductInfo {
  const product = PRODUCTS.find((item) => item.id === id);
  if (!product) throw new Error(`Unknown Resana product: ${id}`);
  return product;
}

export const SIDES: readonly Side[] = ["hire", "talent", "shared"];

export const SIDE_LABEL: Record<Side, { en: string; fa: string }> = {
  talent: { en: "Talent", fa: "کارجو" },
  hire: { en: "Hire", fa: "کارفرما" },
  shared: { en: "Shared", fa: "مشترک" },
};
