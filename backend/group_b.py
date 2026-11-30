# CHANGED: group B page agents (generative UI) on port 8223. No guide page shows how its agent is served;
# each one is served like the quickstart (harness_serve.serve, or a b_*_app.py when the agent needs deps)
# and mounted at /<path>/. Agent names on the main runtime: frontend/harness/agents-b.ts. Per-page runtimes
# (frontend/app/api/copilotkit-*) call the doc's own paths (`${AGENT_URL}/<path>/`, AGENT_URL -> 8223).
from harness_serve import group_app

app = group_app("group_b", [
    # main runtime (agents-b.ts)
    ("/tool-based", "b_tool_based", "agent", False),  # generative-ui/tool-based
    ("/tool-rendering", "b_tool_rendering_app", "app", True),  # generative-ui/tool-rendering (3 demos)
    ("/components", "b_harness_agent", "harness_agent", False),  # generative-ui/components/* (ADDED stand-in)
    # per-page runtimes, at the paths their Code-tab route.ts uses
    ("/a2ui_dynamic", "b_a2ui_dynamic_app", "app", True),  # copilotkit-declarative-gen-ui
    ("/a2ui_fixed", "b_a2ui_fixed_app", "app", True),  # copilotkit-a2ui-fixed-schema
    ("/byoc_hashbrown", "b_hashbrown", "agent", False),  # copilotkit-declarative-hashbrown
    ("/byoc_json_render", "b_json_render", "agent", False),  # copilotkit-declarative-json-render
    ("/mcp_apps", "b_mcp_apps", "agent", False),  # copilotkit-mcp-apps
    ("/open_gen_ui", "b_open_gen_ui", "agent", False),  # copilotkit-ogui
    # ADDED: the ogui route also registers open-gen-ui-advanced at /open_gen_ui_advanced/, but the page gives
    # no agent file for it ("Server-side config is identical for the minimal and advanced cells"): same agent.
    ("/open_gen_ui_advanced", "b_open_gen_ui", "agent", False),
    # The mcp-apps route also registers headless-complete at /headless_complete/; that page (group A) does not
    # use this runtime, so it is not mounted here.
])
