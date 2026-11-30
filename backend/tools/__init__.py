# ADDED: the `tools` package that the tool-rendering agent (src/agents/agent.py) and the A2UI dynamic-schema
# agent import from. The page's Code tab shows only get_weather.py, query_data.py, schedule_meeting.py and
# search_flights.py; this __init__, types.py, sales_todos.py and a2ui.py are never shown.
import os

# ADDED: query_data.py raises RuntimeError at import unless tools/data/db.csv exists, and the page never
# gives that CSV. Use the opt-in the file itself offers (its 3-row mock dataset).
os.environ.setdefault("SHOWCASE_ALLOW_MOCK_DATASET", "1")

from .get_weather import get_weather_impl  # noqa: E402
from .query_data import query_data_impl  # noqa: E402
from .schedule_meeting import schedule_meeting_impl  # noqa: E402
from .search_flights import search_flights_impl  # noqa: E402
from .sales_todos import manage_sales_todos_impl, get_sales_todos_impl  # noqa: E402
from .a2ui import build_a2ui_operations_from_tool_call  # noqa: E402

__all__ = [
    "get_weather_impl",
    "query_data_impl",
    "manage_sales_todos_impl",
    "get_sales_todos_impl",
    "schedule_meeting_impl",
    "search_flights_impl",
    "build_a2ui_operations_from_tool_call",
]
