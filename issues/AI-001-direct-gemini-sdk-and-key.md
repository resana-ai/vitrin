# Service Holds Direct Gemini API Key and Directly Calls External Provider Endpoints

**Severity:** Critical
**Area:** AI
**SAI reference:** SAI-01
**Evidence:**
- [apps/ai/pyproject.toml#L13](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/apps/ai/pyproject.toml#L13): `"google-genai>=2.29.0"` dependency
- [apps/ai/src/vitrin_ai/config.py#L10](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/apps/ai/src/vitrin_ai/config.py#L10): `cls._instance.api_key = os.getenv("GEMINI_API_KEY", "")`
- [apps/ai/src/vitrin_ai/pipeline/rewriter.py#L60](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/apps/ai/src/vitrin_ai/pipeline/rewriter.py#L60): `client = genai.Client(api_key=config.api_key)`
- [apps/ai/src/vitrin_ai/pipeline/translator.py#L71](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/apps/ai/src/vitrin_ai/pipeline/translator.py#L71): `client = genai.Client(api_key=config.api_key)`
- [apps/ai/src/vitrin_ai/pipeline/job_matcher.py#L50](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/apps/ai/src/vitrin_ai/pipeline/job_matcher.py#L50): `client = genai.Client(api_key=config.api_key)`
- [apps/ai/src/vitrin_ai/pipeline/cover_letter.py#L31](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/apps/ai/src/vitrin_ai/pipeline/cover_letter.py#L31): `client = genai.Client(api_key=config.api_key)`
- [apps/ai/src/vitrin_ai/fact_lock/validator.py#L42](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/apps/ai/src/vitrin_ai/fact_lock/validator.py#L42): `client = genai.Client(api_key=config.api_key)`
- [apps/api/src/vitrin_api/api/v1/ai.py#L176-L185](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/apps/api/src/vitrin_api/api/v1/ai.py#L176-L185): `/config` endpoint allowing runtime input of `api_key`
- [apps/web/app/manager/page.tsx#L52](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/apps/web/app/manager/page.tsx#L52): "Google GenAI API Key" form field

**Description:**
**SAI-01 (see shared-ai-architecture.md §8):** The Vitrin service holds and expects direct third-party model credentials (`GEMINI_API_KEY`) and directly invokes Google Generative AI endpoints via the `google-genai` SDK across multiple pipeline modules. Furthermore, `vitrin-api` exposes dynamic GET/POST `/v1/ai/config` routes allowing callers to query and overwrite the Google GenAI API key in memory, and `vitrin-web` renders an administrative form prompting users for a Google GenAI key.

**Impact:**
Violates Resana core architecture and security isolation. Exposes individual products to vendor key leakage, circumvents the shared LiteLLM gateway, bypasses centralized quota tracking and rate limiting, and will fail in production environments under Iran internet filtering where direct Google APIs are unreachable.

**Remediation:**
Remove `google-genai` from `apps/ai/pyproject.toml`. Remove all references to `GEMINI_API_KEY` and deprecate `/v1/ai/config` credential inputs. Instantiate an OpenAI-compatible client with `LITELLM_BASE_URL` / `LITELLM_API_KEY` and call `chat-default` or `chat-fast` through the shared LiteLLM gateway.

**Related:**
- [docs/rules/shared-ai-architecture.md §1, §4, §8](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/docs/rules/shared-ai-architecture.md)
- [AI-002](AI-002-hardcoded-vendor-models.md)
- [AI-003](AI-003-missing-litellm-client-and-env-vars.md)
