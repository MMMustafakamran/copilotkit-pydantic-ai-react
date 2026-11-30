# CHANGED: group A page agents (chat, look and feel, threads, frontend tools) on port 8222.
# No guide page shows how its agent is served; each one is served like the quickstart
# (harness_serve.serve, or an *_app.py when the agent needs StateDeps) and mounted at /<agent-path>/
# (agent names: frontend/harness/agents-a.ts).
from harness_serve import group_app

# The Code tab of the chat, slots and frontend-tools pages gives one shared agent: src/agents/agent.py
# (the sales-todos agent, same file as tool-rendering's, b_tool_rendering.py). The other chat pages
# (sidebar, popup, controls, CSS, markdown, headless simple, multimodal, voice, threads, programmatic
# control, multi-agent flows) show no agent at all. ADDED: all of them use that Code-tab agent.
_CODE_TAB_AGENT = [
    "agentic_chat", "prebuilt-sidebar", "prebuilt-popup", "chat-controls",
    "chat-customization-css", "chat-slots", "markdown", "headless-simple",
    "multimodal-demo", "voice", "threads", "programmatic_control", "multi-agent-flows",
]

app = group_app("group_a", [
    *[(f"/{n}", "b_tool_rendering_app", "app", True) for n in _CODE_TAB_AGENT],
    ("/frontend_tools", "a_frontend_tools", "agent", False),  # frontend-tools: the page's chart_agent.py
    ("/headless-complete", "a_headless_complete_app", "app", True),  # headless-ui Code tab
    ("/reasoning-default", "a_reasoning", "agent", False),  # reasoning Code tab
    ("/reasoning-custom", "a_reasoning", "agent", False),
])
