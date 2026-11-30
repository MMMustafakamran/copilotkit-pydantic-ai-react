# CHANGED: serves the tool-rendering agent (b_tool_rendering.py, deps_type=StateDeps[SalesTodosState]).
# The page never shows how the agent is served: served like the quickstart, with fresh StateDeps per request
# as the shared-state page does (`dispatch_request(request, agent=agent, deps=StateDeps(...))`).
from pydantic_ai.ui import StateDeps

from harness_serve import serve
from b_tool_rendering import SalesTodosState, agent

app = serve(agent, deps=lambda: StateDeps(SalesTodosState()))  # CHANGED
