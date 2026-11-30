# CHANGED: shared wiring for the group apps (8222-8224). Each page's agent is served the way the
# quickstart serves its agent (main.py: AGUIAdapter.dispatch_request in a Starlette Route "/"),
# and the page's app is mounted at /<agent-path>/ in its group app. Each mount is isolated, so
# one broken page module cannot take the others down; the traceback goes to the group's log.
import importlib
import traceback

from pydantic_ai.ui.ag_ui import AGUIAdapter
from starlette.applications import Starlette
from starlette.requests import Request
from starlette.responses import JSONResponse, Response
from starlette.routing import Mount, Route


def serve(agent, deps=None) -> Starlette:
    """The quickstart's run_agent + app, for a page agent (deps: optional factory per request)."""

    async def run_agent(request: Request) -> Response:
        if deps is None:
            return await AGUIAdapter.dispatch_request(request, agent=agent)
        return await AGUIAdapter.dispatch_request(request, agent=agent, deps=deps())

    return Starlette(routes=[Route("/", run_agent, methods=["POST"])])


def group_app(name: str, mounts: list[tuple[str, str, str, bool]]) -> Starlette:
    """mounts: (path, module, attr, is_app). is_app=False wraps an Agent with serve()."""
    routes = []
    ok: list[str] = []
    for path, module, attr, is_app in mounts:
        try:
            obj = getattr(importlib.import_module(module), attr)
            routes.append(Mount(path, app=obj if is_app else serve(obj)))
            ok.append(path)
            print(f"[{name}] mounted {path} <- {module}.{attr}", flush=True)
        except Exception:
            print(f"[{name}] FAILED {path} <- {module}.{attr}", flush=True)
            traceback.print_exc()

    async def health(_request: Request) -> Response:  # CHANGED: GET health for CI (no doc server has one)
        return JSONResponse({"status": "ok", "mounted": ok})

    return Starlette(routes=[Route("/health", health, methods=["GET"]), *routes])
