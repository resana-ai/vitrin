"""A module that names another one that does not exist must not reach a commit, even when no other test loads it."""

import importlib
from pathlib import Path

import pytest

PACKAGES = ("vitrin_api", "vitrin_ai", "vitrin_import")


def modules() -> list[str]:
    """Read from the files: folders without ``__init__.py`` are packages too, and pkgutil leaves them out."""
    found = []
    for package in PACKAGES:
        for root in importlib.import_module(package).__path__:
            for file in sorted(Path(root).rglob("*.py")):
                parts = file.relative_to(Path(root).parent).with_suffix("").parts
                if parts[-1] not in {"__init__", "__main__"}:
                    found.append(".".join(parts))
    return found


def test_the_modules_are_found() -> None:
    assert {"vitrin_api.services.exports"} <= set(modules())


@pytest.mark.parametrize("name", modules())
def test_every_module_loads(name: str) -> None:
    importlib.import_module(name)
