"use client";
// Harness page. Provider line is the doc's ("Then give it to the provider"), plus a CopilotChat.
// CHANGED: agentId gen-ui-components (frontend/harness/agents-b.ts, a stand-in agent: the page gives no Pydantic AI agent); the doc provider names no agent.
import { CopilotKitProvider, CopilotChat } from "@copilotkit/react-core/v2";
import "@copilotkit/react-core/v2/styles.css";
import { shopUI } from "./catalog";

export default function Page() {
  return (
    <CopilotKitProvider runtimeUrl="/api/copilotkit" generativeUI={{ ui: shopUI }}>
      <div style={{ height: "100vh" }}><CopilotChat agentId="gen-ui-components" /></div>
    </CopilotKitProvider>
  );
}
