# ADDED: manage_sales_todos_impl / get_sales_todos_impl are imported by agent.py (tool-rendering page) and
# never shown. Minimal stand-ins: give each todo an id, and return the current list.
from __future__ import annotations

import uuid
from typing import Any


def manage_sales_todos_impl(todos: list[dict[str, Any]]) -> list[dict[str, Any]]:  # ADDED
    """Return the complete todo list, each todo with an id."""
    result: list[dict[str, Any]] = []
    for todo in todos or []:
        item = dict(todo)
        item.setdefault("id", str(uuid.uuid4()))
        result.append(item)
    return result


def get_sales_todos_impl(todos: list[dict[str, Any]] | None) -> list[dict[str, Any]]:  # ADDED
    """Return the current todo list (empty when there is none)."""
    return list(todos or [])
