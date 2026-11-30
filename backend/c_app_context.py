# Doc: shared-state/agent-readonly (pydantic-ai), step "Pass the entries to the agent through deps", `agent.py`
# verbatim (its own Starlette app, mounted as is). The page's Code tab shows a different agent.py (a sales-todos
# agent that never reads context); the inline step is what the page tells the reader to build.
import json
from dataclasses import dataclass

from ag_ui.core import Context
from pydantic_ai import Agent, RunContext
from pydantic_ai.ui.ag_ui import AGUIAdapter
from starlette.applications import Starlette
from starlette.requests import Request
from starlette.responses import Response
from starlette.routing import Route


@dataclass
class AppContextDeps:
    """The entries the frontend shared on this run."""

    context: list[Context]


agent = Agent(
    "openai:gpt-6-luna",
    instructions="You are a helpful assistant that can help emailing colleagues.",
    deps_type=AppContextDeps,
)


@agent.tool
def colleagues(ctx: RunContext[AppContextDeps]) -> list[dict]:
    """The current user's colleagues, as the app shared them."""
    for entry in ctx.deps.context:
        if entry.description == "The current user's colleagues":
            # `useAgentContext` JSON-stringifies `value` before it leaves the
            # browser, and AG-UI types `Context.value` as a string, so parse it.
            return json.loads(entry.value)
    return []


async def run_agent(request: Request) -> Response:
    # `dispatch_request` parses the request internally, so build the adapter in
    # two steps instead: `run_input` is what carries the frontend's entries.
    adapter = await AGUIAdapter.from_request(request, agent=agent)
    deps = AppContextDeps(context=adapter.run_input.context)
    return adapter.streaming_response(adapter.run_stream(deps=deps))


app = Starlette(routes=[Route("/", run_agent, methods=["POST"])])
