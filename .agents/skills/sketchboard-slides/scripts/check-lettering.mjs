/** Read-only checks on the completed pages of a local Sketchboard review. */
import { createRequire } from 'node:module';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';

const { values, positionals } = parseArgs({ allowPositionals: true, options: {
  browser: { type: 'string' }, playwright: { type: 'string' }, help: { type: 'boolean' },
}});
if (values.help || positionals.length !== 1) {
  console.log('node check-lettering.mjs <revision-dir> [--playwright <module-dir>] [--browser <executable>]');
  process.exit(values.help ? 0 : 1);
}
const root = path.resolve(positionals[0]);
const require = createRequire(import.meta.url);
const bundled = path.join(homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const { chromium } = require(values.playwright ? path.resolve(values.playwright) :
  existsSync(bundled) ? bundled : require.resolve('playwright', { paths: [root, process.cwd()] }));
const executablePath = values.browser || [process.env['ProgramFiles(x86)'], process.env.ProgramFiles]
  .filter(Boolean).map(p => path.join(p, 'Microsoft/Edge/Application/msedge.exe')).find(existsSync);

// Project plain SVG labels onto a shared pixel grid. Count painted pixels, not line boxes.
function inspect(svg) {
  const area = svg.getBoundingClientRect();
  const w = Math.ceil(area.width), h = Math.ceil(area.height);
  const owner = new Int32Array(w * h);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const visible = [], flags = [], labels = [...svg.querySelectorAll('text')];
  labels.forEach((el, i) => {
    const style = getComputedStyle(el);
    if (!el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) ||
        !el.getNumberOfChars() || !el.textContent.trim() || style.fill === 'none' || +style.fillOpacity === 0) return;
    visible.push(i);
    if (el.childElementCount || !style.writingMode.startsWith('horizontal')) {
      flags.push({ issue: 'inspect complex lettering manually', text: el.textContent });
      return;
    }
    const at = el.getStartPositionOfChar(0), m = el.getScreenCTM();
    const text = el.textContent, font = style.fontStyle + ' ' + style.fontWeight + ' ' + style.fontSize + ' ' + style.fontFamily;
    const setFont = () => { ctx.font = font; ctx.letterSpacing = style.letterSpacing === 'normal' ? '0px' : style.letterSpacing; };
    setFont();
    const metrics = ctx.measureText(text);
    const x = Math.floor(at.x - metrics.actualBoundingBoxLeft) - 1;
    const y = Math.floor(at.y - metrics.actualBoundingBoxAscent) - 1;
    canvas.width = Math.max(1, Math.ceil(at.x + metrics.actualBoundingBoxRight) - x + 1);
    canvas.height = Math.max(1, Math.ceil(at.y + metrics.actualBoundingBoxDescent) - y + 1);
    setFont();
    ctx.fillText(text, at.x - x, at.y - y);
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    const hits = new Set();
    let clipped = false;
    for (let k = 3; k < pixels.length; k += 4) {
      if (pixels[k] < 96) continue;
      const u = x + ((k >> 2) % canvas.width) + .5, v = y + Math.floor((k >> 2) / canvas.width) + .5;
      const a = Math.floor(m.a*u + m.c*v + m.e - area.left), b = Math.floor(m.b*u + m.d*v + m.f - area.top);
      if (a < 0 || b < 0 || a >= w || b >= h) { clipped = true; continue; }
      const pos = b * w + a;
      if (owner[pos] && owner[pos] !== i + 1) hits.add(owner[pos] - 1);
      owner[pos] = i + 1;
    }
    if (clipped) flags.push({ issue: 'ink beyond slide', text });
    for (const j of hits) flags.push({ issue: 'overlapping ink', text, other: labels[j].textContent });
  });
  const roles = visible.flatMap(index => {
    const el = labels[index];
    if (!el.dataset.lettering) return [];
    return [{index, id: el.id, role: el.dataset.role, style: el.dataset.lettering, text: el.textContent}];
  });
  return { visible, flags, roles };
}

const browser = await chromium.launch({ executablePath, headless: true, args: ['--mute-audio'] });
try {
  const page = await browser.newPage({ offline: true, serviceWorkers: 'block', viewport: { width: 1600, height: 1000 } });
  await page.goto(pathToFileURL(path.join(root, 'review.html')).href, { timeout: 120000 });
  const count = await page.locator('nav button').count();
  if (!count || !await page.locator('#full').count()) throw Error('Expected a paginated Sketchboard review.');
  // Query just the current SVG. Avoid transferring the large embedded timeline or WAVs.
  const session = await page.context().newCDPSession(page);
  let documentId;
  try {
    await session.send('DOM.enable');
    await session.send('CSS.enable');
    documentId = (await session.send('DOM.getDocument', { depth: 0 })).root.nodeId;
  } catch { console.warn('Platform font inspection unavailable.'); }
  const pages = [];
  for (let index = 0; index < count; index++) {
    await page.evaluate(async n => {
      document.querySelectorAll('nav button')[n].click();
      document.querySelector('#full').click();
      document.querySelector('#stage svg').getBoundingClientRect();
      await document.fonts.ready;
    }, index);
    const { visible, flags, roles } = await page.locator('#stage svg').first().evaluate(inspect);
    let fonts = null;
    if (documentId) try {
      const { nodeIds } = await session.send('DOM.querySelectorAll', { nodeId: documentId, selector: '#stage svg text' });
      const used = new Map();
      for (const i of visible) {
        const result = await session.send('CSS.getPlatformFontsForNode', { nodeId: nodeIds[i] });
        const label = roles.find(r => r.index === i);
        if (label) {
          label.fonts = result.fonts.map(f => f.postScriptName || f.familyName);
          const names = label.fonts.join(' ').replace(/[ -]/g, '').toLowerCase();
          const wanted = label.style === 'sketch' ? ['nanumpen', 'segoeprint']
            : ['malgungothic', label.style === 'code' ? 'consolas' : 'arial'];
          if ((/[가-힣]/.test(label.text) && !/malgun|맑은고딕/.test(names) && wanted[0] === 'malgungothic') ||
              (/[가-힣]/.test(label.text) && !/nanumpen|나눔손글씨펜/.test(names) && wanted[0] === 'nanumpen') ||
              (/[A-Za-z0-9]/.test(label.text) && !names.includes(wanted[1]))) {
            flags.push({ issue: 'unexpected font for role', id: label.id, role: label.role,
              style: label.style, fonts: label.fonts });
          }
        }
        for (const font of result.fonts) used.set(font.postScriptName || font.familyName,
          { familyName: font.familyName, postScriptName: font.postScriptName || null });
      }
      fonts = [...used.values()];
    } catch { documentId = null; console.warn('Platform font inspection unavailable.'); }
    pages.push({ page: index + 1, labels: visible.length, fonts, flags, ...(roles.length ? {roles} : {}) });
  }
  console.log(JSON.stringify({ pages, flags: pages.reduce((n, p) => n + p.flags.length, 0) }, null, 2));
} finally {
  await browser.close();
}
