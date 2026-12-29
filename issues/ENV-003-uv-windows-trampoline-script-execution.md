# uv Executable Trampolines Fail to Canonicalize Path on Windows Shell

**Severity:** Low
**Area:** Env
**Evidence:**
- Running `uv run pytest` or `.\.venv\Scripts\pytest.exe`:
  ```text
  error: uv trampoline failed to canonicalize script path
  ```
- Running `uv run mypy` or `.\.venv\Scripts\mypy.exe`:
  ```text
  error: uv trampoline failed to canonicalize script path
  ```

**Description:**
On Windows systems, invoking CLI binaries generated in `.venv/Scripts` directly or via `uv run <command>` fails with `error: uv trampoline failed to canonicalize script path`. This happens because uv's trampoline launcher on Windows encounters path resolution issues when traversing virtual environment script wrappers.

**Impact:**
Developer workflows on Windows workstations break when following the standard instructions in the handbook (`uv run pytest`, `uv run mypy`).

**Remediation:**
Instruct developers on Windows to run Python tools as executable modules (`uv run python -m pytest ...`, `uv run python -m mypy ...`), or add cross-platform alias functions in developer setup scripts.

**Related:**
- [docs/rules/build-and-run-guide.md §9](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/docs/rules/build-and-run-guide.md#9-troubleshooting)
