/** Capture the local paginated and continuous Sketchboard players for visual review. */
import { createRequire } from 'node:module';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, readdir, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

const { values, positionals } = parseArgs({ allowPositionals: true, options: {
  mobile: { type: 'boolean' }, motion: { type: 'boolean' }, out: { type: 'string' },
  playwright: { type: 'string' }, browser: { type: 'string' }, help: { type: 'boolean' },
}});
if (values.help || positionals.length !== 1) {
  console.log('node review-frames.mjs <revision-dir> [--mobile] [--motion] [--out <new-dir>] [--playwright <module-dir>] [--browser <exe>]');
  process.exit(values.help ? 0 : 1);
}
const root = path.resolve(positionals[0]);
const html = path.join(root, 'review.html');
const digest = async () => createHash('sha256').update(await readFile(html)).digest('hex');
const sha256 = await digest();
const require = createRequire(import.meta.url);
const bundled = path.join(homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const { chromium } = require(values.playwright ? path.resolve(values.playwright)
  : existsSync(bundled) ? bundled : require.resolve('playwright', { paths: [process.cwd(), root] }));
const executablePath = values.browser || [
  process.env['ProgramFiles(x86)'] && path.join(process.env['ProgramFiles(x86)'], 'Microsoft/Edge/Application/msedge.exe'),
  process.env.ProgramFiles && path.join(process.env.ProgramFiles, 'Google/Chrome/Application/chrome.exe'),
].find(file => file && existsSync(file));

// A player can sound right even when the matching native package would silently omit its audio.
async function inspectPackage(page) {
  const config = path.join(root, 'animations.json');
  if (!existsSync(config)) return null;
  const cues = JSON.parse((await readFile(config, 'utf8')).replace(/^\uFEFF/, '')).slides;
  const slides = JSON.parse(await page.locator('script#slides').textContent());
  const ids = slides.map(slide => slide.id);
  const warnings = [];
  for (const [dir, ext] of [['scenes', '.excalidraw'], ['animation', '.excanim'], ['svg_output', '.svg'], ['notes', '.md']]) {
    const folder = path.join(root, dir);
    const files = existsSync(folder) ? (await readdir(folder)).filter(f => f.endsWith(ext)).sort() : [];
    if (files.length !== ids.length || files.some((file, i) => file !== ids[i] + ext))
      warnings.push(dir + ' does not match the review page order or names');
  }
  for (const { id, pen, audioData } of slides) {
    if (!cues?.[id]) warnings.push(id + ' has no slide animation configuration');
    if (!pen) continue;
    const groups = Object.keys(cues?.[id]?.groups ?? {});
    if (!groups.length || groups.some(key => !/^ink-.+-(left|right|up|down|fade)$/.test(key)))
      warnings.push(id + ' has incompatible native ink groups. Check Wipes and audio before release.');
    if (!/^[a-zA-Z0-9_-]+$/.test(id)) { warnings.push('Cannot match the WAV for page ' + id); continue; }
    const wav = path.join(root, 'media', id + '-pen.wav');
    if (!existsSync(wav)) warnings.push(id + ' is missing its pen WAV');
    else if (!audioData) warnings.push(id + ' has no embedded review WAV');
    else if (audioData !== 'data:audio/wav;base64,' + (await readFile(wav)).toString('base64'))
      warnings.push(id + ' review audio differs from its release WAV');
  }
  return warnings;
}

// These are the two local review-template.html formats. A chapter ends just before the next seek point.
function samplePlan(includeMotion) {
  if (window.lessonQC) {
    const state = window.lessonQC.state();
    const data = JSON.parse(document.querySelector('#lesson').textContent);
    return data.versions[state.versionIndex].pages.map(({beats},i) => {
      let max=0;
      const moves=beats.map(b=>{
        const start=max;
        max+=b.duration;
        const line=b.cues.find(c=>c.fx!=='fade' && c.dur>110) ?? b.cues[0];
        return [start,start+line.at+Math.floor(line.dur/2),max];
      });
      return {page:i+1,fps:1000,max,end:max,sample:Math.round(beats[0].duration*.28),
        moves:includeMotion?moves:[]};
    });
  }
  const pages = document.querySelector('script#slides');
  const source = pages || document.querySelector('script#data');
  if (!source) throw Error('Unsupported player. Inspect this preview directly in a browser.');
  const data = JSON.parse(source.textContent);
  const sections = pages ? data : data.chapters;
  return sections.map((section, i) => {
    const { frames, fps = 30 } = pages ? section : data;
    const at = ms => Math.round(ms * fps / 1000);
    const start = pages ? 0 : at(section[0]);
    const end = pages || i + 1 === sections.length ? frames.length - 1 : at(sections[i + 1][0]) - 1;
    if (!(end > start && end < frames.length)) throw Error('Invalid range for section ' + (i + 1));
    const middle = (start + end) / 2;
    let sample = Math.round(middle), kind = 'midpoint', best = Infinity;
    // Prefer visible, growing strokes near the middle, then an opacity change, then the midpoint.
    for (let f = start + 1; f < end; f++) {
      const previous = frames[f - 1][1];
      frames[f][1].forEach(([alpha, progress], j) => {
        const drawing = alpha > 0 && progress > .15 && progress < .85 && progress > previous[j][1];
        const fading = alpha > .15 && alpha < .85 && alpha !== previous[j][0];
        if (!drawing && !fading) return;
        const score = Math.abs(f - middle) + (drawing ? 0 : frames.length);
        if (score < best) {
          best = score;
          sample = f;
          kind = drawing ? 'drawProgress' : 'opacity';
        }
      });
    }
    // Read the evaluated viewports. Pauses divide moves, even with a legacy zoom preset.
    const moves = [];
    if (includeMotion) {
      let entry = null;
      for (let f = start + 1; f <= end + 1; f++) {
        const moving = f <= end && (
          frames[f][0].some((n, j) => n !== frames[f - 1][0][j]) ||
          (pages && frames[f][1].some((p, j) => p.length >= 4 &&
            (p[2] !== frames[f - 1][1][j][2] || p[3] !== frames[f - 1][1][j][3])))
        );
        if (moving && entry === null) entry = f - 1;
        if (!moving && entry !== null) {
          moves.push([entry, Math.round((entry + f - 1) / 2), f - 1]);
          entry = null;
        }
      }
    }
    return { page: i + 1, label: pages ? section.title : section[1], fps, sample, kind, moves, end, max: frames.length - 1 };
  });
}

// Flag candidates in screen coordinates, including text crossing an illustration inside the canvas.
// A sampled centerline can cross a text box without touching a glyph. Inspect the PNG to decide.
function inspect(svg, inspectStrokes) {
  const canvas = svg.getBoundingClientRect();
  const visible = node => node.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
  const intersects = (a, b, margin = 0) => a.left < b.right - margin && a.right > b.left + margin &&
    a.top < b.bottom - margin && a.bottom > b.top + margin;
  const labels = [...svg.querySelectorAll('text')].filter(visible).map(node =>
    ({ node, text: node.textContent, rect: node.getBoundingClientRect() })).filter(t => intersects(t.rect, canvas));
  const flags = [];
  for (const [i, { node, text, rect: r }] of labels.entries()) {
    if (r.left < canvas.left - 1 || r.right > canvas.right + 1 || r.top < canvas.top - 1 || r.bottom > canvas.bottom + 1)
      flags.push({ issue: 'cropped label', text });
    for (const other of labels.slice(i + 1)) {
      if (intersects(r, other.rect, 2)) flags.push({ issue: 'text overlap', text, other: other.text });
    }
    const covered = [.25, .5, .75].filter(fraction => {
      const layers = document.elementsFromPoint(r.left + r.width * fraction, r.top + r.height / 2);
      const position = layers.findIndex(el => node.contains(el));
      return position > 0 && layers.slice(0, position).some(el =>
        el instanceof SVGGeometryElement && visible(el) && getComputedStyle(el).fill !== 'none');
    });
    if (covered.length >= 2) flags.push({ issue: 'label behind a fill', text });
  }
  if (inspectStrokes) for (const line of svg.querySelectorAll('path,polyline,line')) {
    if (line.closest('defs,mask,clipPath') || !visible(line) || getComputedStyle(line).stroke === 'none') continue;
    const bounds = line.getBoundingClientRect();
    const nearby = labels.filter(t => intersects(t.rect, bounds));
    if (!nearby.length) continue;
    const matrix = line.getScreenCTM(), length = line.getTotalLength();
    const steps = Math.min(1500, Math.ceil(length / 3));
    for (let n = 0; steps && n <= steps && nearby.length; n++) {
      const { x, y } = line.getPointAtLength(n * length / steps).matrixTransform(matrix);
      for (let j = nearby.length - 1; j >= 0; j--) {
        const { text, rect: r } = nearby[j];
        if (x > r.left + 2 && x < r.right - 2 && y > r.top + r.height * .2 && y < r.bottom - r.height * .2) {
          flags.push({ issue: 'stroke in label', text, id: line.closest('[id]')?.id });
          nearby.splice(j, 1);
        }
      }
    }
  }
  return { camera: svg.getAttribute('viewBox'), labels: labels.map(t => t.text), flags };
}

const browser = await chromium.launch({ executablePath, headless: true, args: ['--mute-audio'] });
try {
  let out = values.out && path.resolve(values.out);
  if (out) await mkdir(out);
  else {
    const parent = path.join(root, 'validation');
    await mkdir(parent, { recursive: true });
    out = await mkdtemp(path.join(parent, 'frames-'));
  }
  const page = await browser.newPage({ offline: true, serviceWorkers: 'block' });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(pathToFileURL(html).href);
  const classroom = !!await page.locator('script#lesson').count();
  const paginated = !!await page.locator('script#slides').count();
  const plan = await page.evaluate(samplePlan, !!values.motion);
  const packageWarnings = paginated ? await inspectPackage(page) : null;
  const buttons = page.locator(classroom?'#pages button':'nav button');
  assert.ok(plan.length && plan.length === await buttons.count(), 'Check chapter/page navigation');
  const slider = page.locator(paginated ? '#time' : '#seek');
  const stage = page.locator(paginated || classroom ? '#stage' : 'figure');
  const shots = [];
  const sizes = [{ width: 1280, height: 900 }];
  if (values.mobile) sizes.push({ width: 390, height: 844 });
  for (const size of sizes) {
    await page.setViewportSize(size);
    for (const item of plan) {
      // Navigation may autoplay. Seek synchronously to pause, then wait for the actual fonts.
      await buttons.nth(item.page - 1).evaluate(button => button.click());
      assert.equal(Number(await slider.getAttribute('max')), item.max);
      const extras = item.moves.flatMap(([from, mid, to], j) => [
        ['move' + (j + 1) + '-from', from], ['move' + (j + 1) + '-mid', mid], ['move' + (j + 1) + '-to', to],
      ]);
      for (const [name, frame] of [['during', item.sample], ...extras, ['end', item.end]]) {
        if (paginated && name === 'end') await page.locator('#full').evaluate(button => button.click());
        else await slider.evaluate((input, value) => {
          input.value = value;
          input.dispatchEvent(new Event('input', { bubbles: true }));
        }, frame);
        await page.evaluate(async () => { await document.fonts.ready; });
        const file = String(item.page).padStart(2, '0') + '-' + name + '-' + size.width + '.png';
        const details = await stage.locator('svg').first().evaluate(inspect, name === 'end' && size.width === 1280);
        const target = size.width === 390 ? page : stage;
        await target.screenshot({ path: path.join(out, file), ...(target === page ? { fullPage: true } : {}) });
        assert.equal(Number(await slider.inputValue()), frame, 'Player did not stop at ' + frame);
        assert.equal(await buttons.nth(item.page - 1).getAttribute(classroom ? 'aria-pressed' : 'aria-current'), 'true', 'Wrong page selected');
        shots.push({ file, page: item.page, frame, seconds: +(frame / item.fps).toFixed(3), ...details });
      }
    }
  }
  assert.deepEqual(errors, [], 'Review player raised a browser error: ' + errors.join(' / '));
  assert.equal(await digest(), sha256, 'review.html changed during capture');
  const report = { revision: path.basename(root), sha256, browser: browser.version(), paginated, packageWarnings, plan, shots };
  await writeFile(path.join(out, 'frames.json'), JSON.stringify(report, null, 2) + '\n');
  const flagged = shots.filter(s => s.flags.length);
  console.log(shots.length + ' frames captured. Inspect PNGs and ' + flagged.length + ' flagged frames in ' + out);
  for (const shot of flagged) console.log(shot.file, JSON.stringify(shot.flags));
  for (const warning of packageWarnings ?? []) console.log('Release input:', warning);
} finally {
  await browser.close();
}
