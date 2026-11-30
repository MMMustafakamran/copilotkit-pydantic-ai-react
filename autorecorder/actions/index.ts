/**
 * Page id -> action. Pages not listed run the standard prompt-and-reply take.
 * Pydantic AI + React. Only working pages are filmed; a take that fails is not delivered.
 */
import { type ActionContext, type PageActionHandler, type PageRecordConfig } from '../core/types';
import { runStandardAction } from '../core/actions';
import { type Page } from 'playwright';

import { waitForPageReady } from '../core/page-ready';
import {
  runA2uiDynamicAction,
  runAgentTriggerAction,
  runGenuiAction,
    runHeadlessThreadsAction,
  runKeyboardSendAction,
  runOpenGenUiAction,
  runPromptOrError,
  runRenderingInAppAction,
  runThreadsDrawerAction,
  runVoiceMicAction,
  SCRIPTED,
} from './pydantic-ai.actions';

/** Keys are page ids from `config/pages.config.ts`. Doctor flags any orphans. */
export const ACTION_MAP: Record<string, PageActionHandler> = {
  voice: runVoiceMicAction, // spoken through the fake mic (fakeMicWav)
  // generative UI pages
  'components-state-actions': runGenuiAction, // #3
  // ✅: answers with a surface only (no assistant text), so the keyboard take's surface-as-reply check.
  components: runKeyboardSendAction,
  a2ui: runA2uiDynamicAction, // #4
  'a2ui-dynamic': runA2uiDynamicAction, // #5
  'rendering-in-app': runRenderingInAppAction, // harness route with agent="my_agent"
  'headless-threads': runHeadlessThreadsAction,
  'a2ui-fixed': runPromptOrError,
  hashbrown: runKeyboardSendAction,
  // ✅ pages with a page-specific take
  'prebuilt-components-copilot-threads-drawer': runThreadsDrawerAction,
  'headless-ui': runKeyboardSendAction,
  'json-render': runKeyboardSendAction,
  'components-catalogs': runKeyboardSendAction,
  'components-surfaces': runKeyboardSendAction,
  'components-theming': runKeyboardSendAction,
  'components-standard-catalog': runKeyboardSendAction,
  'components-from-a2ui': runKeyboardSendAction,
  'components-markdown-mode': runKeyboardSendAction,
  'components-transports': runKeyboardSendAction,
  'open-generative-ui': runOpenGenUiAction,
  'programmatic-control': runAgentTriggerAction,
  'mcp-apps': runPromptOrError,
  'tool-based': runPromptOrError,
  // The slot markers' copy badges are <button>s labelled "Input.SendButton", which the shared
  // chatSubmit selector (button:has-text("Send")) matched: the recorder clicked the badge, not send.
  slots: runKeyboardSendAction,
  // Scripted takes (multimodal attach) override the entries above.
  ...SCRIPTED,
};

export async function executePageAction(
  page: Page,
  config: PageRecordConfig,
  rootPath: string,
  ctx: ActionContext,
): Promise<void> {
  if (!config.docOnly) await waitForPageReady(page, { label: config.id });

  const handler = ACTION_MAP[config.id] ?? runStandardAction;
  await handler(page, config, rootPath, ctx);
}
