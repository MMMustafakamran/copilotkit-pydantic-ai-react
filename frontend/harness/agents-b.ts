// CHANGED: agent names the guide pages use but no doc step registers. Group file, owned by one builder.
// Group B (generative UI) page agents live in backend/group_b.py (port 8223), one mount per path.
// Pages with their own runtime (app/api/copilotkit-*) register their agents there, as the doc does.
import { HttpAgent } from "@ag-ui/client";

const B = "http://localhost:8223"; // CHANGED: group B backend (never 8000)
const at = (path: string) => new HttpAgent({ url: `${B}/${path}/` });

export const harnessAgents: Record<string, HttpAgent> = {
  "gen-ui-tool-based": at("tool-based"), // generative-ui/tool-based
  "tool-rendering": at("tool-rendering"), // generative-ui/tool-rendering (per-tool)
  "tool-rendering-default-catchall": at("tool-rendering"), // same page, default catch-all
  "tool-rendering-custom-catchall": at("tool-rendering"), // same page, custom catch-all
  "gen-ui-components": at("components"), // generative-ui/components/* sub-pages (ADDED stand-in agent)
};
