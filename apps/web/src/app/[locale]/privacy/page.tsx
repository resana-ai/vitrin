import { Article } from "@/components/article";
import { pageLocale, titled } from "@/lib/page";

export const generateMetadata = titled("privacy");

export default async function Privacy({ params }: { params: Promise<{ locale: string }> }) {
  await pageLocale(params);
  return <Article name="privacy" path="/privacy" />;
}
