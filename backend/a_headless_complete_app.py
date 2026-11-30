# CHANGED: serves the headless-complete agent (deps_type=StateDeps[EmptyState]). The page never shows how
# it is served: served like the quickstart, with fresh StateDeps per request (as the shared-state page does).
from pydantic_ai.ui import StateDeps

from harness_serve import serve
from a_headless_complete import EmptyState, agent

app = serve(agent, deps=lambda: StateDeps(EmptyState()))  # CHANGED
