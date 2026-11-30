# Findings: CopilotKit docs, Pydantic AI + React

Open doc defects for https://docs.copilotkit.ai/pydantic-ai (React pages), found by following each page verbatim in this harness. Statuses are not probed yet (`"probed": false` in `assignment.json`).

Stack: `@copilotkit/react-core` 1.90.0, `@copilotkit/runtime` 1.90.0, `@copilotkit/react-ui` 1.90.0, `@ag-ui/client` 1.0.2 (the doc's pin), Next.js 16.4.5, React 19.3.0 · `pydantic-ai-slim[ag-ui,openai]` 2.77.0, Starlette 1.10.0, uvicorn · Node 26.7.0, npm 11, Python 3.13 · Microsoft Windows 11 Pro · docs snapshot 2026-11-30. CI installs npm `latest` CopilotKit / AG-UI each run (`VERSIONS.md`).

## Dev blockers

### [Components and surfaces](https://docs.copilotkit.ai/pydantic-ai/generative-ui/components)

**#1** The whole Components section (Components and surfaces, Surfaces, Catalogs, Standard catalog, State and actions, Theming, Transports, Markdown mode, Adopt from A2UI) gives no Pydantic AI agent.
- **Doc:** step 2 builds a TypeScript `BuiltInAgent`, then "Already have CopilotKit running? Do step 3 only. ... Your agent must pass the run's tools and context to its model, as in step 2. For a LangGraph Python agent, add `CopilotKitMiddleware`."
- **Result (expected, not probed yet):** nothing says how a Pydantic AI agent passes the run's context (the catalog guide) to its model, so with the quickstart's `AGUIAdapter` agent the UI is not expected to render. Step 3's provider also names no agent (`<CopilotChat />` resolves to `default`), which the quickstart never registers. The sub-pages build on this setup and also reference pieces they never define (e.g. Surfaces: the catalog, `Product`, `ProductRow`; Catalogs: `cartUI`, `Hero`, `Panel`; Markdown mode: `MY_PROMPT`).

### [A2UI](https://docs.copilotkit.ai/pydantic-ai/generative-ui/a2ui) / [Dynamic Schema A2UI](https://docs.copilotkit.ai/pydantic-ai/generative-ui/a2ui/dynamic-schema)

**#2** The dynamic-schema surface does not render for Pydantic AI.
- **Doc:** the "A2UI agent tool" step gives only LangGraph code (`from ag_ui_langgraph import get_a2ui_tools`); the Code tab's Pydantic agent imports `from _shared.a2ui_sales import (SALES_ANALYST_PROMPT, SALES_CATALOG_ID, with_app_context)` and `from tools import build_a2ui_operations_from_tool_call`, which no page shows, and never says how `app_context` gets filled.
- **Result (expected, not probed yet):** the generated surfaces are expected to fail A2UI validation (components without their required props), so the UI does not render.

### [Render agent state in your app](https://docs.copilotkit.ai/pydantic-ai/shared-state/rendering-in-app)

**#3** The page gives no agent with state.
- **Doc:** "Ask the agent to add a task" (Try it), with `const { agent, isReady } = useAgent();` under a provider that names no agent.
- **Result:** the quickstart's agent (the only one the docs give) keeps no state and has no tool to write it, so the canvas never shows a task; `useAgent()` with no id also resolves to `default`, which the quickstart never registers (it registers `my_agent`).

### [Agent Read-Only Context](https://docs.copilotkit.ai/pydantic-ai/shared-state/agent-readonly)

**#4** The page's agent reads a context entry the page's frontend never shares.
- **Doc:** the agent's only tool looks for `entry.description == "The current user's colleagues"`; the frontend shares the user's name, timezone and recent activity; "Ask the agent: 'What is my name?' It answers with the value of `userName`."
- **Result:** the agent has no way to see `userName`, so it cannot answer the page's own question.

### [Headless Interrupts](https://docs.copilotkit.ai/pydantic-ai/human-in-the-loop/headless)

**#5** The page has no code at all.
- **Doc:** "The handler exposes its pending payload via React state, so a separate "app surface" can render the picker outside the chat"; the snippet that should follow is missing (the `.md` export reads `snippet skipped: region 'headless-promise-primitives' missing in pydantic-ai::interrupt-headless`), and there is no Code tab.
- **Result:** nothing to implement; the page cannot be followed.

### [Governed Action Approval UI](https://docs.copilotkit.ai/pydantic-ai/human-in-the-loop/governed-actions)

**#6** The only agent code on the page is LangGraph Python (`from langgraph.types import interrupt`, "LangGraph runs the tool again on resume"); no Pydantic AI agent is given for the governed action, so a Pydantic AI reader has to guess the backend.

### [Sub-agents](https://docs.copilotkit.ai/pydantic-ai/multi-agent/subagents)

**#7** Delegation works, but the delegation log stays empty.
- **Doc:** "`delegations` is rendered as a live log in the UI."
- **Result (expected, not probed yet):** the delegation tools change `ctx.deps.state` and return a string; no state event is sent to the frontend, so the log the page promises is expected to stay empty.

## Minor notes

- **#8** Frontend Tools: the agent's prompt names `render_bar_chart` while the page's tool is `change_background`; the Agent block is shown before `SYSTEM_PROMPT` is defined.
- **#9** Tool Rendering (and the Code tab of Chat, Slots, Frontend Tools): `src/agents/agent.py` imports a `tools` package the page only partly shows (`tools/types.py`, the sales-todos functions, `build_a2ui_operations_from_tool_call` and `tools/data/db.csv` are missing), and `python-dotenv` is never installed.
- **#10** Fixed Schema A2UI: the agent loads `booked_schema.json` at import, but the page gives only `flight_schema.json`.
- **#11** Shared State: `_BASE_SYSTEM_PROMPT` and `_build_prefs_block` are used but never defined; the `agent.py` block shows no imports.
- **#12** HITL Overview: the `.md` agent's prompt says to call `write_essay`, while the page's frontend tool is `book_call` (the Code tab's agent is consistent).
- **#13** Threads: the Threads Drawer provider names no agent (`default`) while the quickstart registers `my_agent`; Headless Threads' `server.ts` uses `agent` and `verifyAppSession` without defining them.
- **#14** Pausing the Agent for Input: the page imports five files it never shows (`suggestions.ts`, the card / button / badge components, `_shared/interrupt-fallback-slots`).
- **#15** Programmatic Control: the "Resolving a frontend tool call from a button" snippet is missing from the page (`snippet skipped: region 'headless-promise-primitives' missing`).
- **#17** Dead link: Shared State, Render agent state, Agent Read-Only Context and Sub-agents link to `/pydantic-ai/shared-state/streaming`, which is a 404.
- **#18** MCP Apps: the runtime's default `https://mcp.excalidraw.com` answers 308; the page's other snippet uses `https://mcp.excalidraw.com/mcp` (set through the doc's `MCP_SERVER_URL`).
- **#16** Next.js dev "N Issues" badge from `CopilotKitProvider`'s `Date.now()` on every page (badge hidden with `devIndicators: false`).
