# CI Workflows Use Outdated Runtimes and Trivy Scan Disables Exit Code

**Severity:** Medium
**Area:** Env
**Evidence:**
- [.github/workflows/ci.yml#L22](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/.github/workflows/ci.yml#L22): `uv python install 3.12` (handbook mandates Python 3.14)
- [.github/workflows/ci.yml#L41, L45](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/.github/workflows/ci.yml#L41): `version: 9` (pnpm 9) and `node-version: 22` (handbook mandates Node 24 and pnpm 12)
- [.github/workflows/security.yml#L24](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/.github/workflows/security.yml#L24): `exit-code: "0"` on Trivy vulnerability scanner

**Description:**
The GitHub Actions CI workflows use outdated toolchain versions that diverge from `engineering-handbook.md` §3 specifications (Python 3.12 instead of 3.14, Node 22 instead of 24, pnpm 9 instead of 12). Additionally, in `security.yml`, the Trivy container vulnerability scanner specifies `exit-code: "0"`, which instructs Trivy to exit with success even when CRITICAL or HIGH security vulnerabilities are detected in files or dependencies.

**Impact:**
CI tests against runtime versions that differ from production Docker images. Vulnerable dependencies with known CVEs will never fail the security gate, allowing vulnerable code to reach production.

**Remediation:**
Upgrade CI workflow steps to Python 3.14, Node 24, and pnpm 12. In `.github/workflows/security.yml`, change `exit-code: "0"` to `exit-code: "1"` so that critical and high vulnerabilities block merges.

**Related:**
- [docs/rules/engineering-handbook.md §3, §15](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/docs/rules/engineering-handbook.md)
