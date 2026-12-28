# Vitrin · Features

[Introduction](index.md) · **Features** · [AI agents](agents.md) · [Interfaces](interfaces.md) · [Deployment](deployment.md) · [فارسی](../fa/features.md)

Make a copy of your résumé for a support lead opening. Compare each suggested edit with the source, keep one measurable example and preview the recipient view before creating a time-limited link.

<p align="center"><img src="../figures/features.svg" alt="First task, feature index and AI assistant" width="496"></p>

| Guide | Before you start |
| --- | --- |
| [Write a résumé](features.md#topic-write-resume) | You need a Resana account. Decide which language you will write first; the other can follow later. |
| [Read an existing résumé](features.md#topic-import-file) | Have a PDF, DOCX, JPG or PNG up to 10 MB, the ZIP that LinkedIn gives you, or the text itself. |
| [Keep your facts right](features.md#topic-confirm-facts) | Facts are your jobs, education, skills and results. The writing assistant uses only confirmed facts and the text of your résumé. |
| [Improve a line](features.md#topic-improve-line) | Write the line yourself first: what you did and what came of it. |
| [Check a résumé](features.md#topic-check-resume) | The résumé must be saved. |
| [Match a job](features.md#topic-match-job) | You need one résumé and the full text of the job. Links are not read. The free plan has five matches a month. |
| [Write a cover letter](features.md#topic-write-letter) | You need a résumé and a job: one you matched before, or a new text. |
| [Make a PDF or Word file](features.md#topic-make-file) | The résumé should have text in the language of the file. |
| [Send a link](features.md#topic-share-link) | Up to three links can be open at once. A link lasts one day, a week or 30 days. |
| [Email a reviewed résumé](features.md#topic-send-by-email) | Email delivery must be enabled in Core. You can send up to ten messages per day. Recipients can see your contact details on a link valid for 30 days. |
| [Publish your page](features.md#topic-publish-page) | Choose an address of 3 to 30 English letters, numbers or hyphens, and the résumé to show. |
| [Take or delete your data](features.md#topic-take-or-delete-data) | You must be signed in. Deleting cannot be undone. |
| [Work with the other Resana products](features.md#topic-other-products) | Each link appears only when that product is connected here. |
| [Review access to career facts](features.md#topic-copilot-permissions) | Sign in to Resana. Only Resana Copilot can request these permissions for Vitrin. |

![Vitrin](../../images/workspace.png)

Vitrin keeps private drafts and shareable versions separate. Review imported facts and check exactly which version a shared link opens.

<a id="topic-write-resume"></a>

## Write a résumé

<p align="center"><img src="../figures/guide-write-resume.svg" alt="Write a résumé" width="496"></p>

You need a Resana account. Decide which language you will write first; the other can follow later.

### Steps

1. Open Résumés, choose New résumé and give it a name.
2. Fill in your details, jobs, education and skills.
3. Dates are a year or a year and month, such as 2022-06.

### Worked example

Mina creates a résumé called Product design. She adds her work at Fieldstone Books starting in April 2023 and describes how she simplified the pickup calendar.

Once Saved appears, reopen Product design. Check that the calendar work sits under Fieldstone Books and the start month is April.

### Check the result

The word Saved appears beside the language switch after each change. If it says Not saved, check your connection and press Try again. If the résumé was changed in another tab, choose which version to keep; the other stays in Versions.

> **Field note**
>
> If a job date won’t save, remove the day and use a two-digit month, such as 2024-03.

### Related API operations and tools

- [`POST /v1/resumes`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=api&item=post+%2Fv1%2Fresumes)
- [`PATCH /v1/resumes/{resume_id}`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=api&item=patch+%2Fv1%2Fresumes%2F%7Bresume_id%7D)
- [`GET /v1/resumes/{resume_id}`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=api&item=get+%2Fv1%2Fresumes%2F%7Bresume_id%7D)
- [`vitrin.create_resume`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=tools&item=write+vitrin.create_resume)
- [`vitrin.edit_resume`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=tools&item=critical+vitrin.edit_resume)

[Interactive chapter](../../explore.html?lang=en#guide/write-resume) · [All features](features.md)

<a id="topic-import-file"></a>

## Read an existing résumé

<p align="center"><img src="../figures/guide-import-file.svg" alt="Read an existing résumé" width="496"></p>

Have a PDF, DOCX, JPG or PNG up to 10 MB, the ZIP that LinkedIn gives you, or the text itself.

### Steps

1. Open Import, choose the kind and press Read.
2. Check every item found, clear the ones that are wrong, and confirm.
3. You can make a résumé from them in the same step.

### Worked example

A two-column PDF places Sam’s summer internship under the wrong employer. Sam selects only the correctly read design role and asks Vitrin to build a résumé from that selection.

Open the new résumé. The design role should be there. Leave the internship in Waiting until the employer is corrected.

### Check the result

Confirmed items appear in My facts and the rest wait under Waiting. If no text is found, the file may be a poor scan; paste the text instead.

> **Field note**
>
> If two columns were read as one job, paste the entries in order, one job at a time, and check the employer beside each date.

### Related API operations and tools

- [`POST /v1/imports`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=api&item=post+%2Fv1%2Fimports)
- [`GET /v1/imports/{import_id}`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=api&item=get+%2Fv1%2Fimports%2F%7Bimport_id%7D)
- [`POST /v1/imports/{import_id}/apply`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=api&item=post+%2Fv1%2Fimports%2F%7Bimport_id%7D%2Fapply)
- [`vitrin.get_import`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=tools&item=read+vitrin.get_import)
- [`vitrin.get_import_status`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=tools&item=read+vitrin.get_import_status)

[Interactive chapter](../../explore.html?lang=en#guide/import-file) · [All features](features.md)

<a id="topic-confirm-facts"></a>

## Keep your facts right

<p align="center"><img src="../figures/guide-confirm-facts.svg" alt="Keep your facts right" width="496"></p>

Facts are your jobs, education, skills and results. The writing assistant uses only confirmed facts and the text of your résumé.

### Steps

1. Open My facts.
2. Add a fact yourself, or confirm and reject what was read from a file.
3. Terms you always translate the same way go into the glossary.

### Worked example

A course certificate appears as two facts for Nika. One says she attended a Python course and the other says she taught it. She confirms attendance and rejects the teaching claim.

Look for the Python course among confirmed facts. Only attendance should be available as evidence for a new draft.

### Check the result

A rejected fact is not used in writing. Deleting a fact does not change the text of any résumé.

> **Field note**
>
> If a corrected job title still looks wrong in a résumé, edit that résumé too. Check its tailored copies separately.

### Related API operations and tools

- [`GET /v1/facts`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=api&item=get+%2Fv1%2Ffacts)
- [`POST /v1/facts/{fact_id}/confirm`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=api&item=post+%2Fv1%2Ffacts%2F%7Bfact_id%7D%2Fconfirm)
- [`POST /v1/facts/{fact_id}/reject`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=api&item=post+%2Fv1%2Ffacts%2F%7Bfact_id%7D%2Freject)
- [`vitrin.list_career_facts`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=tools&item=read+vitrin.list_career_facts)
- [`vitrin.confirm_career_fact`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=tools&item=critical+vitrin.confirm_career_fact)

[Interactive chapter](../../explore.html?lang=en#guide/confirm-facts) · [All features](features.md)

<a id="topic-improve-line"></a>

## Improve a line

<p align="center"><img src="../figures/guide-improve-line.svg" alt="Improve a line" width="496"></p>

Write the line yourself first: what you did and what came of it.

### Steps

1. Under the line, choose Suggest a rewrite.
2. If a number is missing you are asked for it first.
3. Read the suggestion, change it if you like, then accept or reject it.

### Worked example

Leila wants to improve “Helped with support.” Her records show that she wrote 12 troubleshooting articles, so she supplies that number when asked.

Accept a sentence about the 12 articles if it is accurate. Reject a claim that ticket volume fell unless Leila can verify the change.

### Check the result

Nothing changes until you accept. A suggestion with a claim that is not in your facts is not shown. If the assistant is unavailable, your own text stays as it is.

> **Field note**
>
> If a rewrite adds a result you can’t verify, reject it. Describe what you delivered in your own words before trying again.

### Related API operations and tools

- [`POST /v1/ai/rewrite`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=api&item=post+%2Fv1%2Fai%2Frewrite)
- [`POST /v1/suggestions/{suggestion_id}/apply`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=api&item=post+%2Fv1%2Fsuggestions%2F%7Bsuggestion_id%7D%2Fapply)
- [`POST /v1/suggestions/{suggestion_id}/decision`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=api&item=post+%2Fv1%2Fsuggestions%2F%7Bsuggestion_id%7D%2Fdecision)
- [`vitrin.improve_line`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=tools&item=write+vitrin.improve_line)
- [`vitrin.decide_suggestion`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=tools&item=write+vitrin.decide_suggestion)

[Interactive chapter](../../explore.html?lang=en#guide/improve-line) · [All features](features.md)

<a id="topic-check-resume"></a>

## Check a résumé

<p align="center"><img src="../figures/guide-check-resume.svg" alt="Check a résumé" width="496"></p>

The résumé must be saved.

### Steps

1. Open the résumé and choose Check.
2. The score has four parts: contact details, dates, main sections and results.
3. Press a finding to go to its place.

### Worked example

Arman runs Check on his analyst résumé. A finding points to a consulting role with no start date. He checks his contract and adds September 2022.

Run Check on that same résumé again and look for the missing date under the consulting role. A finding about contact details needs its own correction.

### Check the result

Correct the text and check again. The score comes from fixed rules, not from a judgement about you.

> **Field note**
>
> If a finding keeps coming back, open it from the report and check which job it points to. Similar entries may need separate corrections.

### Related API operations and tools

- [`POST /v1/ai/analyze`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=api&item=post+%2Fv1%2Fai%2Fanalyze)
- [`PATCH /v1/resumes/{resume_id}`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=api&item=patch+%2Fv1%2Fresumes%2F%7Bresume_id%7D)
- [`vitrin.analyze_resume`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=tools&item=read+vitrin.analyze_resume)

[Interactive chapter](../../explore.html?lang=en#guide/check-resume) · [All features](features.md)

<a id="topic-match-job"></a>

## Match a job

<p align="center"><img src="../figures/guide-match-job.svg" alt="Match a job" width="496"></p>

You need one résumé and the full text of the job. Links are not read. The free plan has five matches a month.

### Steps

1. Open Match a job, paste the text and start.
2. You see which requirements are covered, which may be and which are missing, and a copy of your résumé made for this job.

### Worked example

An analyst opening asks for SQL and Tableau. Nika has used SQL and Metabase, so she chooses the SQL project for the tailored copy and leaves Tableau out.

Compare the tailored résumé with the original. SQL should have a concrete example in the new copy. Keep Tableau as a gap if the match report flags it.

### Check the result

Accept or reject each suggested sentence. Your main résumé does not change. Add a missing skill to your facts only if you really have it.

> **Field note**
>
> If the match looks unrelated, check that you pasted one complete posting. Remove similar jobs and navigation text copied from the same page.

### Related API operations and tools

- [`POST /v1/ai/tasks/tailor`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=api&item=post+%2Fv1%2Fai%2Ftasks%2Ftailor)
- [`GET /v1/tailorings/{tailoring_id}`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=api&item=get+%2Fv1%2Ftailorings%2F%7Btailoring_id%7D)
- [`GET /v1/resumes/{resume_id}/base`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=api&item=get+%2Fv1%2Fresumes%2F%7Bresume_id%7D%2Fbase)
- [`vitrin.tailor_resume`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=tools&item=write+vitrin.tailor_resume)
- [`vitrin.compare_with_base`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=tools&item=read+vitrin.compare_with_base)

[Interactive chapter](../../explore.html?lang=en#guide/match-job) · [All features](features.md)

<a id="topic-write-letter"></a>

## Write a cover letter

<p align="center"><img src="../figures/guide-write-letter.svg" alt="Write a cover letter" width="496"></p>

You need a résumé and a job: one you matched before, or a new text.

### Steps

1. Open Cover letters, choose the job, language, tone and length, and press Write.
2. Edit the text, then save it or copy it.

### Worked example

Kian selects the Python developer opening at Northline Maps, requests a short English letter and replaces the opening sentence with a detail about his route planner.

Save the letter and reopen it in My letters. Check the employer and the new opening before copying it into an application.

### Check the result

Vitrin sends the letter to nobody. A saved letter stays under My letters, and you can download it as a PDF. Text you have not saved is lost when you leave the page.

> **Field note**
>
> Before editing a letter for a new employer, check the selected posting and résumé. A saved match may still point to your previous application.

### Related API operations and tools

- [`POST /v1/ai/tasks/letter`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=api&item=post+%2Fv1%2Fai%2Ftasks%2Fletter)
- [`PUT /v1/cover-letters/{letter_id}`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=api&item=put+%2Fv1%2Fcover-letters%2F%7Bletter_id%7D)
- [`GET /v1/cover-letters/{letter_id}`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=api&item=get+%2Fv1%2Fcover-letters%2F%7Bletter_id%7D)
- [`vitrin.create_cover_letter`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=tools&item=write+vitrin.create_cover_letter)
- [`vitrin.edit_cover_letter`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=tools&item=critical+vitrin.edit_cover_letter)

[Interactive chapter](../../explore.html?lang=en#guide/write-letter) · [All features](features.md)

<a id="topic-make-file"></a>

## Make a PDF or Word file

<p align="center"><img src="../figures/guide-make-file.svg" alt="Make a PDF or Word file" width="496"></p>

The résumé should have text in the language of the file.

### Steps

1. Open Files, choose the résumé, PDF, Word or plain text, the language and the paper size, then make the file and download it.

### Worked example

A recruiter wants a one-page English PDF on A4. Mina corrects the job title in Product design, then makes a fresh PDF of that résumé.

Open the newest download. Check the title and the bottom of the page. If the skills start on a second page, shorten the summary and generate another PDF.

### Check the result

Each file is a copy of that moment. Make a new one after you change the résumé. A note appears if part of the text cannot be read by machines.

> **Field note**
>
> If a section looks empty in the PDF, open that résumé in the export language and check the section text before creating another file.

### Related API operations and tools

- [`GET /v1/resumes/{resume_id}/preview`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=api&item=get+%2Fv1%2Fresumes%2F%7Bresume_id%7D%2Fpreview)
- [`POST /v1/exports`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=api&item=post+%2Fv1%2Fexports)
- [`GET /v1/exports/{export_id}`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=api&item=get+%2Fv1%2Fexports%2F%7Bexport_id%7D)
- [`vitrin.check_pages`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=tools&item=read+vitrin.check_pages)
- [`vitrin.export_resume`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=tools&item=write+vitrin.export_resume)

[Interactive chapter](../../explore.html?lang=en#guide/make-file) · [All features](features.md)

<a id="topic-share-link"></a>

## Send a link

<p align="center"><img src="../figures/guide-share-link.svg" alt="Send a link" width="496"></p>

Up to three links can be open at once. A link lasts one day, a week or 30 days.

### Steps

1. Choose a résumé and expiry in Share links.
2. Preview the recipient’s copy.
3. Set PDF downloads and contact visibility separately.
4. Enabling downloads alone keeps your email and phone hidden.

### Worked example

Sam wants a mentor to download his résumé without seeing his phone number. He chooses an expiry, enables PDF downloads and keeps contact details hidden.

Check the recipient preview for both phone and email before copying the link. Revoke the link when the mentor finishes reviewing.

### Check the result

Copy the link when you create it. The list shows visits and lets you revoke access. Anyone who already downloaded a copy can keep that copy.

> **Field note**
>
> If a recipient needs a PDF but you want to keep your number private, allow downloads, leave contact details hidden and preview the link.

### Related API operations and tools

- [`GET /v1/resumes/{resume_id}/preview`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=api&item=get+%2Fv1%2Fresumes%2F%7Bresume_id%7D%2Fpreview)
- [`POST /v1/share-links`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=api&item=post+%2Fv1%2Fshare-links)
- [`DELETE /v1/share-links/{link_id}`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=api&item=delete+%2Fv1%2Fshare-links%2F%7Blink_id%7D)
- [`vitrin.create_share_link`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=tools&item=outward+vitrin.create_share_link)
- [`vitrin.revoke_share_link`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=tools&item=outward+vitrin.revoke_share_link)

[Interactive chapter](../../explore.html?lang=en#guide/share-link) · [All features](features.md)

<a id="topic-send-by-email"></a>

## Email a reviewed résumé

<p align="center"><img src="../figures/guide-send-by-email.svg" alt="Email a reviewed résumé" width="496"></p>

Email delivery must be enabled in Core. You can send up to ten messages per day. Recipients can see your contact details on a link valid for 30 days.

### Steps

1. In Share links, open Email.
2. Choose a résumé, enter one address, subject and message, then review the version and PDF setting.
3. If you set a password, give it to the recipient separately.
4. Confirm to send the reviewed version.

### Worked example

Tara has separate résumés for research and design. In the email preview she notices the research résumé is selected for her design application. She goes back and selects the design version.

Read the updated preview and check the address and design résumé together. Only confirm if both match the request. Look in Sent emails before trying a second time.

### Check the result

Check delivery in Sent emails. If sending is disabled, create a share link with your preferred visibility. To stop future access, revoke the emailed link.

> **Field note**
>
> If a newer edit prevents sending, reopen the review and check the new version. After a network interruption, check Sent emails before sending again.

### Related API operations and tools

- [`POST /v1/sendings/draft`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=api&item=post+%2Fv1%2Fsendings%2Fdraft)
- [`POST /v1/sendings`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=api&item=post+%2Fv1%2Fsendings)
- [`GET /v1/sendings`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=api&item=get+%2Fv1%2Fsendings)
- [`vitrin.preview_resume_email`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=tools&item=read+vitrin.preview_resume_email)
- [`vitrin.list_sent_resumes`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=tools&item=read+vitrin.list_sent_resumes)

[Interactive chapter](../../explore.html?lang=en#guide/send-by-email) · [All features](features.md)

<a id="topic-publish-page"></a>

## Publish your page

<p align="center"><img src="../figures/guide-publish-page.svg" alt="Publish your page" width="496"></p>

Choose an address of 3 to 30 English letters, numbers or hyphens, and the résumé to show.

### Steps

1. Open My page, choose who can see it, save and publish.
2. Turn on messages to hear from visitors.
3. Badges start private.
4. In Badges, choose the credentials to show and save before moving to the next page.
5. Each save affects only the visible list.
6. If a credential changes, reload and check it again.

### Worked example

Before publishing her portfolio, Mina selects her design credential and leaves a language credential private. She saves the selection before browsing the next page of badges.

Return to the first page of badges and check that only the design credential is selected. Open the published page to verify what a visitor can see.

### Check the result

Email and phone are never on the page. Later changes to the résumé appear after you publish again. Close the page at any time.

> **Field note**
>
> If an older page still appears after editing, check which résumé is linked and publish the reviewed version again.

### Related API operations and tools

- [`GET /v1/pages/badges`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=api&item=get+%2Fv1%2Fpages%2Fbadges)
- [`PATCH /v1/pages/badges`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=api&item=patch+%2Fv1%2Fpages%2Fbadges)
- [`POST /v1/pages/publish`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=api&item=post+%2Fv1%2Fpages%2Fpublish)
- [`vitrin.list_badges`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=tools&item=read+vitrin.list_badges)
- [`vitrin.show_badges`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=tools&item=outward+vitrin.show_badges)

[Interactive chapter](../../explore.html?lang=en#guide/publish-page) · [All features](features.md)

<a id="topic-take-or-delete-data"></a>

## Take or delete your data

<p align="center"><img src="../figures/guide-take-or-delete-data.svg" alt="Take or delete your data" width="496"></p>

You must be signed in. Deleting cannot be undone.

### Steps

1. Open My account.
2. Download everything Vitrin keeps about you as one JSON file, or delete it all.

### Worked example

Arman puts his English sales résumé in the trash by mistake. He still needs his other résumés and facts, so he opens the trash while the 30-day recovery period is active.

Restore the sales résumé and check it in the active list. If Arman wants a backup of everything, download the account export separately.

### Check the result

Deleting closes your links and page and removes your résumés, facts and files. Your Resana account stays. One deleted résumé can be restored from the trash for 30 days.

> **Field note**
>
> To remove a single outdated résumé, move only that résumé to the trash. The account deletion option also removes your other work.

### Related API operations and tools

- [`GET /v1/resumes`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=api&item=get+%2Fv1%2Fresumes)
- [`POST /v1/resumes/{resume_id}/undelete`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=api&item=post+%2Fv1%2Fresumes%2F%7Bresume_id%7D%2Fundelete)
- [`GET /v1/me/export`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=api&item=get+%2Fv1%2Fme%2Fexport)
- [`vitrin.list_resumes`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=tools&item=read+vitrin.list_resumes)
- [`vitrin.undelete_resume`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=tools&item=write+vitrin.undelete_resume)

[Interactive chapter](../../explore.html?lang=en#guide/take-or-delete-data) · [All features](features.md)

<a id="topic-other-products"></a>

## Work with the other Resana products

<p align="center"><img src="../figures/guide-other-products.svg" alt="Work with the other Resana products" width="496"></p>

Each link appears only when that product is connected here.

### Steps

1. From a job in Jaryan, open Match a job: the job is already filled in.
2. In My facts, add the skills of a step you finished in Masir.
3. In Files, choose Send to Jooya beside a PDF or Word file.
4. Under My page, choose which credentials from Tik and Tavan are shown.

### Worked example

Kian has two PDF files in Files. He chooses the one made for Python roles and opens Send to Jooya, where he reviews the handoff.

Check the file again in Jooya before accepting it. Keeping this file in Jooya still leaves the decision to apply for a job to Kian.

### Check the result

Nothing is added, sent or shown without your click. Jooya asks you again before it keeps the file. Practice interviews from Tajrobe never appear in Vitrin.

> **Field note**
>
> If the file hasn’t appeared in Jooya, open the handoff and finish the import there. Check the file name before confirming.

### Related API operations and tools

- [`GET /v1/exports`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=api&item=get+%2Fv1%2Fexports)
- [`GET /v1/exports/{export_id}`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=api&item=get+%2Fv1%2Fexports%2F%7Bexport_id%7D)
- [`POST /v1/exports/{export_id}/handoff`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=api&item=post+%2Fv1%2Fexports%2F%7Bexport_id%7D%2Fhandoff)
- [`vitrin.list_exports`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=tools&item=read+vitrin.list_exports)
- [`vitrin.hand_over_export`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=tools&item=outward+vitrin.hand_over_export)

[Interactive chapter](../../explore.html?lang=en#guide/other-products) · [All features](features.md)

<a id="topic-copilot-permissions"></a>

## Review access to career facts

<p align="center"><img src="../figures/guide-copilot-permissions.svg" alt="Review access to career facts" width="496"></p>

Sign in to Resana. Only Resana Copilot can request these permissions for Vitrin.

### Steps

1. Choose whether Copilot may read facts, propose changes or read résumé text for an import.
2. Before approving a change, check the exact wording.
3. Confirm one pending fact at a time.

### Worked example

Copilot asks to confirm a fact saying Tara mentored three designers. She corrects the count to two in Vitrin while the request is still open.

Leave the old wording unapproved. Have Copilot read the fact again and approve only a fresh request that names two designers.

### Check the result

If the fact changes, read it again and make a new decision. Upload files and choose which imports to apply in Vitrin. Revoke access in your Resana account.

> **Field note**
>
> If a fact changed while you were reviewing it, dismiss the old proposal and ask Copilot to show the current wording before you decide.

### Related API operations and tools

- [`GET /v1/facts`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=api&item=get+%2Fv1%2Ffacts)
- [`PATCH /v1/facts/{fact_id}`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=api&item=patch+%2Fv1%2Ffacts%2F%7Bfact_id%7D)
- [`POST /v1/facts/{fact_id}/confirm`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=api&item=post+%2Fv1%2Ffacts%2F%7Bfact_id%7D%2Fconfirm)
- [`vitrin.list_career_facts`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=tools&item=read+vitrin.list_career_facts)
- [`vitrin.confirm_career_fact`](../../../apps/web/public/reference/index.html?lang=en&product=vitrin&section=tools&item=critical+vitrin.confirm_career_fact)

[Interactive chapter](../../explore.html?lang=en#guide/copilot-permissions) · [All features](features.md)

[Introduction](index.md) · **Features** · [AI agents](agents.md) · [Interfaces](interfaces.md) · [Deployment](deployment.md)
