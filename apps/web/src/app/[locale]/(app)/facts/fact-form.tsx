"use client";

import { Button } from "@resana/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@resana/ui/dialog";
import { Pencil, Plus, Save } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { AreaField, SelectField, TextField } from "@/components/form-field";
import { FACT_TYPES, factFields, type FactType } from "@/lib/facts";
import { addFact, changeFact } from "@/lib/mutations";
import { said } from "@/lib/resume";
import type { Fact } from "@/lib/types";

const REQUIRED = new Set(["title", "name", "text", "degree"]);

/** Adds a fact, or changes the one it is given. */
export function FactForm({ fact, name }: { fact?: Fact; name?: string }) {
  const locale = useLocale() === "en" ? "en" : "fa";
  const t = useTranslations("facts");
  const common = useTranslations("common");
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<FactType>((fact?.type as FactType) ?? "skill");
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {fact ? (
          <Button variant="ghost" size="icon" aria-label={t("edit", { name: name ?? "" })}>
            <Pencil aria-hidden />
          </Button>
        ) : (
          <Button>
            <Plus aria-hidden /> {t("add")}
          </Button>
        )}
      </DialogTrigger>
      <DialogContent aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>{fact ? t("change") : t("add")}</DialogTitle>
        </DialogHeader>
        <ActionForm action={fact ? changeFact : addFact} onSuccess={() => setOpen(false)} success={common("saved")} className="grid gap-4">
          {fact ? (
            <>
              <input type="hidden" name="id" value={fact.id} />
              <input type="hidden" name="type" value={fact.type} />
              <input type="hidden" name="fact_locale" value={locale} />
              <input type="hidden" name="payload" value={JSON.stringify(fact.payload)} />
            </>
          ) : (
            <SelectField name="type" label={t("type")} value={type} onChange={(event) => setType(event.target.value as FactType)} options={FACT_TYPES.map((value) => ({ value, label: t(`types.${value}`) }))} />
          )}
          <div key={type} className="grid gap-4 sm:grid-cols-2">
            {factFields(type).map((field) => {
              const value = said(fact?.payload[field], locale);
              return field === "description" || field === "text" ? (
                <AreaField key={field} name={field} label={t(`fields.${field}`)} defaultValue={value} rows={3} required={REQUIRED.has(field)} className="sm:col-span-2" />
              ) : (
                <TextField key={field} name={field} label={t(`fields.${field}`)} defaultValue={value} hint={field.endsWith("_date") ? t("dateHint") : undefined} ltr={field.endsWith("_date")} required={REQUIRED.has(field)} />
              );
            })}
          </div>
          <SubmitButton className="justify-self-start"><Save aria-hidden /> {common("save")}</SubmitButton>
        </ActionForm>
      </DialogContent>
    </Dialog>
  );
}
