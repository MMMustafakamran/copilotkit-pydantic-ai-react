# Doc: shared-state (pydantic-ai), step "Build the deps fresh on every request", `agent.py` block verbatim.
from c_shared_state import SharedStateRWState, StateDeps, agent  # ADDED: the block uses these names but imports none of them

from pydantic_ai.ui.ag_ui import AGUIAdapter
from starlette.applications import Starlette
from starlette.requests import Request
from starlette.responses import Response
from starlette.routing import Route


async def run_agent(request: Request) -> Response:
    return await AGUIAdapter.dispatch_request(
        request, agent=agent, deps=StateDeps(SharedStateRWState())
    )


app = Starlette(routes=[Route("/", run_agent, methods=["POST"])])
