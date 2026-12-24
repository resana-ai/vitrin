import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { formatter } from "@/lib/format";
import { type Content, highlights, type Item, type Lang, noText, rows, said } from "@/lib/resume";

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-5">
      <h3 className="mb-2 border-b cv-rule pb-1 text-[0.8125rem] font-bold">{title}</h3>
      {children}
    </section>
  );
}

function Row({ title, sub, when, comma, children }: { title: string; sub?: string; when?: string; comma: string; children?: ReactNode }) {
  return (
    <div className="mt-3 first:mt-0">
      <div className="flex flex-wrap justify-between gap-x-4">
        <p className="font-semibold">
          {title}
          {title && sub ? <span className="font-normal">{comma}</span> : null}
          {sub ? <span className="font-normal">{sub}</span> : null}
        </p>
        {when ? <p className="cv-soft">{when}</p> : null}
      </div>
      {children}
    </div>
  );
}

/** What stands first and what beside it, in the sections that not everybody has. */
const MORE = [
  ["courses", ["name"], ["institution"]],
  ["awards", ["title"], ["issuer"]],
  ["publications", ["title"], ["publisher"]],
  ["volunteering", ["role"], ["organization"]],
  ["references", ["name"], ["position", "company"]],
] as const;

/**
 * A résumé as it reads on paper, in one language. Pages as they print come from the API; this is for drafts that are not saved yet.
 * With `missing`, a language the person has written nothing in shows that instead of the other language's text.
 */
export function ResumeView({
  content, lang, missing, reader = false,
}: { content: Content; lang: Lang; missing?: ReactNode; reader?: boolean }) {
  const t = useTranslations(lang === "fa" ? "cv.fa" : "cv.en");
  const f = formatter(lang);
  if (missing && noText(content, lang)) return missing;
  const basics = content.basics ?? {};
  const contacts = basics.contacts ?? {};
  const text = (value: unknown) => said(value, lang);
  const section = (name: Parameters<typeof rows>[1]) => rows(content, name).filter((item) => item.hidden !== true);
  const dates = (item: Item) => {
    const [from, to] = [f.month(item.start_date as string), f.month(item.end_date as string)];
    return from || to ? `${from}${from ? " – " : ""}${to || t("now")}` : "";
  };
  const lines = (item: Item) => {
    const all = highlights(item).filter((h) => !h.hidden).map((h) => text(h.text)).filter(Boolean);
    return all.length ? (
      <ul className="mt-1.5 list-disc space-y-1 ps-5">
        {all.map((line, i) => (
          <li key={i}>{line}</li>
        ))}
      </ul>
    ) : null;
  };
  const name = text(basics.full_name);
  const comma = lang === "fa" ? "، " : ", ";
  const skills = section("skills").map((item) => text(item.name)).filter(Boolean);
  const languages = section("languages").map((item) => text(item.language ?? item.name)).filter(Boolean);
  const reach = [contacts.email, contacts.phone].filter(Boolean) as string[];
  const city = text(contacts.location?.city);
  return (
    <article
      lang={lang}
      dir={lang === "fa" ? "rtl" : "ltr"}
      className={`cv-paper min-w-0 rounded-card border border-line [overflow-wrap:anywhere] sm:p-8 ${
        reader ? "p-5 text-base leading-7" : "p-6 text-[0.8125rem] leading-6"
      }`}
    >
      {name || !reader ? <h2 className="text-xl font-bold">{name || t("noName")}</h2> : null}
      {text(basics.headline) ? <p className="mt-0.5 cv-soft">{text(basics.headline)}</p> : null}
      {reach.length || city ? (
        <p className="mt-1 flex flex-wrap gap-x-4 cv-soft">
          {reach.map((way) => (
            <bdi key={way} dir="ltr" className="[overflow-wrap:anywhere]">
              {way}
            </bdi>
          ))}
          {city ? <span>{city}</span> : null}
        </p>
      ) : null}
      {(contacts.links ?? []).some((l) => l?.url) ? (
        <p className="flex flex-wrap gap-x-4 cv-soft">
          {contacts.links!.filter((l) => l?.url).map((l) => (
            <bdi key={l.url} dir="ltr" className="[overflow-wrap:anywhere]">
              {l.url}
            </bdi>
          ))}
        </p>
      ) : null}
      {text(basics.summary) ? (
        <Block title={t("summary")}>
          <p className="whitespace-pre-line">{text(basics.summary)}</p>
        </Block>
      ) : null}
      {section("experience").length ? (
        <Block title={t("experience")}>
          {section("experience").map((item, i) => (
            <Row key={i} comma={comma} title={text(item.position ?? item.title)} sub={text(item.company)} when={dates(item)}>
              {lines(item)}
            </Row>
          ))}
        </Block>
      ) : null}
      {section("projects").length ? (
        <Block title={t("projects")}>
          {section("projects").map((item, i) => (
            <Row key={i} comma={comma} title={text(item.name)}>
              {text(item.description) ? <p>{text(item.description)}</p> : null}
              {lines(item)}
            </Row>
          ))}
        </Block>
      ) : null}
      {section("education").length ? (
        <Block title={t("education")}>
          {section("education").map((item, i) => (
            <Row key={i} comma={comma} title={[text(item.degree), text(item.field_of_study)].filter(Boolean).join(" ")} sub={text(item.institution)} when={dates(item)} />
          ))}
        </Block>
      ) : null}
      {section("certificates").length ? (
        <Block title={t("certificates")}>
          {section("certificates").map((item, i) => (
            <Row key={i} comma={comma} title={text(item.name)} sub={text(item.issuer)} when={f.month(item.issue_date as string)} />
          ))}
        </Block>
      ) : null}
      {MORE.map(([name, names, places]) =>
        section(name).length ? (
          <Block key={name} title={t(name)}>
            {section(name).map((item, i) => (
              <Row
                key={i}
                comma={comma}
                title={names.map((key) => text(item[key])).filter(Boolean).join(comma)}
                sub={places.map((key) => text(item[key])).filter(Boolean).join(comma)}
                when={item.date ? f.month(item.date as string) : dates(item)}
              >
                {text(item.description) ? <p>{text(item.description)}</p> : null}
                {lines(item)}
              </Row>
            ))}
          </Block>
        ) : null,
      )}
      {(content.custom ?? []).map((part) =>
        part.items.some((item) => item.hidden !== true) ? (
          <Block key={part.id} title={text(part.title)}>
            {part.items.filter((item) => item.hidden !== true).map((item, i) => (
              <Row key={i} comma={comma} title={text(item.title)} sub={text(item.subtitle)} when={dates(item)}>
                {text(item.description) ? <p>{text(item.description)}</p> : null}
                {lines(item)}
              </Row>
            ))}
          </Block>
        ) : null,
      )}
      {skills.length ? (
        <Block title={t("skills")}>
          <p>{skills.join(comma)}</p>
        </Block>
      ) : null}
      {languages.length ? (
        <Block title={t("languages")}>
          <p>{languages.join(comma)}</p>
        </Block>
      ) : null}
    </article>
  );
}
