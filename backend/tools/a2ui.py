# ADDED: build_a2ui_operations_from_tool_call is imported by agent.py (tool-rendering) and a2ui_dynamic.py
# (A2UI dynamic schema) and never shown. Minimal stand-in: turn the secondary LLM's `render_a2ui` arguments
# ({surfaceId, catalogId, components, data}) into the `a2ui_operations` container, the same v0.9 shape
# search_flights.py and a2ui_fixed.py return.
from __future__ import annotations

from typing import Any


def build_a2ui_operations_from_tool_call(args: dict[str, Any]) -> dict[str, Any]:  # ADDED
    surface_id = args.get("surfaceId") or "dynamic-surface"
    operations: list[dict[str, Any]] = [
        {
            "version": "v0.9",
            "createSurface": {"surfaceId": surface_id, "catalogId": args.get("catalogId")},
        },
        {
            "version": "v0.9",
            "updateComponents": {"surfaceId": surface_id, "components": args.get("components") or []},
        },
    ]
    if args.get("data") is not None:
        operations.append(
            {
                "version": "v0.9",
                "updateDataModel": {"surfaceId": surface_id, "path": "/", "value": args["data"]},
            }
        )
    return {"a2ui_operations": operations}
