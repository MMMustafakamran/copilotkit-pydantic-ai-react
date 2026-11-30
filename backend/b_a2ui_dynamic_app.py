# ADDED: serves the A2UI dynamic-schema agent (b_a2ui_dynamic.py). Its deps (SalesAnalystDeps) carry
# `app_context`, which its instructions and generate_a2ui read on every run, but the page never shows where
# that comes from or how the agent is served. Filled from the run's AG-UI context with the from_request
# pattern of the shared-state "agent read-only" page.
from pydantic_ai.ui.ag_ui import AGUIAdapter
from starlette.applications import Starlette
from starlette.requests import Request
from starlette.responses import Response
from starlette.routing import Route

from b_a2ui_dynamic import EmptyState, SalesAnalystDeps, agent


async def run_agent(request: Request) -> Response:  # ADDED
    adapter = await AGUIAdapter.from_request(request, agent=agent)
    deps = SalesAnalystDeps(state=EmptyState(), app_context=tuple(adapter.run_input.context or ()))
    return adapter.streaming_response(adapter.run_stream(deps=deps))


app = Starlette(routes=[Route("/", run_agent, methods=["POST"])])  # ADDED
