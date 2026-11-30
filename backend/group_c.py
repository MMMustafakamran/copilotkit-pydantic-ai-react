# CHANGED: group C page agents (shared state, HITL, sub-agents) on port 8224, one mount per path.
# Pages whose doc gives its own Starlette app (agent.py with run_agent + app) are mounted as is; bare agents are
# served like the quickstart (harness_serve.serve, or a c_*_app.py when the agent needs StateDeps per request).
# Agent names on the main runtime: frontend/harness/agents-c.ts.
from harness_serve import group_app

app = group_app("group_c", [
    ("/shared-state", "c_shared_state_app", "app", True),  # shared-state (doc's agent.py block)
    ("/agent-readonly", "c_app_context", "app", True),  # shared-state/agent-readonly (doc's agent.py)
    ("/human-in-the-loop", "c_hitl", "app", True),  # human-in-the-loop (doc's agent.py)
    ("/interrupt", "c_interrupt", "agent", False),  # human-in-the-loop/useInterrupt (interrupt_agent.py)
    ("/subagents", "c_subagents_app", "app", True),  # multi-agent/subagents (StateDeps per request)
])
