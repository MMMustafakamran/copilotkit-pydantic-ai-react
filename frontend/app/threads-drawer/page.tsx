import {
  CopilotKitProvider,
  CopilotChatConfigurationProvider,
  CopilotChat,
  CopilotThreadsDrawer,
} from "@copilotkit/react-core/v2";
import "@copilotkit/react-core/v2/styles.css";

export default function Page() {
  // CHANGED: agentId="my_agent" added on the configuration provider: the page names no agent ("default"),
  // the quickstart registers only my_agent.
  return (
    <CopilotKitProvider runtimeUrl="/api/copilotkit">
      <CopilotChatConfigurationProvider agentId="my_agent">
<div style={{ display: "flex", height: "100dvh" }}>
  <CopilotThreadsDrawer />
  <CopilotChat />
</div>
      </CopilotChatConfigurationProvider>
    </CopilotKitProvider>
  );
}
