import { Card } from "@resana/ui/card";
import { EmptyState } from "@resana/ui/empty-state";
import { PageHeader } from "@resana/ui/page-header";
import { getLocale, getTranslations } from "next-intl/server";
import { ActionButton } from "@/components/action-form";
import { Status } from "@/components/status";
import { call } from "@/lib/api/raw";
import { unwrap } from "@/lib/api/server";
import { BRAND_ID } from "@/lib/constants";
import { formatter } from "@/lib/format";
import { markMessage } from "@/lib/mutations";
import { pageLocale, type PageProps, titled } from "@/lib/page";
import type { Message } from "@/lib/types";
import { PageTabs } from "../tabs";

export const generateMetadata = titled("messages");

const NEXT: Record<Message["status"], Message["status"][]> = {
  new: ["read", "archived", "spam"],
  read: ["archived", "spam"],
  archived: ["read"],
  spam: ["read"],
};

export default async function MessagesPage({ params }: PageProps) {
  await pageLocale(params);
  const t = await getTranslations("messages");
  const f = formatter(await getLocale());
  const messages = unwrap(await call<Message[]>("GET", "/v1/pages/messages"));
  return (
    <>
      <PageHeader title={t("title")} description={t("description")} />
      <PageTabs current="messages" />
      <Card>
        {messages.length ? (
          <ul className="divide-y divide-line">
            {messages.map((message) => (
              <li key={message.id} className="grid gap-2 p-5 sm:px-6">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                  <p className="font-medium">
                    <bdi>{message.sender_name}</bdi>
                  </p>
                  <bdi dir="ltr" className="text-sm text-muted">
                    {message.sender_contact}
                  </bdi>
                  <span className="ms-auto text-sm text-muted">{f.dateTime(message.created_at)}</span>
                  <Status value={message.status} />
                </div>
                <p dir="auto" className="whitespace-pre-line text-sm">
                  {message.message}
                </p>
                <div className="flex flex-wrap gap-2">
                  {NEXT[message.status].map((status) => (
                    <ActionButton key={status} action={markMessage} fields={{ id: message.id, status }} size="sm" variant="ghost">
                      {t(`mark.${status}`)}
                    </ActionButton>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState art="inbox" product={BRAND_ID} locale={f.locale} title={t("empty")} description={t("emptyBody")} />
        )}
      </Card>
    </>
  );
}
