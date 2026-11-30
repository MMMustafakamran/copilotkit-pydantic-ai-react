# Doc: human-in-the-loop (pydantic-ai), step "Nothing to declare on the agent", `agent.py` verbatim (its own
# Starlette app, mounted as is). The page's Code tab has a different hitl_in_chat_agent.py (prompt about book_call).
from pydantic_ai import Agent
from pydantic_ai.ui.ag_ui import AGUIAdapter
from starlette.applications import Starlette
from starlette.requests import Request
from starlette.responses import Response
from starlette.routing import Route

agent = Agent(
    "openai:gpt-6-luna",
    instructions=(
        "When the user asks for an essay, call the write_essay tool with the full draft. "
        "Wait for the user's answer before you continue."
    ),
)


async def run_agent(request: Request) -> Response:
    return await AGUIAdapter.dispatch_request(request, agent=agent)


app = Starlette(routes=[Route("/", run_agent, methods=["POST"])])
