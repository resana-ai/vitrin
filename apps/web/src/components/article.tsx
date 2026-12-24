import { PageTitle } from "@resana/ui/page-art";
import { getTranslations } from "next-intl/server";
import { PublicHeader } from "./frame";

/** A page of plain text: a title and short sections, all from the messages. */
export async function Article({ name, path }: { name: "privacy" | "scoring"; path: string }) {
  const t = await getTranslations(name);
  const sections = t.raw("sections") as { title: string; body: string }[];
  return (
    <div className="mx-auto max-w-7xl px-5 pb-20">
      <PublicHeader path={path} />
      <main id="main" className="mx-auto max-w-3xl py-8">
        <PageTitle className="text-3xl font-bold">{t("title")}</PageTitle>
        <p className="mt-3 leading-8 text-muted">{t("description")}</p>
        {sections.map((section) => (
          <section key={section.title} className="mt-8">
            <h2 className="text-lg font-semibold">{section.title}</h2>
            <p className="mt-2 leading-8 text-muted">{section.body}</p>
          </section>
        ))}
      </main>
    </div>
  );
}
