import {
  CopilotKitProvider,
  CopilotChatConfigurationProvider,
  CopilotChat,
  CopilotThreadsDrawer,
} from "@copilotkit/react-core/v2";
import "@copilotkit/react-core/v2/styles.css";

export default function Page() {
  // CHANGED: agent="my_agent" added: the page's provider names no agent ("default"), the quickstart registers only my_agent.
  return (
    <CopilotKitProvider runtimeUrl="/api/copilotkit" agent="my_agent">
      <CopilotChatConfigurationProvider>
<div style={{ display: "flex", height: "100dvh" }}>
  <CopilotThreadsDrawer />
  <CopilotChat />
</div>
      </CopilotChatConfigurationProvider>
    </CopilotKitProvider>
  );
}
