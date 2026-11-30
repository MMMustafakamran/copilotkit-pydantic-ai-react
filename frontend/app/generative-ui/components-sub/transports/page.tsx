"use client";
// Doc: transports "Markdown transport" / markdown-mode "Turn it on" provider, verbatim.
// CHANGED: chat with agentId gen-ui-components (frontend/harness/agents-b.ts, a stand-in agent: the page gives no Pydantic AI agent); the doc names none.
import { CopilotKitProvider, CopilotChat } from "@copilotkit/react-core/v2";
import "@copilotkit/react-core/v2/styles.css";
import { standardUI } from "@copilotkit/react-core/v2/generative-ui";

export default function Page() {
  return (
    <CopilotKitProvider runtimeUrl="/api/copilotkit" generativeUI={{ ui: standardUI, transport: "markdown" }}>
      <div style={{ height: "100vh" }}><CopilotChat agentId="gen-ui-components" /></div>
    </CopilotKitProvider>
  );
}
