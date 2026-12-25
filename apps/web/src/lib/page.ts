import "server-only";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";

export type Search = Record<string, string | string[] | undefined>;
export interface PageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Search>;
}
export interface RecordProps {
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<Search>;
}

/** `generateMetadata` of a page whose title is `<namespace>.title`. */
export function titled(namespace: string) {
  return async ({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> => {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace: namespace as never });
    return { title: (t as (key: string) => string)("title") };
  };
}

/** First line of every page: without it next-intl reads request headers and the page cannot be prerendered. */
export async function pageLocale(params: Promise<{ locale: string }>): Promise<string> {
  const { locale } = await params;
  setRequestLocale(locale);
  return locale;
}

/** The record id of the address; anything that cannot be one is simply not found. */
export async function recordId(params: Promise<{ id: string }>): Promise<string> {
  const { id } = await params;
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) notFound();
  return id;
}

/** The current time, read while the request is handled. */
export const rightNow = () => Date.now();
