# CHANGED: serves the A2UI fixed-schema agent (b_a2ui_fixed.py, deps_type=StateDeps[EmptyState]).
# The page never shows how the agent is served: served like the quickstart, with fresh StateDeps per request
# as the shared-state page does (`dispatch_request(request, agent=agent, deps=StateDeps(...))`).
from pydantic_ai.ui import StateDeps

from harness_serve import serve
from b_a2ui_fixed import EmptyState, agent

app = serve(agent, deps=lambda: StateDeps(EmptyState()))  # CHANGED
