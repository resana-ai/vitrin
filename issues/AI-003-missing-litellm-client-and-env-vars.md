# Missing LiteLLM OpenAI-Compatible Client and Standard Environment Variables

**Severity:** High
**Area:** AI
**SAI reference:** SAI-01
**Evidence:**
- [apps/ai/src/vitrin_ai/config.py#L1-L22](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/apps/ai/src/vitrin_ai/config.py#L1-L22): Configuration class only tracks `api_key` and `model`
- [compose.yaml#L31-L42](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/compose.yaml#L31-L42): `ai` service definition passes only `DATABASE_URL`, `VALKEY_URL`, `KAFKA_BOOTSTRAP_SERVERS`
- [deploy/helm/vitrin/templates/configmap.yaml#L7-L13](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/deploy/helm/vitrin/templates/configmap.yaml#L7-L13): ConfigMap lacks `LITELLM_*` environment keys

**Description:**
**SAI-01 (see shared-ai-architecture.md §8):** Vitrin fails to consume or configure the required standard LiteLLM environment variables mandated by Resana shared AI architecture (`LITELLM_BASE_URL`, `LITELLM_API_KEY`, `LITELLM_TIMEOUT_SECONDS`, `LITELLM_MAX_RETRIES`, `AI_SIMPLE_FALLBACK`). There is no client configured in the codebase (e.g., standard `openai.AsyncOpenAI` or `httpx.AsyncClient`) communicating with the shared LiteLLM gateway.

**Impact:**
Vitrin cannot authenticate with or route AI traffic through the platform's central LiteLLM substrate. Quota attribution, rate limiting, and centralized monitoring are completely non-functional.

**Remediation:**
Declare `LITELLM_BASE_URL`, `LITELLM_API_KEY`, `LITELLM_TIMEOUT_SECONDS`, `LITELLM_MAX_RETRIES`, and `AI_SIMPLE_FALLBACK` in `apps/ai/src/vitrin_ai/config.py` using `pydantic-settings`. Instantiate an OpenAI-compatible client with `LITELLM_BASE_URL` / `LITELLM_API_KEY` and call `chat-default` for text tasks and `chat-fast` for low-latency transformations.

**Related:**
- [docs/rules/shared-ai-architecture.md §4, §5](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/docs/rules/shared-ai-architecture.md)
- [AI-001](AI-001-direct-gemini-sdk-and-key.md)
- [AI-002](AI-002-hardcoded-vendor-models.md)
