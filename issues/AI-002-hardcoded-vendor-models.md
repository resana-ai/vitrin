# Hardcoded Vendor Model Names Across Backend and Frontend

**Severity:** High
**Area:** AI
**SAI reference:** SAI-02
**Evidence:**
- [apps/ai/src/vitrin_ai/config.py#L11](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/apps/ai/src/vitrin_ai/config.py#L11): `cls._instance.model = "gemini-3.8-flash"`
- [apps/api/src/vitrin_api/api/v1/ai.py#L173](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/apps/api/src/vitrin_api/api/v1/ai.py#L173): `model: str = "gemini-3.8-flash"`
- [apps/api/tests/unit/test_ai_routes.py#L109-L112](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/apps/api/tests/unit/test_ai_routes.py#L109-L112): tests asserting `"gemini-3.8-flash"`
- [apps/web/app/components/AdminSettingsModal.tsx#L13](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/apps/web/app/components/AdminSettingsModal.tsx#L13): `const [model, setModel] = useState("gemini-3.8-flash")`
- [apps/web/app/components/AdminSettingsModal.tsx#L87-L89](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/apps/web/app/components/AdminSettingsModal.tsx#L87-L89): `<option value="gemini-3.8-flash">`, `<option value="gemini-2.5-pro">`, `<option value="gemini-1.5-flash">`
- [apps/web/app/manager/page.tsx#L8](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/apps/web/app/manager/page.tsx#L8): `const [model, setModel] = useState("gemini-3.8-flash")`
- [apps/web/app/manager/page.tsx#L71-L73](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/apps/web/app/manager/page.tsx#L71-L73): dropdown selecting `gemini-3.8-flash`, `gemini-2.5-pro`, `gemini-1.5-pro`
- [specs/002-vitrin-market-readiness/plan.md#L29](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/specs/002-vitrin-market-readiness/plan.md#L29): documentation citing `gemini-3.8-flash`

**Description:**
**SAI-02 (see shared-ai-architecture.md §8):** The codebase hardcodes specific vendor model strings (`gemini-3.8-flash`, `gemini-2.5-pro`, `gemini-1.5-flash`, `gemini-1.5-pro`) across configuration classes, REST schemas, unit test assertions, and frontend selection components.

**Impact:**
Tightly couples the application to Google's proprietary model catalog. Prevents the AI Platform from swapping underlying models, conducting blue/green model upgrades, routing to in-country vLLM/TEI inference backends (Qwen, Dorna-Llama3), or performing centralized fallback routing when Google endpoints experience downtime or latency spikes.

**Remediation:**
Remove all proprietary model names from source code, schemas, and UI selectors. Configure the application to use canonical LiteLLM aliases (`chat-default` for bullet rewriting and cover letters, `chat-fast` for bilingual translation and entity extraction, and `classify` for ATS evaluation). Instantiate an OpenAI-compatible client with `LITELLM_BASE_URL` / `LITELLM_API_KEY` and call `chat-default`.

**Related:**
- [docs/rules/shared-ai-architecture.md §4, §8](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/docs/rules/shared-ai-architecture.md)
- [AI-001](AI-001-direct-gemini-sdk-and-key.md)
- [AI-003](AI-003-missing-litellm-client-and-env-vars.md)
