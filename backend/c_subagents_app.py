# CHANGED: serves the sub-agents supervisor (c_subagents.py, deps_type=StateDeps[SubagentsState]).
# The page never shows how the agent is served: served like the quickstart, with fresh StateDeps per request
# as the shared-state page does (`dispatch_request(request, agent=agent, deps=StateDeps(...))`).
from pydantic_ai.ui import StateDeps

from harness_serve import serve
from c_subagents import SubagentsState, agent

app = serve(agent, deps=lambda: StateDeps(SubagentsState()))  # CHANGED
