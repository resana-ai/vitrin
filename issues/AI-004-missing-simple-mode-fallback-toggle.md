# Lacks Standard AI_SIMPLE_FALLBACK Controlled Graceful Degradation

**Severity:** Medium
**Area:** AI
**SAI reference:** SAI-04
**Evidence:**
- [apps/ai/src/vitrin_ai/pipeline/rewriter.py#L47-L58](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/apps/ai/src/vitrin_ai/pipeline/rewriter.py#L47-L58): Fallback executes only if `not config.api_key`
- [apps/ai/src/vitrin_ai/pipeline/rewriter.py#L92-L96](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/apps/ai/src/vitrin_ai/pipeline/rewriter.py#L92-L96): Blanket `except Exception:` returning original text without telemetry or flag checks
- [apps/ai/src/vitrin_ai/pipeline/translator.py#L68-L70](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/apps/ai/src/vitrin_ai/pipeline/translator.py#L68-L70): Fallback triggered only when API key is missing
- [apps/ai/src/vitrin_ai/pipeline/translator.py#L108-L111](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/apps/ai/src/vitrin_ai/pipeline/translator.py#L108-L111): Unmonitored catch block invoking `_fallback_translate`

**Description:**
**SAI-04 (see shared-ai-architecture.md §8):** The shared AI architecture mandates a documented, deterministic simple-mode fallback path toggled via the `AI_SIMPLE_FALLBACK` environment variable for when the shared LiteLLM gateway is unreachable or degraded. Vitrin currently implements fallback mechanisms in an ad-hoc manner (e.g. checking whether `config.api_key` is empty or catching all exceptions silently), with no standardized toggle, structured metrics, or clear degradation guarantees.

**Impact:**
During upstream network congestion or LiteLLM gateway maintenance, services cannot be systematically placed into simple/offline fallback mode. Unhandled gateway errors risk dropping background task execution silently or hanging worker loops.

**Remediation:**
Introduce an explicit `AI_SIMPLE_FALLBACK: bool = True` setting. When `AI_SIMPLE_FALLBACK` is enabled or when LiteLLM returns connection/timeout errors, cleanly divert requests to the rule-based dictionary translator, heuristic regex matcher, and deterministic bullet formatter. Instantiate an OpenAI-compatible client with `LITELLM_BASE_URL` / `LITELLM_API_KEY` and call `chat-default`, wrapping calls with structured fallback handling when LiteLLM is down.

**Related:**
- [docs/rules/shared-ai-architecture.md §4, §5, §8](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/docs/rules/shared-ai-architecture.md)
- [AI-001](AI-001-direct-gemini-sdk-and-key.md)
- [AI-003](AI-003-missing-litellm-client-and-env-vars.md)
