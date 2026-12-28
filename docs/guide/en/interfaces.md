# Vitrin · Interfaces

[Introduction](index.md) · [Features](features.md) · [AI agents](agents.md) · **Interfaces** · [Deployment](deployment.md) · [فارسی](../fa/interfaces.md)

Compare a Jaryan posting with the selected version. Jooya can reuse that version for a reviewed application. Check completed Masir work before adding it to career facts.

<p align="center"><img src="../figures/connections.svg" alt="Service handoff and event delivery" width="496"></p>

Use the service base URL and audience-bound token for the target environment. Substitute identifiers from an authorized record. Inspect parameters, request fields and response types in the interactive reference before sending a request.

[Interactive reference](../../../apps/web/public/reference/index.html) · [Connections](../../explore.html?lang=en#connections) · [Filter tools](../../explore.html?lang=en#tools)

## Declared scopes

A dash means the public entry does not assert that flag. Verify effective permissions for the current session.

| Scope | Purpose | Assistant | Staff only |
| --- | --- | --- | --- |
| `vitrin.resumes:read` | Read your résumés | Yes | — |
| `vitrin.resumes:write` | Create and edit your résumés | Yes | — |
| `vitrin.facts:read` | Read your career facts | Yes | — |
| `vitrin.facts:write` | Add and confirm your career facts | Yes | — |
| `vitrin.imports:write` | Import an existing résumé | Yes | — |
| `vitrin.exports:write` | Export résumés to PDF, Word or text | Yes | — |
| `vitrin.letters:write` | Draft cover letters | Yes | — |
| `vitrin.pages:read` | Read your public page | Yes | — |
| `vitrin.pages:write` | Edit and publish your page | Yes | — |
| `vitrin.shares:write` | Create and revoke share links | Yes | — |
| `vitrin.ops:read` | See support requests | — | Yes |
| `vitrin.ops:write` | Suspend pages and answer support requests | — | Yes |

## MCP tools

<p align="center"><img src="../figures/tools.svg" alt="Workflow, tools and verification" width="496"></p>

Each row names a tool and its declared class. Read the tool policy and approval steps before a change.

| Tool | Class | Activation indicated in the reference |
| --- | --- | --- |
| `vitrin.add_career_fact` | `critical` | No |
| `vitrin.add_glossary_term` | `critical` | No |
| `vitrin.confirm_career_fact` | `critical` | No |
| `vitrin.edit_career_fact` | `critical` | No |
| `vitrin.edit_cover_letter` | `critical` | No |
| `vitrin.edit_resume` | `critical` | No |
| `vitrin.import_resume_text` | `critical` | No |
| `vitrin.use_share_comment` | `critical` | No |
| `vitrin.ask_support` | `outward` | No |
| `vitrin.create_share_link` | `outward` | No |
| `vitrin.hand_over_export` | `outward` | No |
| `vitrin.publish_page` | `outward` | No |
| `vitrin.revoke_share_link` | `outward` | No |
| `vitrin.send_resume` | `outward` | No |
| `vitrin.set_up_page` | `outward` | No |
| `vitrin.show_badges` | `outward` | No |
| `vitrin.unpublish_page` | `outward` | No |
| `vitrin.update_share_link` | `outward` | No |
| `vitrin.analyze_resume` | `read` | No |
| `vitrin.check_pages` | `read` | No |
| `vitrin.compare_with_base` | `read` | No |
| `vitrin.get_cover_letter` | `read` | No |
| `vitrin.get_export` | `read` | No |
| `vitrin.get_import` | `read` | No |
| `vitrin.get_import_status` | `read` | No |
| `vitrin.get_job_opening` | `read` | No |
| `vitrin.get_page_visits` | `read` | No |
| `vitrin.get_public_page` | `read` | No |
| `vitrin.get_resume` | `read` | No |
| `vitrin.get_resume_version` | `read` | No |
| `vitrin.get_running_work` | `read` | No |
| `vitrin.get_tailoring` | `read` | No |
| `vitrin.get_vitrin_limits` | `read` | No |
| `vitrin.list_badges` | `read` | No |
| `vitrin.list_career_facts` | `read` | No |
| `vitrin.list_cover_letters` | `read` | No |
| `vitrin.list_exports` | `read` | No |
| `vitrin.list_glossary` | `read` | No |
| `vitrin.list_imports` | `read` | No |
| `vitrin.list_milestones` | `read` | No |
| `vitrin.list_page_messages` | `read` | No |
| `vitrin.list_photos` | `read` | No |
| `vitrin.list_resume_versions` | `read` | No |
| `vitrin.list_resumes` | `read` | No |
| `vitrin.list_running_work` | `read` | No |
| `vitrin.list_sent_resumes` | `read` | No |
| `vitrin.list_share_comments` | `read` | No |
| `vitrin.list_share_links` | `read` | No |
| `vitrin.list_suggestions` | `read` | No |
| `vitrin.list_support_requests` | `read` | No |
| `vitrin.list_tailorings` | `read` | No |
| `vitrin.open_vitrin_page` | `read` | No |
| `vitrin.preview_resume_email` | `read` | No |
| `vitrin.search_records` | `read` | No |
| `vitrin.suggest_next_steps` | `read` | No |
| `vitrin.suggest_one_page_fit` | `read` | No |
| `vitrin.translate_text` | `read` | No |
| `vitrin.arrange_resume` | `write` | No |
| `vitrin.cancel_running_work` | `write` | No |
| `vitrin.close_share_comment` | `write` | No |
| `vitrin.create_cover_letter` | `write` | No |
| `vitrin.create_resume` | `write` | No |
| `vitrin.decide_suggestion` | `write` | No |
| `vitrin.design_resume` | `write` | No |
| `vitrin.duplicate_resume` | `write` | No |
| `vitrin.export_resume` | `write` | No |
| `vitrin.improve_line` | `write` | No |
| `vitrin.mark_page_message` | `write` | No |
| `vitrin.put_away_step` | `write` | No |
| `vitrin.rename_resume` | `write` | No |
| `vitrin.restart_running_work` | `write` | No |
| `vitrin.restore_resume_version` | `write` | No |
| `vitrin.start_resume_from_story` | `write` | No |
| `vitrin.tailor_resume` | `write` | No |
| `vitrin.take_from_base` | `write` | No |
| `vitrin.undelete_resume` | `write` | No |

## Events

| Direction | Published contract names |
| --- | --- |
| Publishes | `vitrin.resume.created`, `vitrin.resume.exported`, `vitrin.page.published`, `vitrin.page.unpublished` |
| Consumes | `core.dsr.requested`, `core.user.deleted`, `core.consent.revoked`, `core.entitlement.changed`, `tik.credential.issued`, `tik.credential.revoked`, `tavan.badge.issued`, `tavan.badge.revoked`, `masir.milestone.completed` |
| Webhooks | — |

Match the event identifier to the receiving record before replaying a delivery. Confirm the connection separately for this installation.

## HTTP operations

| Method | Path | Operation |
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

[Introduction](index.md) · [Features](features.md) · [AI agents](agents.md) · **Interfaces** · [Deployment](deployment.md)
