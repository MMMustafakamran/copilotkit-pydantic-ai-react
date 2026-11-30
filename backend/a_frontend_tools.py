# Doc: frontend-tools (pydantic-ai), both blocks titled src/agents/chart_agent.py, verbatim.
# The page shows the Agent block first and SYSTEM_PROMPT second; in one file the prompt has to come
# first so the name exists (order only, no code changed).
# src/agents/chart_agent.py
SYSTEM_PROMPT = """
You are a data visualization assistant.

When the user asks for a chart, call `render_bar_chart` with a concise
title and a `data` array of `{label, value}` items.

Keep chat responses brief — let the chart do the talking.
"""

from pydantic_ai import Agent
from pydantic_ai.models.openai import OpenAIResponsesModel

agent = Agent(
    model=OpenAIResponsesModel("gpt-6-luna"),
    system_prompt=SYSTEM_PROMPT,
)
