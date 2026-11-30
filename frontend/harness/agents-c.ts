// CHANGED: agent names the guide pages use but no doc step registers. Group file, owned by one builder.
// Group C (shared state, HITL, sub-agents) page agents live in backend/group_c.py (port 8224), one mount per path.
// Each name is the agentId the page's own snippet uses.
import { HttpAgent } from "@ag-ui/client";

const C = "http://localhost:8224"; // CHANGED: group C backend (never 8000)
const at = (path: string) => new HttpAgent({ url: `${C}/${path}/` });

export const harnessAgents: Record<string, HttpAgent> = {
  "shared-state-read-write": at("shared-state"), // shared-state
  "readonly-state-agent-context": at("agent-readonly"), // shared-state/agent-readonly
  "hitl-in-chat": at("human-in-the-loop"), // human-in-the-loop
  "gen-ui-interrupt": at("interrupt"), // human-in-the-loop/useInterrupt
  subagents: at("subagents"), // multi-agent/subagents
};
