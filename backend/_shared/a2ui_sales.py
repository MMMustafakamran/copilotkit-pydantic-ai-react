# ADDED: `_shared.a2ui_sales` is imported by the A2UI dynamic-schema agent (a2ui_dynamic.py:
# SALES_ANALYST_PROMPT, SALES_CATALOG_ID, with_app_context) and never shown on the page.
# Minimal stand-in: a sales-analyst persona, the catalog id the page's catalog.ts registers, and a helper
# that appends the run's App Context entries (the page's useAgentContext data) to a prompt.
from __future__ import annotations

from typing import Any, Iterable

SALES_CATALOG_ID = "declarative-gen-ui-catalog"  # ADDED: catalogId in a2ui/catalog.ts and the route's defaultCatalogId

SALES_ANALYST_PROMPT = (  # ADDED
    "You are a sales analyst assistant. When the user asks about sales, revenue, reps, accounts or risk, "
    "answer with a visual dashboard."
)


def with_app_context(prompt: str, app_context: Iterable[Any]) -> str:  # ADDED
    """Append each App Context entry (description + value) to the prompt."""
    parts = [prompt] if prompt else []
    for entry in app_context or ():
        description = getattr(entry, "description", None) or (entry.get("description") if isinstance(entry, dict) else "")
        value = getattr(entry, "value", None) or (entry.get("value") if isinstance(entry, dict) else "")
        if value:
            parts.append(f"## {description}\n{value}" if description else str(value))
    return "\n\n".join(parts)
