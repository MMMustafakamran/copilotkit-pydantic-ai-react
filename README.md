# Pydantic AI + React: CopilotKit docs QA

QA harness for https://docs.copilotkit.ai/pydantic-ai. Every reachable doc page has a route in a real Next.js app with the doc's snippets pasted **verbatim**; every page that works as documented gets a clip of a reader following it. Defects are listed in [FINDINGS.md](FINDINGS.md). The only allowed edits are marked `CHANGED:`, `ADDED:` or `HARNESS`.

## Layout

```
backend/        Pydantic AI agents over AG-UI (Starlette): main.py 8221 (quickstart), group_a 8222, group_b 8223, group_c 8224
frontend/       Next.js app (3220), one route per doc page; Copilot Runtime at /api/copilotkit*
autorecorder/   clip recorder (config/pages*.ts, actions/); films only ✅ pages
doc-snapshot/   docs snapshot used by the drift check
assignment.json per-page status, findings and clip links
start-all.sh    starts every server on the harness ports (never 3000 / 8000)
```

## Run

1. `backend/.env`: `OPENAI_API_KEY=...`; `frontend/.env.local`: `CPK_INTELLIGENCE_API_KEY=...` (see `.env.example`).
2. `cd backend && uv sync`, `cd frontend && npm install`, then `bash start-all.sh`.
3. Open http://localhost:3220 (quickstart) or http://localhost:3220/<route>.
