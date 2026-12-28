# ویترین · رابط‌ها

[معرفی](index.md) · [امکانات](features.md) · [دستیار و عامل‌ها](agents.md) · **رابط‌ها** · [راه‌اندازی](deployment.md) · [English](../en/interfaces.md)

آگهی جریان را با نسخهٔ منتخب بسنجید. جویا می‌تواند از همان نسخه برای درخواست بازبینی‌شده استفاده کند. پیش از افزودن دستاوردهای مسیر، سابقهٔ انجام آن‌ها را ببینید.

<p align="center"><img src="../figures/connections.svg" alt="اتصال و تبادل رویداد" width="496"></p>

برای هر درخواست از نشانی سرویس همان محیط و توکن مختص مخاطب آن استفاده کنید. الگوی مسیر را با شناسهٔ پروندهٔ مجاز پر کنید. روش، پارامترها و پاسخ را در مرجع تعاملی بخوانید.

[مرجع تعاملی](../../../apps/web/public/reference/index.html) · [اتصال‌ها](../../explore.html?lang=fa#connections) · [فیلتر ابزارها](../../explore.html?lang=fa#tools)

## دامنه‌های دسترسی

خط تیره یعنی این ویژگی در شرح عمومی آن دامنه ثبت نشده است. مجوز مؤثر را در نشست جاری بررسی کنید.

| دامنه | کاربرد | دستیار | فقط کارکنان |
| --- | --- | --- | --- |
| `vitrin.resumes:read` | دیدن رزومه‌های شما | بله | — |
| `vitrin.resumes:write` | ساختن و ویرایش رزومه | بله | — |
| `vitrin.facts:read` | دیدن سوابق شما | بله | — |
| `vitrin.facts:write` | اضافه کردن و تأیید سوابق | بله | — |
| `vitrin.imports:write` | وارد کردن رزومهٔ قبلی | بله | — |
| `vitrin.exports:write` | ساختن فایل PDF، Word یا متن از رزومه | بله | — |
| `vitrin.letters:write` | نوشتن پیش‌نویس نامه | بله | — |
| `vitrin.pages:read` | دیدن صفحهٔ شما | بله | — |
| `vitrin.pages:write` | ویرایش و انتشار صفحه | بله | — |
| `vitrin.shares:write` | ساختن و بستن لینک رزومه | بله | — |
| `vitrin.ops:read` | دیدن درخواست‌های پشتیبانی | — | بله |
| `vitrin.ops:write` | متوقف کردن صفحه و جواب دادن به پشتیبانی | — | بله |

## ابزارهای MCP

<p align="center"><img src="../figures/tools.svg" alt="گردش کار و ابزارها" width="496"></p>

ردیف‌ها کلاس هر ابزار را نشان می‌دهند. برای هر تغییر ابتدا سیاست همان ابزار و مراحل تأیید را بخوانید.

| ابزار | نوع | نیاز به فعال‌سازی در مرجع |
| --- | --- | --- |
| `vitrin.add_career_fact` | `critical` | خیر |
| `vitrin.add_glossary_term` | `critical` | خیر |
| `vitrin.confirm_career_fact` | `critical` | خیر |
| `vitrin.edit_career_fact` | `critical` | خیر |
| `vitrin.edit_cover_letter` | `critical` | خیر |
| `vitrin.edit_resume` | `critical` | خیر |
| `vitrin.import_resume_text` | `critical` | خیر |
| `vitrin.use_share_comment` | `critical` | خیر |
| `vitrin.ask_support` | `outward` | خیر |
| `vitrin.create_share_link` | `outward` | خیر |
| `vitrin.hand_over_export` | `outward` | خیر |
| `vitrin.publish_page` | `outward` | خیر |
| `vitrin.revoke_share_link` | `outward` | خیر |
| `vitrin.send_resume` | `outward` | خیر |
| `vitrin.set_up_page` | `outward` | خیر |
| `vitrin.show_badges` | `outward` | خیر |
| `vitrin.unpublish_page` | `outward` | خیر |
| `vitrin.update_share_link` | `outward` | خیر |
| `vitrin.analyze_resume` | `read` | خیر |
| `vitrin.check_pages` | `read` | خیر |
| `vitrin.compare_with_base` | `read` | خیر |
| `vitrin.get_cover_letter` | `read` | خیر |
| `vitrin.get_export` | `read` | خیر |
| `vitrin.get_import` | `read` | خیر |
| `vitrin.get_import_status` | `read` | خیر |
| `vitrin.get_job_opening` | `read` | خیر |
| `vitrin.get_page_visits` | `read` | خیر |
| `vitrin.get_public_page` | `read` | خیر |
| `vitrin.get_resume` | `read` | خیر |
| `vitrin.get_resume_version` | `read` | خیر |
| `vitrin.get_running_work` | `read` | خیر |
| `vitrin.get_tailoring` | `read` | خیر |
| `vitrin.get_vitrin_limits` | `read` | خیر |
| `vitrin.list_badges` | `read` | خیر |
| `vitrin.list_career_facts` | `read` | خیر |
| `vitrin.list_cover_letters` | `read` | خیر |
| `vitrin.list_exports` | `read` | خیر |
| `vitrin.list_glossary` | `read` | خیر |
| `vitrin.list_imports` | `read` | خیر |
| `vitrin.list_milestones` | `read` | خیر |
| `vitrin.list_page_messages` | `read` | خیر |
| `vitrin.list_photos` | `read` | خیر |
| `vitrin.list_resume_versions` | `read` | خیر |
| `vitrin.list_resumes` | `read` | خیر |
| `vitrin.list_running_work` | `read` | خیر |
| `vitrin.list_sent_resumes` | `read` | خیر |
| `vitrin.list_share_comments` | `read` | خیر |
| `vitrin.list_share_links` | `read` | خیر |
| `vitrin.list_suggestions` | `read` | خیر |
| `vitrin.list_support_requests` | `read` | خیر |
| `vitrin.list_tailorings` | `read` | خیر |
| `vitrin.open_vitrin_page` | `read` | خیر |
| `vitrin.preview_resume_email` | `read` | خیر |
| `vitrin.search_records` | `read` | خیر |
| `vitrin.suggest_next_steps` | `read` | خیر |
| `vitrin.suggest_one_page_fit` | `read` | خیر |
| `vitrin.translate_text` | `read` | خیر |
| `vitrin.arrange_resume` | `write` | خیر |
| `vitrin.cancel_running_work` | `write` | خیر |
| `vitrin.close_share_comment` | `write` | خیر |
| `vitrin.create_cover_letter` | `write` | خیر |
| `vitrin.create_resume` | `write` | خیر |
| `vitrin.decide_suggestion` | `write` | خیر |
| `vitrin.design_resume` | `write` | خیر |
| `vitrin.duplicate_resume` | `write` | خیر |
| `vitrin.export_resume` | `write` | خیر |
| `vitrin.improve_line` | `write` | خیر |
| `vitrin.mark_page_message` | `write` | خیر |
| `vitrin.put_away_step` | `write` | خیر |
| `vitrin.rename_resume` | `write` | خیر |
| `vitrin.restart_running_work` | `write` | خیر |
| `vitrin.restore_resume_version` | `write` | خیر |
| `vitrin.start_resume_from_story` | `write` | خیر |
| `vitrin.tailor_resume` | `write` | خیر |
| `vitrin.take_from_base` | `write` | خیر |
| `vitrin.undelete_resume` | `write` | خیر |

## رویدادها

| مسیر | نام‌های ثبت‌شده |
| --- | --- |
| انتشار | `vitrin.resume.created`, `vitrin.resume.exported`, `vitrin.page.published`, `vitrin.page.unpublished` |
| مصرف | `core.dsr.requested`, `core.user.deleted`, `core.consent.revoked`, `core.entitlement.changed`, `tik.credential.issued`, `tik.credential.revoked`, `tavan.badge.issued`, `tavan.badge.revoked`, `masir.milestone.completed` |
| وب‌هوک | — |

پیش از تکرار تحویل، شناسهٔ رویداد و وضعیت مقصد را با هم ببینید. مشخصات یک رویداد به معنای وجود اتصال فعال در محیط شما نیست.

## عملیات HTTP

| روش | مسیر | عنوان در قرارداد |
| --- | --- | --- |
| `GET` | `/healthz` | Livez |
| `GET` | `/livez` | Livez |
| `GET` | `/readyz` | Readyz |
| `POST` | `/v1/ai/analyze` | Analyze Resume |
| `GET` | `/v1/ai/config` | Get Config |
| `POST` | `/v1/ai/resume-build` | Resume Build |
| `POST` | `/v1/ai/rewrite` | Rewrite Bullet |
| `POST` | `/v1/ai/tailor` | Tailor Resume |
| `GET` | `/v1/ai/tasks` | List Tasks |
| `POST` | `/v1/ai/tasks/letter` | Start Letter |
| `POST` | `/v1/ai/tasks/story` | Start Story |
| `POST` | `/v1/ai/tasks/tailor` | Start Tailoring |
| `DELETE` | `/v1/ai/tasks/{work_id}` | Forget Task |
| `GET` | `/v1/ai/tasks/{work_id}` | Get Task |
| `POST` | `/v1/ai/tasks/{work_id}/again` | Start Again |
| `POST` | `/v1/ai/tasks/{work_id}/cancel` | Cancel Task |
| `POST` | `/v1/ai/tasks/{work_id}/keep-story` | Keep Story |
| `POST` | `/v1/ai/tasks/{work_id}/manual-letter` | Manual Letter |
| `POST` | `/v1/ai/translate` | Translate Text |
| `GET` | `/v1/cover-letters` | List Cover Letters |
| `POST` | `/v1/cover-letters` | Create Cover Letter |
| `POST` | `/v1/cover-letters/search` | Find Letters |
| `DELETE` | `/v1/cover-letters/{letter_id}` | Delete Cover Letter |
| `GET` | `/v1/cover-letters/{letter_id}` | Get Cover Letter |
| `PUT` | `/v1/cover-letters/{letter_id}` | Edit Cover Letter |
| `GET` | `/v1/cover-letters/{letter_id}/file` | Letter File |
| `GET` | `/v1/exports` | List Exports |
| `POST` | `/v1/exports` | Create Export |
| `POST` | `/v1/exports/search` | Find Exports |
| `GET` | `/v1/exports/{export_id}` | Get Export |
| `POST` | `/v1/exports/{export_id}/handoff` | Hand Over |
| `GET` | `/v1/facts` | List Facts |
| `POST` | `/v1/facts` | Create Fact |
| `POST` | `/v1/facts/bulk-confirm` | Bulk Confirm |
| `POST` | `/v1/facts/search` | Find Facts |
| `DELETE` | `/v1/facts/{fact_id}` | Delete Fact |
| `PATCH` | `/v1/facts/{fact_id}` | Change Fact |
| `POST` | `/v1/facts/{fact_id}/confirm` | Confirm Fact |
| `POST` | `/v1/facts/{fact_id}/reject` | Reject Fact |
| `GET` | `/v1/glossary` | List Terms |
| `POST` | `/v1/glossary` | Add Term |
| `DELETE` | `/v1/glossary/{term_id}` | Delete Term |
| `GET` | `/v1/imports` | List Imports |
| `POST` | `/v1/imports` | Create Import |
| `POST` | `/v1/imports/search` | Find Imports |
| `DELETE` | `/v1/imports/{import_id}` | Discard Import |
| `GET` | `/v1/imports/{import_id}` | Get Import |
| `POST` | `/v1/imports/{import_id}/apply` | Apply Import |
| `POST` | `/v1/imports/{import_id}/retry` | Retry Import |
| `GET` | `/v1/jobs/{job_id}` | Get Job |
| `GET` | `/v1/me` | Get Me |
| `DELETE` | `/v1/me/data` | Delete My Data |
| `GET` | `/v1/me/entitlements` | Entitlements |
| `GET` | `/v1/me/export` | Export My Data |
| `GET` | `/v1/milestones` | List Milestones |
| `DELETE` | `/v1/milestones/{milestone_id}` | Put Away |
| `POST` | `/v1/milestones/{milestone_id}/facts` | Add As Facts |
| `GET` | `/v1/next-steps` | List Next Steps |
| `POST` | `/v1/next-steps/put-away` | Put Step Away |
| `GET` | `/v1/ops/pages` | Suspended Pages |
| `POST` | `/v1/ops/pages/{page_id}/restore` | Restore Page |
| `POST` | `/v1/ops/pages/{page_id}/suspend` | Suspend Page |
| `GET` | `/v1/ops/reports` | Page Reports |
| `POST` | `/v1/ops/reports/{report_id}/close` | Close Report |
| `GET` | `/v1/ops/tickets` | All Tickets |
| `POST` | `/v1/ops/tickets/{ticket_id}/answer` | Answer Ticket |
| `GET` | `/v1/pages` | Get Page |
| `PUT` | `/v1/pages` | Upsert Page |
| `GET` | `/v1/pages/badges` | List Badges |
| `PATCH` | `/v1/pages/badges` | Update Badge Page |
| `PUT` | `/v1/pages/badges` | Show Badges |
| `GET` | `/v1/pages/messages` | List Messages |
| `PATCH` | `/v1/pages/messages/{message_id}` | Mark Message |
| `POST` | `/v1/pages/publish` | Toggle Publish |
| `GET` | `/v1/pages/stats` | Page Stats |
| `GET` | `/v1/partners` | List Partners |
| `GET` | `/v1/photos` | List Photos |
| `POST` | `/v1/photos` | Add Photo |
| `DELETE` | `/v1/photos/{photo_id}` | Delete Photo |
| `GET` | `/v1/photos/{photo_id}` | Get Photo |
| `GET` | `/v1/public/pages/{username}` | Get Public Page |
| `POST` | `/v1/public/pages/{username}/challenge` | Get Challenge |
| `POST` | `/v1/public/pages/{username}/contact` | Submit Contact Message |
| `POST` | `/v1/public/pages/{username}/reports` | Report Page |
| `POST` | `/v1/public/pages/{username}/visits` | Count Visit |
| `GET` | `/v1/public/share/{token}` | Open Share Link |
| `GET` | `/v1/public/share/{token}/card` | Share Card |
| `GET` | `/v1/public/share/{token}/challenge` | Comment Challenge |
| `POST` | `/v1/public/share/{token}/comments` | Leave Comment |
| `GET` | `/v1/public/share/{token}/download` | Download Shared |
| `GET` | `/v1/public/share/{token}/pages` | Shared Pages |
| `POST` | `/v1/public/share/{token}/unlock` | Unlock Share Link |
| `GET` | `/v1/resumes` | List Resumes |
| `POST` | `/v1/resumes` | Create Resume |
| `POST` | `/v1/resumes/read` | Read File |
| `DELETE` | `/v1/resumes/{resume_id}` | Delete Resume |
| `GET` | `/v1/resumes/{resume_id}` | Get Resume |
| `PATCH` | `/v1/resumes/{resume_id}` | Patch Resume |
| `GET` | `/v1/resumes/{resume_id}/base` | Compare With Base |
| `POST` | `/v1/resumes/{resume_id}/base` | Take From Base |
| `POST` | `/v1/resumes/{resume_id}/duplicate` | Duplicate Resume |
| `POST` | `/v1/resumes/{resume_id}/fit` | Fit Resume |
| `GET` | `/v1/resumes/{resume_id}/preview` | Preview Resume |
| `PUT` | `/v1/resumes/{resume_id}/title` | Rename Resume |
| `POST` | `/v1/resumes/{resume_id}/undelete` | Undelete Resume |
| `GET` | `/v1/resumes/{resume_id}/versions` | List Versions |
| `GET` | `/v1/resumes/{resume_id}/versions/{version_id}` | Get Version |
| `GET` | `/v1/sendings` | List Sendings |
| `POST` | `/v1/sendings` | Send |
| `POST` | `/v1/sendings/draft` | Draft |
| `GET` | `/v1/share-comments` | List Comments |
| `POST` | `/v1/share-comments/{comment_id}/accept` | Accept Comment |
| `POST` | `/v1/share-comments/{comment_id}/close` | Close Comment |
| `GET` | `/v1/share-links` | List Share Links |
| `POST` | `/v1/share-links` | Create Share Link |
| `POST` | `/v1/share-links/search` | Find Shares |
| `DELETE` | `/v1/share-links/{link_id}` | Revoke Share Link |
| `GET` | `/v1/share-links/{link_id}` | Get Share Link |
| `PATCH` | `/v1/share-links/{link_id}` | Change Share Link |
| `GET` | `/v1/suggestions` | List Suggestions |
| `POST` | `/v1/suggestions/{suggestion_id}/apply` | Apply Suggestion |
| `POST` | `/v1/suggestions/{suggestion_id}/decision` | Decide |
| `GET` | `/v1/support/tickets` | My Tickets |
| `POST` | `/v1/support/tickets` | Create Ticket |
| `GET` | `/v1/tailorings` | List Tailorings |
| `GET` | `/v1/tailorings/{tailoring_id}` | Get Tailoring |
| `POST` | `/v1/tailorings/{tailoring_id}/confirm-skills` | Confirm Skills |
| `GET` | `/v1/tasks/{task_id}` | Get Task |

[معرفی](index.md) · [امکانات](features.md) · [دستیار و عامل‌ها](agents.md) · **رابط‌ها** · [راه‌اندازی](deployment.md)
