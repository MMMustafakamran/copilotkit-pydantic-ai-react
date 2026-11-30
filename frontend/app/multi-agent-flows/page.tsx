"use client";
// Doc: https://docs.copilotkit.ai/pydantic-ai/multi-agent-flows ("How does CopilotKit support this?").
// The page gives one placeholder snippet: the provider's `agent` prop picks the agent each chat talks to.
import { CopilotKit, CopilotChat } from "@copilotkit/react-core/v2";

export default function MultiAgentFlowsPage() {
  return (
    // Doc: <CopilotKit runtimeUrl="<copilot-runtime-url>" agent="<the-name-of-the-agent>">
    // CHANGED: placeholders filled with this app's runtime and the page's agent name.
    <CopilotKit runtimeUrl="/api/copilotkit" agent="multi-agent-flows">
      {/* Your application components */}
      <main style={{ height: "100dvh" }}>
        {/* ADDED: the page shows no component inside the provider; a chat so the agent can be used. */}
        <CopilotChat agentId="multi-agent-flows" />
      </main>
    </CopilotKit>
  );
}
