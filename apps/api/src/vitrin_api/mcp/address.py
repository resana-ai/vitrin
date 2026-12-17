"""Values of a tool call that become part of an address."""

import re
from collections.abc import Mapping
from typing import Any

from mcp.server.mcpserver.exceptions import ToolError

from vitrin_api.route_values import route_value


def address(path: str, values: Mapping[str, Any]) -> str:
    """``path`` with its places filled.

    A value such as ``x/../../other`` or ``x?y=1`` would reach another route, after the yes to
    this one, so it is refused. Call this before the person is asked.
    """

    def filled(place: re.Match[str]) -> str:
        name = place[1]
        try:
            return route_value(name, values[name])
        except (ValueError, KeyError) as exc:
            raise ToolError(f"invalid: {name}: choose an identifier from the list before continuing") from exc

    return re.sub(r"\{(\w+)\}", filled, path)
