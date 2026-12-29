# Incomplete MCP Server Tool Suite and Custom JSON-RPC Router

**Severity:** Medium
**Area:** AI
**SAI reference:** SAI-06
**Evidence:**
- [apps/api/src/vitrin_api/mcp/server.py#L12-L66](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/apps/api/src/vitrin_api/mcp/server.py#L12-L66): Only 4 tools defined (`get_master_resume`, `query_fact_ledger`, `tailor_resume_for_job`, `create_share_link`)
- [apps/api/src/vitrin_api/mcp/server.py#L84-L137](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/apps/api/src/vitrin_api/mcp/server.py#L84-L137): Custom handcrafted JSON-RPC implementation over standard APIRouter
- [specs/001-vitrin-mvp/contracts/mcp-tools.json](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/specs/001-vitrin-mvp/contracts/mcp-tools.json): Contract defines 7 tools including resume parsing, scoring, and PDF export

**Description:**
**SAI-06 (see shared-ai-architecture.md §8):** The handbook (§6.9) and architecture specification state that each service must expose its domain capabilities via FastMCP mounted on `/mcp`. While `vitrin-api` does mount an endpoint at `/mcp`, it implements a custom manual JSON-RPC dispatcher instead of standard FastMCP / official MCP Python SDK primitives, and implements only 4 out of the 7 contractual tools required by `specs/001-vitrin-mvp/contracts/mcp-tools.json` (omitting document ingestion, ATS scoring check, and PDF export tools).

**Impact:**
Autonomous agents across the Resana ecosystem (such as Jooya for job applications or Kadr for hiring evaluation) cannot invoke Vitrin's document parsing, ATS score checking, or rendered PDF export capabilities through standard MCP discovery.

**Remediation:**
Refactor the MCP server to use the official FastMCP SDK mounted at `/mcp`. Implement the remaining tools specified in `specs/001-vitrin-mvp/contracts/mcp-tools.json`: `import_resume_file`, `score_resume_readability`, and `export_resume_pdf`. Where tools require AI operations, instantiate an OpenAI-compatible client with `LITELLM_BASE_URL` / `LITELLM_API_KEY` and call `chat-default`.

**Related:**
- [docs/rules/shared-ai-architecture.md §3, §8](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/docs/rules/shared-ai-architecture.md)
- [docs/rules/engineering-handbook.md §6.9](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/docs/rules/engineering-handbook.md)
