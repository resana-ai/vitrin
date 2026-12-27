# What an agent can do in Vitrin

Written by `python -m vitrin_api.mcp.actions`; do not edit it by hand. Every route under `/v1` is here, with its tool or the reason why it has none. `read` and `write` act at once, `outward` waits for the person's yes, `critical` waits for it in every case. Deleting is only on the pages.

You can grant Resana Copilot three separate permissions. The grants are personal and unavailable to third-party agents. `vitrin.facts:read` lists your facts, translations and Masir milestones. `vitrin.facts:write` proposes one fact, replacement, confirmation or translation. Editing and confirmation also require read access. `vitrin.imports:write` checks import progress or proposes extracting facts from text. Review each proposed change in Resana. No one can approve for you, even a workspace manager. Revoke access from your Resana account.

A confirmation refers to the exact text, ID and version of one pending fact. A changed record needs a fresh decision. Use Vitrin for files, applying or retrying an import, deleting or rejecting a fact, confirming multiple facts or turning a milestone or a suggested skill into a confirmed fact.

| Action of the pages | Tool | Class |
|---|---|---|
| `GET /facts` | `list_career_facts` | read |
| `GET /glossary` | `list_glossary` | read |
| `GET /milestones` | `list_milestones` | read |
| `GET /imports` | `list_imports` | read |
| `GET /imports/{import_id}` | `get_import` | read |
| `GET /tasks/{task_id}` | `get_import_status` | read |
| `POST /facts` | `add_career_fact` | critical |
| `PATCH /facts/{fact_id}` | `edit_career_fact` | critical |
| `POST /facts/{fact_id}/confirm` | `confirm_career_fact` | critical |
| `POST /glossary` | `add_glossary_term` | critical |
| `POST /imports` | `import_resume_text` | critical |
| `POST /resumes` | `create_resume` | write |
| `PUT /resumes/{resume_id}/title` | `rename_resume` | write |
| `POST /resumes/{resume_id}/duplicate` | `duplicate_resume` | write |
| `POST /resumes/{resume_id}/undelete` | `undelete_resume` | write |
| `GET /resumes/{resume_id}/versions` | `list_resume_versions` | read |
| `GET /resumes/{resume_id}/preview` | `check_pages` | read |
| `POST /resumes/{resume_id}/fit` | `suggest_one_page_fit` | read |
| `POST /resumes/{resume_id}/base` | `take_from_base` | write |
| `GET /photos` | `list_photos` | read |
| `GET /suggestions` | `list_suggestions` | read |
| `POST /suggestions/{suggestion_id}/decision` | `decide_suggestion` | write |
| `POST /ai/translate` | `translate_text` | read |
| `POST /next-steps/put-away` | `put_away_step` | write |
| `GET /jobs/{job_id}` | `get_job_opening` | read |
| `GET /tailorings` | `list_tailorings` | read |
| `GET /tailorings/{tailoring_id}` | `get_tailoring` | read |
| `GET /me/entitlements` | `get_vitrin_limits` | read |
| `GET /cover-letters` | `list_cover_letters` | read |
| `GET /cover-letters/{letter_id}` | `get_cover_letter` | read |
| `PUT /cover-letters/{letter_id}` | `edit_cover_letter` | critical |
| `GET /ai/tasks` | `list_running_work` | read |
| `GET /ai/tasks/{work_id}` | `get_running_work` | read |
| `POST /ai/tasks/{work_id}/cancel` | `cancel_running_work` | write |
| `POST /ai/tasks/{work_id}/again` | `restart_running_work` | write |
| `GET /exports` | `list_exports` | read |
| `GET /exports/{export_id}` | `get_export` | read |
| `POST /exports/{export_id}/handoff` | `hand_over_export` | outward |
| `GET /pages` | `get_public_page` | read |
| `PUT /pages` | `set_up_page` | outward |
| `GET /pages/stats` | `get_page_visits` | read |
| `GET /pages/messages` | `list_page_messages` | read |
| `PATCH /pages/messages/{message_id}` | `mark_page_message` | write |
| `GET /pages/badges` | `list_badges` | read |
| `PUT /pages/badges` | `show_badges` | outward |
| `GET /share-links` | `list_share_links` | read |
| `DELETE /share-links/{link_id}` | `revoke_share_link` | outward |
| `GET /share-comments` | `list_share_comments` | read |
| `POST /share-comments/{comment_id}/close` | `close_share_comment` | write |
| `GET /sendings` | `list_sent_resumes` | read |
| `POST /sendings/draft` | `preview_resume_email` | read |
| `GET /support/tickets` | `list_support_requests` | read |
| `POST /ai/analyze` | `analyze_resume` | read |
| `GET /next-steps` | `suggest_next_steps` | read |
| `GET /resumes/{resume_id}/base` | `compare_with_base` | read |
| `POST /ai/tailor` | `tailor_resume` | write |
| `POST /exports` | `export_resume` | write |
| `POST /pages/publish` | `publish_page` | outward |
| `GET /resumes` | `list_resumes` | read |
| `part of a route above` | `search_records` | read |
| `POST /cover-letters` | `create_cover_letter` | write |
| `POST /share-links` | `create_share_link` | outward |
| `GET /resumes/{resume_id}` | `get_resume` | read |
| `GET /resumes/{resume_id}/versions/{version_id}` | `get_resume_version` | read |
| `PATCH /resumes/{resume_id}` | `edit_resume` | critical |
| `part of a route above` | `arrange_resume` | write |
| `part of a route above` | `design_resume` | write |
| `part of a route above` | `restore_resume_version` | write |
| `POST /ai/rewrite` | `improve_line` | write |
| `POST /ai/tasks/story` | `start_resume_from_story` | write |
| `POST /share-comments/{comment_id}/accept` | `use_share_comment` | critical |
| `PATCH /share-links/{link_id}` | `update_share_link` | outward |
| `part of a route above` | `unpublish_page` | outward |
| `POST /sendings` | `send_resume` | outward |
| `POST /support/tickets` | `ask_support` | outward |
| `DELETE /resumes/{resume_id}` | `open_vitrin_page` | read |
| `DELETE /cover-letters/{letter_id}` | `open_vitrin_page` | read |
| `DELETE /ai/tasks/{work_id}` | `open_vitrin_page` | read |
| `DELETE /photos/{photo_id}` | `open_vitrin_page` | read |
| `DELETE /me/data` | `open_vitrin_page` | read |
| `GET /me/export` | `open_vitrin_page` | read |
| `POST /photos` | `open_vitrin_page` | read |
| `GET /photos/{photo_id}` | `open_vitrin_page` | read |
| `POST /resumes/read` | `open_vitrin_page` | read |
| `GET /cover-letters/{letter_id}/file` | `open_vitrin_page` | read |

| Action without a tool | Reason |
|---|---|
| `DELETE /facts/{fact_id}` | only the person can delete, reject, apply or bulk confirm facts and choose skills on their own pages |
| `DELETE /glossary/{term_id}` | only the person can delete, reject, apply or bulk confirm facts and choose skills on their own pages |
| `DELETE /imports/{import_id}` | only the person can choose files, retry, apply or remove an import on the Import page |
| `DELETE /milestones/{milestone_id}` | only the person can delete, reject, apply or bulk confirm facts and choose skills on their own pages |
| `GET /ai/config` | staff of Resana do this themselves; an agent must not stand in for them |
| `GET /me` | who is signed in; Core tells the agent |
| `GET /ops/pages` | staff of Resana do this themselves; an agent must not stand in for them |
| `GET /ops/reports` | staff of Resana do this themselves; an agent must not stand in for them |
| `GET /ops/tickets` | staff of Resana do this themselves; an agent must not stand in for them |
| `GET /partners` | addresses of other products for the pages' links; nothing a person does |
| `GET /public/pages/{username}` | for readers of a public page or a link, without an account; not something the owner does |
| `GET /public/share/{token}` | for readers of a public page or a link, without an account; not something the owner does |
| `GET /public/share/{token}/card` | for readers of a public page or a link, without an account; not something the owner does |
| `GET /public/share/{token}/challenge` | for readers of a public page or a link, without an account; not something the owner does |
| `GET /public/share/{token}/download` | for readers of a public page or a link, without an account; not something the owner does |
| `GET /public/share/{token}/pages` | for readers of a public page or a link, without an account; not something the owner does |
| `GET /share-links/{link_id}` | list_share_links gives the same |
| `PATCH /pages/badges` | only the person confirms a page of badge choices against its previous selection |
| `POST /ai/resume-build` | start_resume_from_story does the same, and the person reads the draft on its page |
| `POST /ai/tasks/letter` | create_cover_letter does the same at once |
| `POST /ai/tasks/tailor` | tailor_resume does the same at once |
| `POST /ai/tasks/{work_id}/keep-story` | only the person keeps a reviewed résumé draft |
| `POST /ai/tasks/{work_id}/manual-letter` | only the person replaces a stopped letter in their own words |
| `POST /cover-letters/search` | private search through the person's letters |
| `POST /exports/search` | private search for the signed-in person's exported files |
| `POST /facts/bulk-confirm` | only the person can delete, reject, apply or bulk confirm facts and choose skills on their own pages |
| `POST /facts/search` | only the person can delete, reject, apply or bulk confirm facts and choose skills on their own pages |
| `POST /facts/{fact_id}/reject` | only the person can delete, reject, apply or bulk confirm facts and choose skills on their own pages |
| `POST /imports/search` | only the person can choose files, retry, apply or remove an import on the Import page |
| `POST /imports/{import_id}/apply` | only the person can choose files, retry, apply or remove an import on the Import page |
| `POST /imports/{import_id}/retry` | only the person can choose files, retry, apply or remove an import on the Import page |
| `POST /milestones/{milestone_id}/facts` | only the person can delete, reject, apply or bulk confirm facts and choose skills on their own pages |
| `POST /ops/pages/{page_id}/restore` | staff of Resana do this themselves; an agent must not stand in for them |
| `POST /ops/pages/{page_id}/suspend` | staff of Resana do this themselves; an agent must not stand in for them |
| `POST /ops/reports/{report_id}/close` | staff of Resana do this themselves; an agent must not stand in for them |
| `POST /ops/tickets/{ticket_id}/answer` | staff of Resana do this themselves; an agent must not stand in for them |
| `POST /public/pages/{username}/challenge` | for readers of a public page or a link, without an account; not something the owner does |
| `POST /public/pages/{username}/contact` | for readers of a public page or a link, without an account; not something the owner does |
| `POST /public/pages/{username}/reports` | for readers of a public page or a link, without an account; not something the owner does |
| `POST /public/pages/{username}/visits` | for readers of a public page or a link, without an account; not something the owner does |
| `POST /public/share/{token}/comments` | for readers of a public page or a link, without an account; not something the owner does |
| `POST /public/share/{token}/unlock` | for readers of a public page or a link, without an account; not something the owner does |
| `POST /share-links/search` | private search for share purposes and resume titles |
| `POST /suggestions/{suggestion_id}/apply` | only the person applies a reviewed change in the editor |
| `POST /tailorings/{tailoring_id}/confirm-skills` | only the person can delete, reject, apply or bulk confirm facts and choose skills on their own pages |
