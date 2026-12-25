"""Every reference to another table has an index, so erasing a person or a résumé does not read whole tables."""

from typing import Any

import pytest

pytestmark = pytest.mark.integration


def test_every_foreign_key_and_owner_has_an_index(sql: Any) -> None:
    missing = sql(
        """
        SELECT c.table_name || '.' || c.column_name
        FROM information_schema.columns c
        WHERE c.table_schema = 'public'
          AND (c.column_name = 'owner_id' OR EXISTS (
            SELECT 1 FROM pg_constraint k JOIN pg_attribute a ON a.attrelid = k.conrelid AND a.attnum = k.conkey[1]
            WHERE k.contype = 'f' AND k.conrelid = to_regclass(quote_ident(c.table_name)) AND a.attname = c.column_name))
          AND NOT EXISTS (
            SELECT 1 FROM pg_index i JOIN pg_attribute a ON a.attrelid = i.indrelid AND a.attnum = i.indkey[0]
            WHERE i.indrelid = to_regclass(quote_ident(c.table_name)) AND a.attname = c.column_name AND i.indpred IS NULL)
        """
    ).scalars()
    assert list(missing) == []
