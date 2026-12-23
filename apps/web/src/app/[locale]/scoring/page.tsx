import { Article } from "@/components/article";
import { pageLocale, titled } from "@/lib/page";

export const generateMetadata = titled("scoring");

export default async function Scoring({ params }: { params: Promise<{ locale: string }> }) {
  await pageLocale(params);
  return <Article name="scoring" path="/scoring" />;
}
