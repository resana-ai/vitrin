"use client";

import { Pencil, Save } from "lucide-react";
import { Button } from "@resana/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@resana/ui/dialog";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { TextField } from "@/components/form-field";
import { renameResume } from "@/lib/mutations";

export function Rename({ id, title }: { id: string; title: string }) {
  const t = useTranslations("editor");
  const common = useTranslations("common");
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="-ms-3">
          <Pencil aria-hidden /> {t("rename")}
        </Button>
      </DialogTrigger>
      <DialogContent size="sm" aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>{t("rename")}</DialogTitle>
        </DialogHeader>
        <ActionForm action={renameResume} onSuccess={() => setOpen(false)} success={common("saved")} className="grid gap-4">
          <input type="hidden" name="id" value={id} />
          <TextField name="title" label={t("name")} defaultValue={title} maxLength={255} required />
          <SubmitButton className="justify-self-start"><Save aria-hidden /> {common("save")}</SubmitButton>
        </ActionForm>
      </DialogContent>
    </Dialog>
  );
}
