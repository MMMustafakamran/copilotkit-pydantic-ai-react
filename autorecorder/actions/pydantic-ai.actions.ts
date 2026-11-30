import { join } from 'node:path';
import { type Locator, type Page } from 'playwright';
import { type PageActionHandler, type PageRecordConfig, type ActionContext } from '../core/types';
import { sendPrompt, waitForAgentResponseCompletion } from '../core/actions';
import { getGlobalCursorPos, humanGlide, idleNudge, sleep } from '../core/overlays/cursor';
import { glideClick, glideTo } from '../core/glide-click';
import { runStandardAction } from '../core/actions';
import { clickTaskbarApp, ensureOverlays, waitForHydration } from '../core/overlays/taskbar';
import { checkpoint, mark, probeText, surfaceContent } from '../core/timeline';
import { isFast } from '../core/fast';
import { SELECTORS } from '../config/selectors.config';
import { runEnded, waitForUiOrRunEnd } from '../core/run-watch';

/** Probe: the last assistant message's text (null when there is none). Read-only. */
const lastReply = (page: Page) => () => probeText(page.locator(SELECTORS.assistantMessage).last());
/** Probe: the error banner's text once its details are open (null when there is no banner). */
const bannerText = (page: Page) => () =>
  probeText(page.getByText(/^(Show|Hide) Details$/).first().locator('xpath=ancestor::*[3]'));

/**
 * Where the wheel scrolls the doc page itself. docs.copilotkit.ai scrolls a full-height <div>, not
 * the window; code boxes (max-h 600px) and the sidebars have their own scrollbars and would eat the
 * wheel, and the sticky header scrolls nothing. Probe a few points over the article and keep the
 * first whose nearest scrolling ancestor is the page scroller (clientHeight >= 70% of the window and
 * containing the article: the sidebar is tall too).
 */
async function pageWheelPoint(page: Page): Promise<{ x: number; y: number } | null> {
  return page
    .evaluate(() => {
      const art = document.querySelector('article') ?? document.querySelector('main');
      const r = art ? art.getBoundingClientRect() : { left: 300, right: window.innerWidth - 300 };
      const xs = [r.left + 6, r.left + 18, r.right - 8, (r.left + r.right) / 2];
      const h = window.innerHeight;
      const ys = [h * 0.5, h * 0.4, h * 0.62, h * 0.3, h * 0.72];
      const pts: { x: number; y: number }[] = [];
      for (const y of ys) for (const x of xs) pts.push({ x, y });
      for (const p of pts) {
        let el = document.elementFromPoint(p.x, p.y) as HTMLElement | null;
        for (; el && el !== document.body; el = el.parentElement) {
          const oy = getComputedStyle(el).overflowY;
          if ((oy === 'auto' || oy === 'scroll') && el.scrollHeight > el.clientHeight + 4) break;
        }
        if (el && el !== document.body && el.clientHeight >= h * 0.7 && (!art || el.contains(art))) return p;
      }
      return null;
    })
    .catch(() => null);
}

/** The text's centre Y, and the rect of its own (non-page) scroll box if it sits in one. */
async function scrollInfo(target: Locator, text?: string): Promise<{ textY: number | null; inner: { top: number; bottom: number; left: number; right: number } | null }> {
  const textY = text ? await textCentreY(target, text) : null;
  const inner = await target
    .evaluate((el) => {
      const h = window.innerHeight;
      for (let e: HTMLElement | null = el as HTMLElement; e && e !== document.body; e = e.parentElement) {
        const oy = getComputedStyle(e).overflowY;
        if ((oy === 'auto' || oy === 'scroll') && e.scrollHeight > e.clientHeight + 4) {
          if (e.clientHeight >= h * 0.7) return null; // the page scroller
          const r = e.getBoundingClientRect();
          return { top: r.top, bottom: r.bottom, left: r.left, right: r.right };
        }
      }
      return null;
    })
    .catch(() => null);
  return { textY, inner };
}

async function wheelBurst(page: Page, delta: number): Promise<void> {
  const notches = Math.max(2, Math.round(Math.abs(delta) / 100));
  for (let n = 0; n < notches; n++) {
    await page.mouse.wheel(0, delta / notches);
    await sleep(35 + Math.random() * 45);
  }
  await sleep(250 + Math.random() * 400);
}

/**
 * Scroll the way a person does (mouse-wheel bursts, no programmatic jump): wheel the page from a
 * point that scrolls the page until the text is mid-screen; if the text sits in a code box with its
 * own scrollbar, wheel over that box until the line is inside it. Stops when the page can't move
 * further (target near the top/bottom), instead of looping on the spot.
 */
async function wheelIntoView(page: Page, target: Locator, text?: string): Promise<void> {
  const vh = page.viewportSize()?.height ?? 900;
  const mid = vh * 0.5;
  let lastPageY: number | null = null;
  for (let i = 0; i < 60; i++) {
    const box = await target.boundingBox().catch(() => null);
    if (!box) break;
    const { textY, inner } = await scrollInfo(target, text);
    const ty = textY ?? box.y + Math.min(box.height, 120) / 2;
    // 1. The box is on screen but the line is scrolled away inside it: wheel over the box.
    if (inner && inner.top > 60 && inner.bottom < vh - 30 && (ty < inner.top + 24 || ty > inner.bottom - 24)) {
      const cx = inner.left + Math.min(220, (inner.right - inner.left) / 2);
      const cy = (inner.top + inner.bottom) / 2;
      const { x, y } = getGlobalCursorPos();
      if (Math.abs(x - cx) > 40 || Math.abs(y - cy) > 40) await humanGlide(page, cx, cy);
      const want = ty - cy;
      await wheelBurst(page, Math.sign(want) * Math.min(Math.abs(want), 420));
      continue;
    }
    // 2. Otherwise move the page so the line (or the box) sits mid-screen.
    const anchor = inner && (ty < inner.top || ty > inner.bottom) ? (inner.top + inner.bottom) / 2 : ty;
    const off = anchor - mid;
    if (Math.abs(off) < 140) break;
    // Page already at its top or bottom: the line can't get closer to the middle, stop wheeling.
    if (lastPageY !== null && Math.abs(anchor - lastPageY) < 4 && anchor > 70 && anchor < vh - 30) break;
    lastPageY = anchor;
    // No page scroller under the article (e.g. the demo's chat): wheel over the target, kept on screen.
    const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);
    const pt = (await pageWheelPoint(page)) ?? {
      x: clamp(box.x + Math.min(box.width / 2, 260), 120, 1700),
      y: clamp(Math.min(Math.max(box.y + 40, 160), Math.min(box.y + box.height - 20, 900)), 160, 900),
    };
    const { x, y } = getGlobalCursorPos();
    if (Math.abs(x - pt.x) > 60 || Math.abs(y - pt.y) > 60) await humanGlide(page, pt.x, pt.y);
    await wheelBurst(page, Math.sign(off) * Math.min(Math.abs(off), 300 + Math.random() * 200));
  }
  await sleep(600);
}

interface TextSpan { sx: number; sy: number; ex: number; ey: number }

/**
 * Viewport position of `text` inside `target`: first and last character. Code blocks can hold
 * more than one copy of the code (one per colour theme, the others hidden), so every match is
 * tried and the first one that is actually rendered wins.
 */
async function locateText(target: Locator, text: string): Promise<TextSpan | null> {
  // Plain loops only: tsx wraps nested named functions in a `__name` helper that does not exist
  // inside the page, which made this evaluate throw and silently fall back.
  return target
    .evaluate((el, needle) => {
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      const nodes: Text[] = [];
      let full = '';
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        nodes.push(n as Text);
        full += (n as Text).data;
      }
      // Prose wraps in the source (a newline + indent where the needle has one space), so any
      // run of whitespace in the needle matches any run of whitespace on the page.
      const pattern = new RegExp(
        needle.split(/\s+/).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s+'),
        'g',
      );
      for (let m = pattern.exec(full); m; m = pattern.exec(full)) {
        const at = m.index;
        pattern.lastIndex = at + 1;
        const rects: DOMRect[] = [];
        for (const pos of [at, at + m[0].length - 1]) {
          let acc = 0;
          for (const node of nodes) {
            if (pos < acc + node.data.length) {
              const r = document.createRange();
              r.setStart(node, pos - acc);
              r.setEnd(node, Math.min(pos - acc + 1, node.data.length));
              const b = r.getBoundingClientRect();
              if (b.width > 0 && b.height > 0) rects.push(b);
              break;
            }
            acc += node.data.length;
          }
        }
        if (rects.length === 2) {
          const [s, e] = rects;
          return { sx: s.left + 1, sy: s.top + s.height / 2, ex: e.right - 1, ey: e.top + e.height / 2 };
        }
      }
      return null;
    }, text)
    .catch((err) => {
      console.warn(`   ⚠️ locateText failed: ${String(err).slice(0, 160)}`);
      return null;
    });
}

async function textCentreY(target: Locator, text: string): Promise<number | null> {
  return (await locateText(target, text))?.sy ?? null;
}

/**
 * Prompt, then whichever comes first: CopilotKit's run-error banner (open its details so the
 * error is readable and stop there, as a person would) or a normal reply.
 */
const promptOrError: PageActionHandler = async (page, config, root, ctx) => {
  const input = page.locator('textarea').first();
  if (!(await input.isVisible().catch(() => false))) {
    // No chat on the page (e.g. the page crashed): let the standard take record and report it.
    await runStandardAction(page, config, root, ctx);
    return;
  }
  const msgCount = await sendPrompt(page, config.prompt, { timeoutMs: 15000 });
  const errored = await Promise.race([
    errorBanner(page).waitFor({ state: 'visible', timeout: 180000 }).then(() => true),
    waitForAgentResponseCompletion(page, 2500, msgCount).then(() => false),
  ]).catch(() => false);
  if (errored) {
    mark('error');
    await showErrorBanner(page);
    void checkpoint('error', 'run error details visible', bannerText(page));
    ctx.fail('The run failed with an error banner (see the details shown in the clip).');
    return;
  }
  // MCP Apps answer with the app's iframe and often no assistant text: a sized, visible frame
  // counts as the reply too (polled a few seconds while it loads).
  let frame: string | null = null;
  for (let i = 0; i < 10 && !frame && !(await lastReply(page)()); i++) {
    frame = await frameShown(page);
    if (!frame) await sleep(1000);
  }
  void checkpoint('reply', 'agent reply rendered', async () => (await lastReply(page)()) ?? (await frameShown(page)));
  await sleep(2500);
};

/** The prompt take; stops at an error banner so the take fails fast. */
export const runPromptOrError: PageActionHandler = promptOrError;
/**
 * CopilotKit's run-error banner sits at the bottom edge, partly under the recorder's taskbar.
 * Open its details so the viewer can read the actual error (presentation only, app untouched).
 */
function errorBanner(page: Page) {
  return page.getByText('Show Details', { exact: true }).first();
}

async function showErrorBanner(page: Page): Promise<void> {
  const details = errorBanner(page);
  if (await details.isVisible().catch(() => false)) {
    await glideClick(page, details);
    await sleep(5000);
  } else {
    await sleep(3000);
  }
}

/**
 * Send by keyboard (click the box, type, Enter) instead of the recorder's click-the-send-button
 * path. On these full-height chat pages the recorder's send never reached the runtime (no user
 * message appeared), while type + Enter works on the same page. Then wait for the reply as usual.
 */
const RENDERS_SURFACE = (id: string) => /^components/.test(id);
const keyboardSend: PageActionHandler = async (page, config, _root, ctx) => {
  const { getAssistantMessageCount } = await import('../core/actions');
  const input = page.locator('textarea:visible, [contenteditable="true"]:visible').first();
  await input.waitFor({ state: 'visible', timeout: 60000 });
  await sleep(2000);
  const before = await getAssistantMessageCount(page);
  const surfacesBefore = await page.evaluate(() => document.querySelectorAll('[data-generative-ui-surface], .a2ui-surface').length).catch(() => 0);
  await glideClick(page, input);
  await sleep(300);
  await page.keyboard.type(config.prompt, { delay: 45 });
  await sleep(400);
  if (!(await input.inputValue().catch(() => config.prompt)).trim()) await input.fill(config.prompt);
  const sentAt = Date.now();
  await page.keyboard.press('Enter');
  const errored = await Promise.race([
    errorBanner(page).waitFor({ state: 'visible', timeout: 180000 }).then(() => true),
    waitForAgentResponseCompletion(page, 2500, before).then(() => false),
    // Generative-UI pages often answer with a surface only (no assistant text), which the
    // text-based reply check never sees. A new surface counts as the reply.
    // Gives up once the agent run ended and the screen stayed still (core/run-watch.ts); 180 s cap.
    waitForUiOrRunEnd(
      page,
      page.waitForFunction(
        (n) => document.querySelectorAll('[data-generative-ui-surface], .a2ui-surface').length > n,
        surfacesBefore,
        { timeout: 180000, polling: 500 },
      ),
      { timeoutMs: 180000, sinceT: sentAt },
    ).then(async (r) => {
      if (r.ui) { await sleep(6000); return false; }
      return null; // run over, nothing rendered: the reply checkpoint fails below
    }),
  ]).catch((e) => {
    ctx.fail(`No reply after a keyboard send: ${String(e).slice(0, 160)}`);
    return null;
  });
  if (errored) {
    mark('error');
    await showErrorBanner(page);
    void checkpoint('error', 'run error details visible', bannerText(page));
    ctx.fail('The run failed with an error banner (see the details shown in the clip).');
    return;
  }
  // A reply is either assistant text or a new generative-UI surface; record both.
  void checkpoint('reply', 'agent reply rendered', lastReply(page), { ok: (seen) => errored === false || seen !== null });
  // Only the Components pages render a surface. Hashbrown / JSON Render draw inside the assistant
  // message and the threads / shared-state pages render none, so a surface check there always
  // failed.
  // Labelled 'genui', not 'surface': core's surface check skips a surface whose own box has no size
  // (CopilotKit's surface root is a zero-size wrapper), so it called every rendered card empty.
  // The check here is as strict: a new surface counts only with visible text or sized media inside.
  // The reply text can finish before the surface paints: give the surface up to 30 s, as a person
  // would wait, before checking it.
  if (RENDERS_SURFACE(config.id)) {
    for (let i = 0; i < 30 && (await newSurfacesShown(page, surfacesBefore)).shown === 0; i++) await sleep(1000);
  }
  if (RENDERS_SURFACE(config.id)) void checkpoint('genui', 'generative-UI surface rendered with visible content', async () => {
    const s = await newSurfacesShown(page, surfacesBefore);
    return s.added > 0 && s.shown > 0 ? `${s.added} new surface(s), ${s.shown} with visible content (root box ${s.rootBox})` : null;
  });
  await sleep(2500);
};

/**
 * New generative-UI surfaces since `before` and how many of them show something: visible text, or a
 * sized svg / canvas / img / button / input / iframe inside. Read-only. `rootBox` is the first new
 * surface's own size, logged to show why core's box-based check misses these.
 */
async function newSurfacesShown(page: Page, before: number): Promise<{ added: number; shown: number; rootBox: string }> {
  return page.evaluate(({ sel, n }) => {
    const fresh = Array.from(document.querySelectorAll(sel)).slice(n);
    const shown = fresh.filter((el) => {
      if (((el as HTMLElement).innerText || '').trim()) return true;
      return Array.from(el.querySelectorAll('svg, canvas, img, button, input, iframe')).some((m) => {
        const r = m.getBoundingClientRect();
        return r.width * r.height >= 100;
      });
    }).length;
    const r = fresh[0]?.getBoundingClientRect();
    return { added: fresh.length, shown, rootBox: r ? `${Math.round(r.width)}x${Math.round(r.height)}` : '-' };
  }, { sel: '[data-generative-ui-surface], .a2ui-surface', n: before }).catch(() => ({ added: 0, shown: 0, rootBox: '-' }));
}

/** A visible, sized iframe (an MCP app's widget) on the page; null when there is none. Read-only. */
async function frameShown(page: Page): Promise<string | null> {
  return page.evaluate(() => {
    for (const f of Array.from(document.querySelectorAll('iframe'))) {
      const r = f.getBoundingClientRect();
      const cs = getComputedStyle(f);
      if (r.width >= 200 && r.height >= 100 && cs.visibility !== 'hidden' && cs.display !== 'none') {
        return `app frame rendered (${Math.round(r.width)}x${Math.round(r.height)})`;
      }
    }
    return null;
  }).catch(() => null);
}
export const runKeyboardSendAction: PageActionHandler = keyboardSend;
// ---------------------------------------------------------------------------------------------
// Scripted takes: pages whose feature only shows after an interaction (change a setting, attach a
// file, toggle state) or whose doc page must be shown failing before the harness route.
// ---------------------------------------------------------------------------------------------
type Step =
  | { goto: string; holdMs?: number }
  | { click: string; holdMs?: number; optional?: boolean }
  | { select: number; value: string }
  | { prompt: string }
  | { waitText: string; timeoutMs?: number }
  | { waitGone: string; timeoutMs?: number }
  | { press: string; holdMs?: number }
  | { attach: string; holdMs?: number }
  | { holdMs: number };

const BASE = process.env.FRONTEND_URL || 'http://localhost:3220';

function scripted(steps: Step[]): PageActionHandler {
  return async (page, config, root, ctx) => {
    for (const s of steps) {
      if ('goto' in s) {
        // A second route is a new demo segment.
        mark('demo', s.goto);
        await page.goto(BASE + s.goto, { waitUntil: 'load' }).catch(() => {});
        await sleep(s.holdMs ?? 4000);
      } else if ('click' in s) {
        const el = page.getByText(s.click, { exact: false }).first();
        // optional: a control that only shows sometimes (the dev inspector's hide button); absent = skip, not a 60 s stall.
        const seen = await el.waitFor({ state: 'visible', timeout: s.optional ? 6000 : 60000 }).then(() => true).catch((e) => {
          if (s.optional) return false;
          throw e;
        });
        if (!seen) continue;
        await glideClick(page, el);
        await sleep(s.holdMs ?? 1500);
      } else if ('select' in s) {
        const el = page.locator('select').nth(s.select);
        await glideTo(page, el, 600);
        await el.selectOption(s.value);
        await sleep(1200);
      } else if ('press' in s) {
        // Send what is already in the composer (e.g. text the page itself inserted).
        await page.locator('textarea').first().focus().catch(() => {});
        await page.keyboard.press(s.press);
        await sleep(s.holdMs ?? 1500);
      } else if ('attach' in s) {
        // The doc's own path: the chat's + button -> "Add attachments" -> pick a file (repo-relative).
        mark('click', 'attach');
        await glideClick(page, page.locator('[data-testid="copilot-add-menu-button"]').first());
        await sleep(900);
        const chooser = page.waitForEvent('filechooser', { timeout: 15000 });
        await glideClick(page, page.getByRole('menuitem', { name: /add attachments/i }).first());
        const fc = await chooser;
        await fc.setFiles(join(root, s.attach));
        const chip = await page.locator('[data-testid="copilot-attachment-queue"] img').first()
          .waitFor({ state: 'visible', timeout: 15000 }).then(() => true).catch(() => false);
        void checkpoint('attach', 'attachment preview above the input', async () => (chip ? s.attach : null));
        if (!chip) ctx.fail(`The attachment ${s.attach} never showed in the input.`);
        await sleep(s.holdMs ?? 2500);
      } else if ('prompt' in s) {
        await keyboardSend(page, { ...config, prompt: s.prompt }, root, ctx);
      } else if ('waitText' in s) {
        const ok = await page.getByText(s.waitText, { exact: false }).first()
          .waitFor({ state: 'visible', timeout: s.timeoutMs ?? 120000 }).then(() => true).catch(() => false);
        void checkpoint('text', `"${s.waitText}" visible`, () => probeText(page.getByText(s.waitText, { exact: false })));
        if (!ok) ctx.fail(`Expected "${s.waitText}" on screen; it never appeared.`);
        await sleep(2500);
      } else if ('waitGone' in s) {
        await page.getByText(s.waitGone, { exact: false }).first()
          .waitFor({ state: 'hidden', timeout: s.timeoutMs ?? 240000 }).catch(() => ctx.fail(`"${s.waitGone}" never finished.`));
        const gone = s.waitGone;
        void checkpoint('done', `"${gone}" finished (no longer visible)`, async () =>
          !(await page.getByText(gone, { exact: false }).first().isVisible().catch(() => false)));
        await sleep(4000);
      } else {
        await sleep(s.holdMs);
      }
    }
  };
}
export const SCRIPTED: Record<string, PageActionHandler> = {
  // The doc's attach path (+ button, pick a file), not the showcase's "Try with sample image"
  // button (that click attaches nothing).
  multimodal: scripted([
    { attach: 'frontend/public/demo-files/sample.png', holdMs: 2500 },
    { prompt: 'What is in this image?' },
  ]),
};

const SURFACE_SEL = '[data-generative-ui-surface], .a2ui-surface';
const surfaceCount = (page: Page) =>
  page.evaluate((sel) => document.querySelectorAll(sel).length, SURFACE_SEL).catch(() => 0);

/** Send the prompt, wait for the run to end, then check that generated UI rendered. */
const genuiTake: PageActionHandler = async (page, config, _root, ctx) => {
  const input = page.locator('textarea:visible, [contenteditable="true"]:visible').first();
  await input.waitFor({ state: 'visible', timeout: 60000 });
  await sleep(2000);
  const before = await surfaceCount(page);
  const seenWarn: { text: string | null } = { text: null };
  page.on('console', (m) => {
    const text = m.text();
    if (seenWarn.text === null && /render_ui/.test(text) && /rendered nothing/.test(text)) seenWarn.text = text;
  });
  // The run is one streamed POST to the runtime (/api/copilotkit/agent/<id>/run); it finishes
  // when the agent run ends, whatever the agent sent.
  // core/run-watch.ts also reads the stream: RUN_FINISHED / RUN_ERROR end it even when the
  // connection stays open.
  const sentAt = Date.now();
  const runDone = runEnded(page, sentAt, 180000).then((e) => !!e);
  await glideClick(page, input);
  await sleep(300);
  await page.keyboard.type(config.prompt, { delay: 45 });
  await sleep(400);
  await page.keyboard.press('Enter');
  const appeared = waitForUiOrRunEnd(
    page,
    page.waitForFunction(
      ({ sel, n }) => document.querySelectorAll(sel).length > n,
      { sel: SURFACE_SEL, n: before },
      { timeout: 180000, polling: 500 },
    ),
    { timeoutMs: 180000, sinceT: sentAt },
  ).then((r) => (r.ui ? ('surface' as const) : null));
  const first = await Promise.race([
    appeared,
    runDone.then(() => 'done' as const),
    errorBanner(page).waitFor({ state: 'visible', timeout: 180000 }).then(() => 'error' as const).catch(() => null),
  ]);
  if (first === 'error') {
    mark('error');
    await showErrorBanner(page);
    void checkpoint('error', 'run error details visible', bannerText(page));
    ctx.fail('The run failed with an error banner (see the details shown in the clip).');
    return;
  }
  // The run ended: give the UI time to finish rendering, as a person would wait.
  if (first !== 'surface') await Promise.race([appeared, sleep(10000)]);
  await sleep(first === 'surface' ? 6000 : 1500);
  const after = await surfaceCount(page);
  // An empty surface container is not a rendered surface. Count only surfaces that show something.
  // core surfaceContent() skips a surface whose outer box has no size (display: contents wrapper):
  // it would call a rendered chart card empty. Look inside instead: any
  // surface with visible text or a sized svg / button / img counts. Give it up to 15 s to paint.
  const shownNow = () =>
    page.evaluate((sel) => Array.from(document.querySelectorAll(sel)).filter((el) => {
      if (((el as HTMLElement).innerText || '').trim()) return true;
      return Array.from(el.querySelectorAll('svg, canvas, img, button, input')).some((m) => {
        const r = m.getBoundingClientRect();
        return r.width * r.height >= 100;
      });
    }).length, SURFACE_SEL).catch(() => 0);
  let shown = await shownNow();
  for (let i = 0; i < 15 && shown === 0 && after > before; i++) {
    await sleep(1000);
    shown = await shownNow();
  }
  void surfaceContent;
  const reply = await lastReply(page)();
  void checkpoint('reply', 'agent reply text', async () => reply);
  void checkpoint('surface', 'generative-UI surface rendered', async () =>
    after > before ? `${after - before} new surface(s)` : null,
  );
  if (after > before && shown > 0) {
    ctx.warn('A generative-UI surface rendered in this take: the known failure did not reproduce.');
    await sleep(2500);
    return;
  }
  // Rest on the result so the viewer can see that nothing rendered.
  mark('error');
  const last = page.locator(SELECTORS.assistantMessage).last();
  if (await last.isVisible().catch(() => false)) await glideTo(page, last, 2500);
  else await sleep(2500);
  await idleNudge(page);
  await sleep(1500);
  const seen = seenWarn.text;
  ctx.fail(
    seen
      ? `Nothing rendered. Browser console: ${seen.slice(0, 220)}`
      : `Nothing rendered: no generative-UI component after the run finished (reply: ${JSON.stringify((reply ?? '').slice(0, 120))}).`,
  );
};

/** Send the prompt and check that a generated surface rendered. */
export const runGenuiAction: PageActionHandler = genuiTake;
/** True for the POST that carries an agent run (REST `/agent/<id>/run` or the single endpoint). */
function isRunRequest(r: import('playwright').Request): boolean {
  if (r.method() !== 'POST' || !/copilotkit/.test(r.url())) return false;
  if (/\/agent\/[^/]+\/run/.test(r.url())) return true;
  return /"method"\s*:\s*"agent\/run"/.test(r.postData() ?? '');
}

/**
 * Type the prompt and send it with Enter; resolves when the agent run's POST finishes.
 * Enter is ignored while the chat is still connecting to its runtime (the prompt stays in the
 * box), so it is pressed again, the way a person would, until the box clears.
 */
async function sendAndAwaitRun(page: Page, prompt: string, timeoutMs: number): Promise<boolean> {
  const input = page.locator('textarea:visible, [contenteditable="true"]:visible').first();
  await input.waitFor({ state: 'visible', timeout: 60000 });
  await sleep(2000);
  // Run end from core/run-watch.ts (stream events or the POST finishing); timeoutMs is the cap.
  void isRunRequest;
  const runDone = runEnded(page, Date.now(), timeoutMs).then((e) => !!e);
  await glideClick(page, input);
  await sleep(300);
  await page.keyboard.type(prompt, { delay: 45 });
  await sleep(400);
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press('Enter');
    await sleep(2500);
    const left = (await input.inputValue().catch(() => '')).trim();
    if (!left) break;
    await input.focus().catch(() => {});
    await sleep(1500);
  }
  return runDone;
}

/** Wait until the page text stops changing for `quietMs` (max `maxMs`). */
async function waitForQuiet(page: Page, quietMs: number, maxMs: number): Promise<void> {
  const start = Date.now();
  let last = '';
  let since = Date.now();
  while (Date.now() - start < maxMs) {
    const now = await page.evaluate(() => document.body.innerText).catch(() => '');
    if (now !== last) {
      last = now;
      since = Date.now();
    } else if (Date.now() - since >= quietMs) return;
    await sleep(1000);
  }
}
// #34: on 1.85.0 the renderer fails with "A2UI render error: Cannot read properties of undefined
// (reading 'map')"; older runs showed "Unable to display Card ...". Either one is
// the failure.
const UNABLE_RE = /Unable to display|A2UI render error/i;

/** Dynamic Schema A2UI: the generated surface must render without A2UI render errors. */
const a2uiDynamicTake: PageActionHandler = async (page, config, _root, ctx) => {
  const done = await sendAndAwaitRun(page, config.prompt, 180000);
  // The surface finishes rendering after the stream closes: wait until the chat stops changing.
  await waitForQuiet(page, 8000, 60000);
  const errs = page.getByText(UNABLE_RE);
  const n = await errs.count();
  const quotes: string[] = [];
  for (let i = 0; i < n && quotes.length < 4; i++) {
    const t = ((await errs.nth(i).innerText().catch(() => '')) || '').trim();
    if (t && !quotes.includes(t)) quotes.push(t.split('\n')[0]);
  }
  void checkpoint('run', 'agent run finished', async () => done);
  void checkpoint('surface', 'A2UI surface rendered', async () => {
    const s = await surfaceCount(page);
    return s > 0 ? `${s} surface(s)` : null;
  });
  void checkpoint('render', 'no A2UI render errors ("A2UI render error" / "Unable to display")', async () => (quotes.length ? quotes.join(' | ') : null), {
    ok: (seen) => !seen,
  });
  if (quotes.length) {
    mark('error');
    const first = errs.first();
    // Scroll only when the first error is off screen (the chat usually shows it already).
    const box = await first.boundingBox().catch(() => null);
    if (!box || box.y < 0 || box.y + box.height > 950) await wheelIntoView(page, first, undefined);
    await glideTo(page, first, 3000);
    await idleNudge(page);
    if (n > 1) await glideTo(page, errs.nth(n - 1), 3000);
    await sleep(1500);
    ctx.fail(`Generated components failed to render: ${quotes.join(' | ').slice(0, 300)}`);
    return;
  }
  if (!done) ctx.fail('The agent run never finished (3 min).');
  if ((await surfaceCount(page)) === 0) ctx.fail('No A2UI surface rendered after the run.');
  await sleep(3000);
};
export const runA2uiDynamicAction: PageActionHandler = a2uiDynamicTake;

/**
 * Open Generative UI (✅): the visualiser streams in for a minute or more ("Building ..." /
 * "Rendering bars ..." over a spinner). A take must not stop on the first streamed
 * line. Wait for the whole agent run (its POST), then for the chat and the iframe to settle, so the
 * clip ends on the finished visualiser.
 */
const openGenUiTake: PageActionHandler = async (page, config, _root, ctx) => {
  const done = await sendAndAwaitRun(page, config.prompt, 300000);
  await waitForQuiet(page, 8000, 90000);
  const frame = page.locator('iframe').last();
  const hasFrame = await frame.isVisible().catch(() => false);
  if (hasFrame) {
    // The iframe paints its content after the HTML lands; give it time, then rest on it.
    await sleep(8000);
    await glideTo(page, frame, 2500);
    await idleNudge(page);
  }
  void checkpoint('run', 'agent run finished', async () => done);
  void checkpoint('surface', 'visualiser iframe rendered', async () => (hasFrame ? 'iframe visible' : null));
  void checkpoint('reply', 'agent reply rendered', lastReply(page));
  if (!done) ctx.fail('The agent run never finished (5 min).');
  else if (!hasFrame) ctx.fail('The run finished but no generated UI (iframe) is on screen.');
  await sleep(5000);
};
export const runOpenGenUiAction: PageActionHandler = openGenUiTake;

// ---------------------------------------------------------------------------------------------
// Render agent state in your app (#1): the doc's page (provider with no agent, Canvas calls
// useAgent() with no id) crashes with "useAgent: Agent 'default' not found after runtime sync".
// Then the harness copy (agent="my_agent") shows the canvas working.
// ---------------------------------------------------------------------------------------------
const CRASH_TEXT = 'Reload to try again';
const renderingInAppTake: PageActionHandler = async (page, config, root, ctx) => {
  const crashed = await page.getByText(CRASH_TEXT).first()
    .waitFor({ state: 'visible', timeout: 45000 }).then(() => true).catch(() => false);
  void checkpoint('crash', 'the doc page crashes ("This page couldn\'t load")', () => probeText(page.getByText(CRASH_TEXT)));
  if (crashed) {
    mark('error');
    await glideTo(page, page.getByText(CRASH_TEXT).first(), 2500);
    await idleNudge(page);
    await sleep(5000);
    ctx.fail("The doc's page crashes: useAgent: Agent 'default' not found after runtime sync (quickstart registers only my_agent).");
  } else {
    const title = await probeText(page.locator('main.canvas h1'));
    ctx.warn(`The doc's page did not crash this time (canvas title: ${JSON.stringify(title)}).`);
  }
  await scripted([
    { goto: '/shared-state/rendering-in-app/harness', holdMs: 6000 },
    { waitText: 'Project launch', timeoutMs: 30000 },
    { prompt: 'Hi! What can you see?' },
  ])(page, config, root, ctx);
};
/**
 * ✅ (minor: add agent="my_agent" to the provider). The route is the harness
 * copy with that one fix; the verbatim page stays in the repo.
 */
export const runRenderingInAppAction: PageActionHandler = scripted([
  { waitText: 'Project launch', timeoutMs: 30000 },
  { prompt: 'Hi! What can you see?' },
]);
// ---------------------------------------------------------------------------------------------
// Threads pages (they need a valid Intelligence key, QA-RULES §9a).
// ---------------------------------------------------------------------------------------------
const DRAWER_ROW = 'copilotkit-threads-drawer li[role="option"][data-thread-id]';

/** Threads Drawer: chat once, the thread shows in the drawer, start a new one, reopen the old one. */
const threadsDrawerTake: PageActionHandler = async (page, config, root, ctx) => {
  const rowsBefore = await page.locator(DRAWER_ROW).count();
  await keyboardSend(page, config, root, ctx);
  const listed = await page
    .waitForFunction((n) => (document.querySelector('copilotkit-threads-drawer')?.shadowRoot
      ?.querySelectorAll('li[role="option"][data-thread-id]').length ?? 0) > n, rowsBefore, { timeout: 30000, polling: 500 })
    .then(async () => (await page.locator(DRAWER_ROW).count()) > rowsBefore)
    .catch(() => false);
  void checkpoint('thread', 'the new thread is listed in the drawer', async () => `${await page.locator(DRAWER_ROW).count()} row(s)`, {
    ok: () => listed,
  });
  if (!listed) {
    ctx.fail('The drawer did not list the new conversation.');
    return;
  }
  await sleep(4000); // the auto-generated thread name fills in
  const first = page.locator(DRAWER_ROW).first();
  await glideTo(page, first, 2000);
  mark('click', 'New Conversation');
  await glideClick(page, page.getByText('New Conversation', { exact: true }).first());
  const reset = await page.getByText('How can I help you today?').first()
    .waitFor({ state: 'visible', timeout: 15000 }).then(() => true).catch(() => false);
  void checkpoint('new', '"New Conversation" resets the chat', async () => reset);
  if (!reset) ctx.fail('"New Conversation" did not reset the chat.');
  await sleep(2500);
  mark('click', 'reopen thread');
  await glideClick(page, page.locator(DRAWER_ROW).first());
  const replayed = await page.getByText(config.prompt, { exact: false }).first()
    .waitFor({ state: 'visible', timeout: 20000 }).then(() => true).catch(() => false);
  void checkpoint('replay', 'selecting the thread replays its history', () => probeText(page.getByText(config.prompt, { exact: false })));
  if (!replayed) ctx.fail('Selecting the thread did not replay its conversation.');
  await sleep(4000);
};
export const runThreadsDrawerAction: PageActionHandler = threadsDrawerTake;

/** Headless Threads: chat once, the sidebar built with useThreads must list the thread. */
const headlessThreadsTake: PageActionHandler = async (page, config, root, ctx) => {
  await keyboardSend(page, config, root, ctx);
  // Threads appear in the sidebar as "<name>" + Rename / Archive buttons (the doc's ThreadSidebar).
  const rename = page.getByRole('button', { name: 'Rename' });
  const listed = await rename.first().waitFor({ state: 'visible', timeout: 30000 }).then(() => true).catch(() => false);
  void checkpoint('thread', 'the sidebar lists the thread (Rename / Archive row)', async () => `${await rename.count()} row(s)`, {
    ok: () => listed,
  });
  if (listed) {
    await glideTo(page, rename.first(), 3000);
    await sleep(3000);
    return;
  }
  // Reload, as a person would, to check the list is not just late.
  mark('demo', 'reload');
  await page.reload({ waitUntil: 'load' }).catch(() => {});
  await ensureOverlays(page, 'chrome').catch(() => {});
  await sleep(8000);
  const after = await rename.count();
  void checkpoint('thread-reload', 'after a reload the sidebar lists the thread', async () => `${after} row(s)`, { ok: () => after > 0 });
  if (after === 0) {
    ctx.fail('The chat replied, but the useThreads sidebar lists no threads .');
  }
  await sleep(3000);
};
// ✅ (provider agent renamed to "default", HARNESS).
export const runHeadlessThreadsAction: PageActionHandler = headlessThreadsTake;
/** Shared state streaming (Python): the agent writes into the Document pane, not the chat. Wait for the pane text. */
export const runDocumentStreamAction: PageActionHandler = async (page, config, _root, ctx) => {
  const pane = page.locator('main').first();
  await pane.waitFor({ state: 'visible', timeout: 60000 });
  const before = ((await pane.innerText().catch(() => '')) || '').length;
  await sendPrompt(page, config.prompt, { timeoutMs: 15000 });
  mark('action');
  let last = before, stable = 0;
  for (let i = 0; i < 90 && stable < 4; i++) {
    await sleep(1000);
    const n = ((await pane.innerText().catch(() => '')) || '').length;
    stable = n > before + 60 && n === last ? stable + 1 : 0;
    last = n;
  }
  void checkpoint('document', 'Document pane filled by the streamed state', () => pane.innerText().catch(() => ''));
  if (last <= before + 60) ctx.fail('The Document pane never filled (no streamed state).');
  await sleep(2500);
};

/** Programmatic control: click the page's "Run agent" button, wait for the agent's reply. */
export const runAgentTriggerAction: PageActionHandler = async (page, _config, _root, ctx) => {
  const btn = page.getByRole('button', { name: 'Run agent' }).first();
  await btn.waitFor({ state: 'visible', timeout: 60000 });
  await sleep(2000);
  mark('click');
  const before = await (await import('../core/actions')).getAssistantMessageCount(page);
  await glideClick(page, btn);
  const ok = await waitForAgentResponseCompletion(page, 2500, before).then(() => true).catch(() => false);
  void checkpoint('reply', 'agent reply after Run agent', lastReply(page));
  if (!ok) ctx.fail('No agent reply after clicking "Run agent".');
  await sleep(2500);
};

/**
 * Voice: the demo uses the real mic. The take's browser plays `fakeMicWav` (pages config) as its
 * microphone (Chromium fake-media flags); click Transcribe, let the prompt play, click Finish, the
 * runtime's transcription service fills the composer, then send it and wait for the reply.
 */
export const runVoiceMicAction: PageActionHandler = async (page, _config, _root, ctx) => {
  const startBtn = page.locator('button[aria-label="Transcribe"]').first();
  const finishBtn = page.locator('button[aria-label="Finish"]').first();
  const input = page.locator('[data-testid="copilot-chat-textarea"], textarea').first();
  const assistant = SELECTORS.assistantMessage;
  if (!(await startBtn.waitFor({ state: 'visible', timeout: 30000 }).then(() => true, () => false))) {
    mark('error', 'no mic button in the composer');
    ctx.fail('No mic (Transcribe) button in the composer: the runtime does not report audioFileTranscriptionEnabled.');
    return;
  }
  const msgCount = await page.locator(assistant).count();
  await glideClick(page, startBtn);
  mark('action', 'mic on: speaking the prompt');
  await finishBtn.waitFor({ state: 'visible', timeout: 10000 }).catch(() => {});
  await sleep(4000); // the wav: 0.3 s lead-in, ~2 s of speech, then silence
  await glideClick(page, finishBtn);
  mark('action', 'mic off: transcribing');
  let text = '';
  const until = Date.now() + 45000;
  while (Date.now() < until && !text) {
    text = (await input.inputValue().catch(() => '')).trim();
    if (!text) await sleep(500);
  }
  console.log(`   🎙️ Transcribed: "${text}"`);
  if (!text) {
    mark('error', 'transcription left the composer empty');
    ctx.fail('Nothing was transcribed into the composer.');
    return;
  }
  await glideTo(page, input, 1500);
  await glideClick(page, page.locator(SELECTORS.chatSubmit).first());
  await waitForAgentResponseCompletion(page, 3000, msgCount, undefined, {
    startTimeoutMs: ctx.timeouts.replyStartMs,
    streamTimeoutMs: ctx.timeouts.replyStreamMs,
  }).catch((e) => ctx.warn(`Reply did not complete cleanly: ${String(e).slice(0, 160)}`));
  const reply = (await page.locator(assistant).last().innerText().catch(() => '')).trim();
  console.log(`   💬 Reply: "${reply.slice(0, 200)}"`);
  if (!reply) ctx.fail(`No reply to the transcribed prompt "${text}".`);
  await glideTo(page, page.locator(assistant).last(), 2500);
};
