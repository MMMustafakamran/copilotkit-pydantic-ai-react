# ADDED: the Components and surfaces pages (generative-ui/components and its sub-pages) give no Pydantic AI
# agent: step 2 builds a TypeScript BuiltInAgent, and "Already have CopilotKit running? Do step 3 only".
# Stand-in: the quickstart's own agent (backend/main.py); the runtime adds the render_ui tool per run.
from pydantic_ai import Agent

harness_agent = Agent('openai:gpt-6-luna', instructions='Be fun!')
