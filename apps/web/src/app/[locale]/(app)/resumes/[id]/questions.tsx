"use client";

import { SkipForward, Sparkles } from "lucide-react";
import { Alert } from "@resana/ui/alert";
import { Button } from "@resana/ui/button";
import { Card } from "@resana/ui/card";
import { Field } from "@resana/ui/field";
import { Input } from "@resana/ui/input";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { answerQuestion, rewriteLine } from "@/lib/mutations";
import { type Ask, asked, type Content, type Lang, withTextAt } from "@/lib/resume";
import type { Rewrite } from "@/lib/types";
import { Offer } from "./offer";

/**
 * An interview about the lines that name no result. The answer becomes the person's own fact; the assistant may word
 * it into the line, and when it is not there the person does that by hand.
 */
type QuestionsProps = { resumeId: string; content: Content; lang: Lang; change: (make: (content: Content) => Content) => void };

export function Questions({ resumeId, content, lang, change }: QuestionsProps) {
  const t = useTranslations("questions");
  const [passed, setPassed] = useState<string[]>([]);
  const key = (ask: Ask, text = ask.text) => JSON.stringify([resumeId, lang, ask.path, ask.about, text.trim()]);
  const left = asked(content, lang).filter((ask) => !passed.includes(key(ask)));
  const ask = left[0];
  if (!ask) {
    return (
      <Card className="p-5">
        <p className="text-sm">{passed.length ? t("done") : t("none")}</p>
      </Card>
    );
  }
  return (
    <CurrentQuestion
      key={key(ask)}
      ask={ask} count={left.length} resumeId={resumeId} lang={lang} change={change}
      next={(...texts) => setPassed((list) => [...list, key(ask), ...texts.map((text) => key(ask, text))])}
    />
  );
}

function CurrentQuestion({ ask, count, resumeId, lang, change, next }: Omit<QuestionsProps, "content"> & {
  ask: Ask;
  count: number;
  next: (...texts: string[]) => void;
}) {
  const t = useTranslations("questions");
  const [answer, setAnswer] = useState("");
  const [offer, setOffer] = useState<Rewrite | null>(null);
  const [byHand, setByHand] = useState(false);
  const [problem, setProblem] = useState("");
  const [pending, start] = useTransition();
  const write = (text: string) => {
    change((c) => withTextAt(c, ask.path, lang, text));
    next(text);
  };
  const send = () =>
    start(async () => {
      setProblem("");
      const kept = await answerQuestion(answer.trim()).catch(() => null);
      if (!kept) return setProblem(t("unconfirmed"));
      if (!kept.ok) return setProblem(kept.error.title);
      const result = await rewriteLine(resumeId, `/${ask.path.join("/")}/${lang}`, ask.text).catch(() => null);
      if (result?.ok && result.data && !result.data.needs_user_clarification) {
        const proposed = result.data.rewritten_text?.trim();
        if (proposed && proposed !== ask.text) return setOffer(result.data);
      }
      // the answer is kept either way; without the assistant the person words the line
      if (result && !result.ok) setProblem(result.error.title);
      setByHand(true);
    });
  return (
    <Card className="grid gap-4 p-5" data-questions={count}>
      <div>
        <h2 className="font-semibold">{t(`ask.${ask.kind}`)}</h2>
        <p className="mt-1 text-sm text-muted">{t("left", { n: count })}</p>
      </div>
      <div dir="auto" className="border-s-2 border-line-strong ps-3 text-sm">
        <p dir="auto">{ask.text}</p>
        {ask.about ? (
          <p dir="auto" className="mt-1 text-muted">
            {ask.about}
          </p>
        ) : null}
      </div>
      {offer ? (
        <Offer
          title={t("suggestion")}
          suggestionId={offer.suggestion_id}
          before={ask.text}
          evidence={offer.evidence}
          text={offer.rewritten_text}
          onAccept={write}
          onReject={() => next()}
        />
      ) : byHand ? (
        <>
          <Alert title={problem || t("noWording")}>{t("byHandBody")}</Alert>
          <Offer title={t("byHand")} text={ask.text} onAccept={write} onReject={() => next()} />
        </>
      ) : (
        <>
          {problem ? <Alert tone="danger" title={problem} /> : null}
          <Field label={t("answer")} hint={t("answerHint")}>
            <Input dir="auto" value={answer} disabled={pending} onChange={(event) => setAnswer(event.target.value)} />
          </Field>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" loading={pending} disabled={!answer.trim()} onClick={send}>
              <Sparkles aria-hidden /> {t("send")}
            </Button>
            <Button size="sm" variant="ghost" disabled={pending} onClick={() => next()}>
              <SkipForward aria-hidden className="rtl:-scale-x-100" /> {t("skip")}
            </Button>
          </div>
        </>
      )}
    </Card>
  );
}
