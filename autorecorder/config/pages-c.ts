/**
 * Group C pages (shared state, HITL, WebMCP, sub-agents) of docs.copilotkit.ai/pydantic-ai.
 * Page agents: backend/group_c.py on 8224, registered in frontend/harness/agents-c.ts.
 * human-in-the-loop/headless has no entry: the page shows no code at all (its only snippet is skipped).
 */
export const PAGES_C = [
  {
    id: 'shared-state', name: 'Shared State - read and write', videoName: 'SharedState',
    docPath: 'shared-state', route: 'shared-state-read-write',
    ideFile: 'backend/c_shared_state.py', startLine: 1, endLine: 61,
    extraTabs: [
      { filePath: 'backend/c_shared_state_app.py', startLine: 1, endLine: 17 },
      { filePath: 'frontend/app/shared-state-read-write/page.tsx', startLine: 39, endLine: 82 },
    ],
    prompt: 'Remember that I love hiking. Also, what is my name?',
    waitAfterPromptMs: 20000, // recorder: the text reply lands before set_notes fills the scratch pad, so a shorter wait ends the take mid-run
  },
  {
    id: 'rendering-in-app', name: 'Shared State - Render agent state in your app', videoName: 'RenderAgentState',
    docPath: 'shared-state/rendering-in-app', route: 'shared-state/rendering-in-app/harness', // harness copy with agent="my_agent" (the quickstart's agent)
    ideFile: 'frontend/components/Canvas.tsx', startLine: 20, endLine: 54,
    extraTabs: [
      { filePath: 'frontend/app/shared-state/rendering-in-app/page.tsx', startLine: 1, endLine: 17 },
      { filePath: 'frontend/app/shared-state/rendering-in-app/harness/page.tsx', startLine: 1, endLine: 16 },
    ],
    prompt: 'Add a task called "Write the launch post".', // the page's "Try it"
  },
  {
    id: 'agent-readonly', name: 'Shared State - Agent Read-Only Context', videoName: 'AgentReadOnly',
    docPath: 'shared-state/agent-readonly', route: 'readonly-state-agent-context',
    ideFile: 'backend/c_app_context.py', startLine: 1, endLine: 49,
    extraTabs: [{ filePath: 'frontend/app/readonly-state-agent-context/page.tsx', startLine: 1, endLine: 74 }],
    prompt: 'What is my name?', // the page's "Try it"
  },
  {
    id: 'human-in-the-loop', name: 'Human in the Loop - useHumanInTheLoop', videoName: 'HumanInTheLoop',
    docPath: 'human-in-the-loop', route: 'hitl-in-chat',
    ideFile: 'frontend/app/hitl-in-chat/page.tsx', startLine: 51, endLine: 74,
    extraTabs: [{ filePath: 'backend/c_hitl.py', startLine: 1, endLine: 23 }],
    prompt: 'Please book an intro call with the sales team to discuss pricing.',
  },
  {
    id: 'use-interrupt', name: 'Human in the Loop - useInterrupt', videoName: 'UseInterrupt',
    docPath: 'human-in-the-loop/useInterrupt', route: 'gen-ui-interrupt',
    ideFile: 'frontend/app/gen-ui-interrupt/page.tsx', startLine: 26, endLine: 79,
    extraTabs: [{ filePath: 'backend/c_interrupt.py', startLine: 26, endLine: 54 }],
    prompt: 'Please book an intro call with the sales team to discuss pricing.', // the page's "Ask the agent to book a call"
  },
  {
    id: 'governed-actions', name: 'Human in the Loop - Governed Actions', videoName: 'GovernedActions',
    docPath: 'human-in-the-loop/governed-actions', route: 'human-in-the-loop/governed-actions',
    ideFile: 'frontend/app/human-in-the-loop/governed-actions/governed.tsx', startLine: 20, endLine: 60,
    prompt: 'Send an email to bob@example.com saying the invoice is paid. Ask for approval first with approve_governed_action (verdict require_approval).',
  },
  {
    id: 'webmcp', name: 'Browser Agents - WebMCP', videoName: 'WebMCP',
    docPath: 'webmcp', route: 'webmcp',
    ideFile: 'frontend/app/webmcp/OrderSearch.tsx', startLine: 1, endLine: 35,
    prompt: 'Which of my orders are shipped?',
  },
  {
    id: 'subagents', name: 'Multi-Agent - Sub-Agents', videoName: 'SubAgents',
    docPath: 'multi-agent/subagents', route: 'subagents',
    ideFile: 'backend/c_subagents.py', startLine: 118, endLine: 288,
    extraTabs: [{ filePath: 'frontend/app/subagents/delegation-log.tsx', startLine: 1, endLine: 60 }],
    prompt: 'Write a short blog post about why cats are great.',
    timeouts: { replyStartMs: 180000, replyStreamMs: 180000 },
  },
];
