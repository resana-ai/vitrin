# Missing prompts/ Directory, Versioned Prompt Files, and Standalone eval.py Harness

**Severity:** High
**Area:** AI
**SAI reference:** SAI-05
**Evidence:**
- Root filesystem: `prompts/` directory does not exist
- [apps/ai/src/vitrin_ai/pipeline/rewriter.py#L62-L77](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/apps/ai/src/vitrin_ai/pipeline/rewriter.py#L62-L77): Prompt template defined as inline Python f-string
- [apps/ai/src/vitrin_ai/pipeline/translator.py#L74-L94](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/apps/ai/src/vitrin_ai/pipeline/translator.py#L74-L94): Prompt template defined as inline Python f-string
- [apps/ai/src/vitrin_ai/pipeline/job_matcher.py#L52-L64](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/apps/ai/src/vitrin_ai/pipeline/job_matcher.py#L52-L64): Prompt template defined as inline Python f-string
- [apps/ai/src/vitrin_ai/pipeline/cover_letter.py#L33-L51](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/apps/ai/src/vitrin_ai/pipeline/cover_letter.py#L33-L51): Prompt template defined as inline Python f-string
- [apps/ai/tests/eval/test_golden_eval.py#L1-L95](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/apps/ai/tests/eval/test_golden_eval.py#L1-L95): Evaluation data and assertions embedded in pytest test file

**Description:**
**SAI-05 (see shared-ai-architecture.md §8):** The handbook (§9.8) and shared AI architecture (§3) mandate that every AI-first service maintain a dedicated root `prompts/` directory containing versioned prompt markdown/yaml files, canonical evaluation datasets (`golden.jsonl`), and a standalone evaluation runner script (`eval.py`). Currently, Vitrin embeds prompt templates directly inside Python class methods as hardcoded f-strings, and tracks evaluation benchmarks solely through pytest unit tests inside `apps/ai/tests/eval/test_golden_eval.py`.

**Impact:**
Prompts cannot be independently audited, version-controlled, or reviewed by domain specialists without modifying application Python code. CI cannot run automated prompt evaluation regressions against LiteLLM aliases across revisions.

**Remediation:**
Create a root `prompts/` directory with task subdirectories (`prompts/rewriter/`, `prompts/translator/`, `prompts/tailor/`, `prompts/cover_letter/`). Store prompt definitions in versioned templates, export test cases to `golden.jsonl`, and provide a runnable `eval.py` CLI script that evaluates prompt quality against LiteLLM. In the service code, instantiate an OpenAI-compatible client with `LITELLM_BASE_URL` / `LITELLM_API_KEY` and call `chat-default` using the externalized prompts.

**Related:**
- [docs/rules/shared-ai-architecture.md §3, §8](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/docs/rules/shared-ai-architecture.md)
- [docs/rules/engineering-handbook.md §9.8](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/docs/rules/engineering-handbook.md)
- [AI-001](AI-001-direct-gemini-sdk-and-key.md)
