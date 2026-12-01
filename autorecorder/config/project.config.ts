/**
 * ═══════════════════════════════════════════════════════════════════════════
 *  ADAPT THIS FILE — 1 of 3
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * Who this project is: which CopilotKit integration it tests, where its docs
 * live, and how its two services are reached and started.
 *
 * Everything else derives from this. Doc and demo URLs are built from
 * `docBaseUrl` and `frontendUrl`, so a page never repeats them and no page can
 * point at a different framework's docs by accident.
 *
 * `npm run doctor` rejects any field still set to REPLACE_ME, so a half-done
 * adaptation cannot pass as finished.
 */

// CHANGED: clips are H.264 .mp4 (1080p, crf 20) for this harness, ~3x smaller than VP8 .webm. Unset = .webm.
process.env.AUTORECORD_CODEC ??= 'h264';

/** Sentinel for values an adaptation must supply. Doctor fails while any remain. */
export const REPLACE_ME = 'REPLACE_ME' as const;

export interface ProjectConfig {
  /**
   * Doc slug, exactly as it appears in the URL:
   * `https://docs.copilotkit.ai/<framework>/...`
   * e.g. '<framework>' (here 'pydantic-ai').
   */
  framework: string;

  /** Human name for logs and the README, e.g. 'Pydantic AI'. */
  frameworkLabel: string;

  /**
   * Filename prefix for exported videos. Files are named
   * `<videoPrefix>-<NN>-<videoName>.webm`, the index coming from page order.
   * e.g. '<CODE>-react' (here 'PYD-react').
   */
  videoPrefix: string;

  /** Doc root this repo tracks. Every page's docPath is appended to it. */
  docBaseUrl: string;

  /** Where the app runs. Every page's route is appended to it. */
  frontendUrl: string;

  /** Where the agent runs. Used only for the pre-flight health check. */
  backendUrl: string;

  /** Health path on the backend. The check falls back to `/docs` then `/`. */
  backendHealthPath: string;

  /** Printed verbatim when the pre-flight check fails, so the fix is copy-pasteable. */
  frontendStartCmd: string;
  backendStartCmd: string;

  /**
   * Appended to each page's route to reach the chrome-free demo.
   * Set to '' if this project's demos live directly on the route.
   */
  demoSuffix: string;

  /**
   * Project-wide overrides of the recorder's fixed waits. Optional; the
   * defaults in `core/timeouts.ts` suit a warm Next.js dev server. Raise
   * `demoNavMs` for a stack whose first request compiles the route.
   */
  timeouts?: Partial<import('../core/types').RecorderTimeouts>;

  /**
   * Frontend path the browser calls to reach the agent, relative to
   * `frontendUrl` — e.g. '/api/copilotkit'.
   *
   * Hit once before the first prompt of every recording. A dev server compiles
   * API routes lazily and only on first request, so without this the *page* is
   * ready while the endpoint behind it is not: the first POST then spends its
   * time compiling instead of answering, and the recorder reports that the agent
   * never replied. Measured here at 59s of compile inside a 74s request.
   *
   * The request is expected to fail (a GET against a POST-only route answers
   * 405); compiling it is the whole point. Set to '' to skip.
   */
  runtimeWarmPath: string;
}

export const PROJECT: ProjectConfig = {
  framework: 'pydantic-ai',
  frameworkLabel: 'Pydantic AI',
  videoPrefix: 'PYD-react',

  docBaseUrl: 'https://docs.copilotkit.ai/pydantic-ai',

  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3220',
  backendUrl: process.env.BACKEND_URL || 'http://localhost:8221',
  // The quickstart's Starlette app serves only POST /; any HTTP answer on / means it is up.
  backendHealthPath: '/',

  frontendStartCmd: './start-all.sh   (frontend: cd frontend && npm run dev, port 3220)',
  backendStartCmd: './start-all.sh   (agent: cd backend && uv run --env-file .env main.py, port 8221)',

  demoSuffix: '',

  // First request compiles the route and model replies take a while.
  timeouts: { demoNavMs: 90_000, replyStartMs: 90_000, replyStreamMs: 90_000 },

  // The Copilot Runtime lives inside the Next app; there is no third server.
  runtimeWarmPath: '/api/copilotkit',
};

/** Absolute doc URL for a page's `docPath`. */
export function docUrlFor(docPath: string): string {
  return `${PROJECT.docBaseUrl.replace(/\/$/, '')}/${docPath.replace(/^\//, '')}`;
}

/** Absolute demo URL for a page's `route`. */
export function demoUrlFor(route: string): string {
  return `${PROJECT.frontendUrl.replace(/\/$/, '')}/${route.replace(/^\//, '')}${PROJECT.demoSuffix}`;
}
