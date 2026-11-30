#!/usr/bin/env bash
# CHANGED: starts the Pydantic AI React harness on its harness ports (QA-RULES §4: never 3000/8000).
#   8221 quickstart agent (backend/main.py; doc command `uv run main.py`, doc port 8000 -> 8221 in main.py)
#   8222-8224 page agents (see the PAGE AGENTS block below)
#   3220 Next.js frontend; Copilot Runtime at /api/copilotkit
cd "$(dirname "$0")"
mkdir -p logs
(cd backend && uv run --env-file .env main.py > ../logs/backend-8221.log 2>&1) &
# ── PAGE AGENTS: one line per page backend (ports 8222-8224)
(cd backend && uv run --env-file .env uvicorn group_a:app --host 0.0.0.0 --port 8222 > ../logs/backend-8222.log 2>&1) &  # chat, look and feel, threads, frontend tools
(cd backend && uv run --env-file .env uvicorn group_b:app --host 0.0.0.0 --port 8223 > ../logs/backend-8223.log 2>&1) &  # generative UI
(cd backend && uv run --env-file .env uvicorn group_c:app --host 0.0.0.0 --port 8224 > ../logs/backend-8224.log 2>&1) &  # shared state, HITL, sub-agents
# ── END PAGE AGENTS
(cd frontend && npm run dev > ../logs/frontend-3220.log 2>&1) &
wait
