# CI Omits mypy Static Type Checking; 70 Type Errors in Codebase

**Severity:** Medium
**Area:** Env
**Evidence:**
- [.github/workflows/ci.yml#L10-L32](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/.github/workflows/ci.yml#L10-L32): `api` job runs `ruff check` and `pytest`, omitting `mypy`
- [pyproject.toml#L30-L33](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/pyproject.toml#L30-L33): Configured with `strict = true`
- Output of `python -m mypy apps packages`: "Found 70 errors in 28 files (checked 85 source files)"

**Description:**
`mypy` is configured with `strict = true` in `pyproject.toml`, but is omitted from CI workflows. When executed across `apps/` and `packages/`, mypy reports 70 type errors across 28 files, including untyped test functions (`[no-untyped-def]`), incompatible argument types in evaluation suites, untyped module imports (`aiokafka`), and invalid operators on optional dictionaries.

**Impact:**
Type regressions and runtime type mismatch bugs go undetected in CI. Developers cannot rely on static typing guarantees across Python modules.

**Remediation:**
Fix the type errors across test files and add appropriate type stubs or ignore markers for untyped third-party packages. Add `uv run mypy apps packages` to `.github/workflows/ci.yml` and enforce zero type errors on all PRs.

**Related:**
- [docs/rules/engineering-handbook.md §6.2, §15](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/docs/rules/engineering-handbook.md)
