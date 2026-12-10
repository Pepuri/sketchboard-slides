import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import storyboard from './storyboard.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const repo = path.join(root, '.tools/excalimate');
const require = createRequire(path.join(repo, 'package.json'));
const upstream = name => import(pathToFileURL(require.resolve(name)).href);
const { Client } = await upstream('@modelcontextprotocol/sdk/client/index.js');
const { StdioClientTransport } = await upstream('@modelcontextprotocol/sdk/client/stdio.js');
const localPackage = name => import(pathToFileURL(path.join(repo, 'packages', name, 'dist/index.js')).href);
const { AnimationEngine } = await localPackage('animation-core');
const { CAMERA_FRAME_TARGET_ID, decodeProjectDocument } = await localPackage('project-schema');
const rough = require('roughjs').generator();
const { generateNKeysBetween } = await upstream('fractional-indexing');
const review = process.argv[2];
assert.match(review ?? '', /^v[1-9][0-9]*$/);
const dest = path.join(root, 'examples/fabric/revisions', review);
await mkdir(path.dirname(dest), { recursive: true });
await mkdir(dest);
const temp = path.join(root, '.tools/project-tmp');
await mkdir(temp, { recursive: true });
for (const folder of ['scenes', 'animation', 'svg_output', 'notes']) {
  await mkdir(path.join(dest, folder));
}

const xml = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const round = n => Number(n.toFixed(4));
const svgOpen = '<svg xmlns="http://www.w3.org/2000/svg" lang="ko-KR" viewBox="0 0 1280 720">';
const json = data => JSON.stringify(data, null, 2) + '\n';

function draw(el) {
  const { x, y, width, height, strokeColor, strokeWidth, backgroundColor } = el;
  const options = {
    roughness: 1.1, bowing: 1.3, seed: el.seed, stroke: strokeColor,
    strokeWidth, fixedDecimalPlaceDigits: 2, fillStyle: 'solid',
  };
  if (el.type === 'text') {
    return `<text x="${x}" y="${round(y + el.fontSize)}" font-size="${el.fontSize}" font-family="Arial, Malgun Gothic" font-weight="${el.customData?.bold ? 'bold' : 'normal'}" fill="${strokeColor}">${xml(el.text)}</text>`;
  }
  const paths = el.type === 'rectangle'
    ? [rough.rectangle(x, y, width, height, { ...options, fill: backgroundColor })]
    : [rough.linearPath(el.points.map(([dx, dy]) => [x + dx, y + dy]), options)];
  if (el.type === 'arrow') {
    const [dx, dy] = el.points.at(-1);
    const a = Math.atan2(dy, dx);
    const tip = [x + dx, y + dy];
    paths.push(rough.linearPath([
      [tip[0] - 13 * Math.cos(a - 0.52), tip[1] - 13 * Math.sin(a - 0.52)],
      tip,
      [tip[0] - 13 * Math.cos(a + 0.52), tip[1] - 13 * Math.sin(a + 0.52)],
    ], options));
  }
  return paths.flatMap(p => rough.toPaths(p)).map(p =>
    `<path d="${p.d}" fill="${p.fill}" stroke="${p.stroke}" stroke-width="${p.strokeWidth}"/>`).join('');
}

const client = new Client({ name: 'technical-presentation-review', version: '1.0.0' });
const transport = new StdioClientTransport({
  command: process.execPath, args: [path.join(repo, 'mcp-server/dist/index.js'), '--stdio'],
  cwd: root, env: { ...process.env, TMP: temp, TEMP: temp },
});
async function call(name, args = {}) {
  const result = await client.callTool({ name, arguments: args });
  assert.ok(!result.isError, `${name}: ${JSON.stringify(result.content)}`);
  return result.content[0].text;
}

const slides = [];
const results = [];
const powerPointMotion = { version: 1, slides: {} };
await client.connect(transport);
try {
  const { tools } = await client.listTools();
  for (const spec of storyboard) {
    const clipEnd = 6500;
    const indices = generateNKeysBetween(null, null, spec.elements.length);
    const elements = spec.elements.map((el, i) => ({
      ...el, index: indices[i],
    }));
    await call('create_scene', { elements });
    const scene = {
      type: 'excalidraw', version: 2, source: 'https://excalidraw.com',
      elements: JSON.parse(await call('get_scene')),
      appState: { viewBackgroundColor: spec.paper }, files: {},
    };
    await writeFile(path.join(dest, 'scenes', `${spec.key}.excalidraw`), json(scene));
    const keyframes = scene.elements.flatMap(el => {
      const at = spec.steps[el.id];
      if (!at) return [];
      const property = el.type === 'arrow' || el.type === 'line' ? 'drawProgress' : 'opacity';
      return [
        { targetId: el.id, property, time: 0, value: 0 },
        { targetId: el.id, property, time: at, value: 0 },
        { targetId: el.id, property, time: at + 430, value: 1, easing: 'easeInOutCubic' },
      ];
    });
    await call('create_animated_scene', {
      elements: scene.elements, keyframes, duration: clipEnd, clipEnd,
      cameraFrame: { x: 0, y: 0, width: 1280, aspectRatio: '16:9' },
    });
    if (spec.zoom) {
      const camera = { x: spec.zoom.x, y: spec.zoom.y, scaleX: 1 / spec.zoom.scale, scaleY: 1 / spec.zoom.scale };
      const keys = Object.entries(camera).flatMap(([property, value]) =>
        [[3950, property.startsWith('scale') ? 1 : 0], [4650, value], [5550, value],
          [6250, property.startsWith('scale') ? 1 : 0]].map(([time, v]) => ({
          time, value: v, property, easing: 'easeInOutCubic',
        })));
      await call('add_camera_keyframes_batch', { keyframes: keys });
    }
    const checkpoint = `tech-${randomUUID()}`;
    await call('save_checkpoint', { id: checkpoint });
    const raw = await readFile(path.join(temp, 'excalimate-mcp-checkpoints', `${checkpoint}.json`), 'utf8');
    const project = decodeProjectDocument(raw);
    project.metadata.name = spec.title;
    project.scene.appState.viewBackgroundColor = spec.paper;
    project.preferredWorkspace = 'studio';
    const validated = await call('validate_project', { input: { project } });
    assert.match(validated, /^Project is valid V2:/);
    await writeFile(path.join(dest, 'animation', `${spec.key}.excanim`), json(project));

    const targets = project.scene.elements;
    const background = `<rect id="background" x="0" y="0" width="1280" height="720" fill="${spec.paper}" data-pptx-role="background"/>`;
    const previewSvg = svgOpen + background + targets.map(el =>
      `<g id="${el.id}">${draw(el)}</g>`).join('') + '</svg>';
    const groups = new Map();
    for (const el of targets) {
      const at = spec.steps[el.id] ?? 0;
      const role = el.type === 'arrow' ? 'arrow' : 'reveal';
      const key = at === 0 ? 'static' : `${String(at).padStart(4, '0')}-${role}`;
      groups.set(key, [...(groups.get(key) ?? []), draw(el)]);
    }
    const sortedGroups = [...groups].sort(([a], [b]) =>
      (a === 'static' ? '' : a).localeCompare(b === 'static' ? '' : b));
    const pptSvg = svgOpen + background + sortedGroups
      .map(([key, nodes]) => key === 'static' ? nodes.join('') :
        `<g id="step-${key}">${nodes.join('')}</g>`).join('') + '</svg>';
    powerPointMotion.slides[spec.key] = {
      groups: Object.fromEntries(sortedGroups.filter(([key]) => key !== 'static')
        .map(([key], i) => [`step-${key}`, {
          effect: key.endsWith('-arrow') ? 'entrance_wipe' : 'entrance_fade',
          order: i + 1, delay: Number(key.slice(0, 4)) / 1000,
          duration: 0.43, trigger: 'with-previous',
        }])),
    };
    await writeFile(path.join(dest, 'svg_output', `${spec.key}.svg`), pptSvg);
    await writeFile(path.join(dest, 'notes', `${spec.key}.md`),
      `${spec.deck}\n\n${spec.takeaway}\n\n## Sources\n\n${spec.sources.map(s => `- ${s}`).join('\n')}\n`);

    const engine = new AnimationEngine();
    const frames = Array.from({ length: 196 }, (_, i) => {
      const state = engine.computeFrame(project.timeline, i * 1000 / 30);
      const camera = state.get(CAMERA_FRAME_TARGET_ID);
      return [
        [camera.translateX, camera.translateY, camera.scaleX * 1280, camera.scaleY * 720].map(round),
        targets.map(el => {
          const change = state.get(el.id);
          return [round(change?.opacity ?? 1), round(change?.drawProgress ?? 1)];
        }),
      ];
    });
    assert.ok(frames[0][1].some(([opacity, draw]) => opacity === 0 || draw === 0));
    assert.ok(frames.at(-1)[1].every(([opacity, draw]) => opacity === 1 && draw === 1));
    if (spec.zoom) assert.ok(frames.some(([camera]) => camera[2] < 1280));
    slides.push({ id: spec.key, title: spec.title, section: spec.section, sources: spec.sources,
      frames, svg: previewSvg });
    results.push({ slide: spec.key, elements: targets.length, fps: 30, durationMs: clipEnd,
      tracks: project.timeline.tracks.length, frames: frames.length, cameraMotion: !!spec.zoom });
  }
  await writeFile(path.join(dest, 'mcp-test.json'), json({ tools: tools.length, results }));
} finally {
  await client.close();
}
const wrapper = await readFile(new URL('./review-template.html', import.meta.url), 'utf8');
const html = wrapper.replaceAll('__REVIEW_VERSION__', review)
  .replace('__SLIDE_DATA__', () => JSON.stringify(slides).replaceAll('<', '\\u003c'));
await writeFile(path.join(dest, 'review.html'), html);
await writeFile(path.join(dest, 'animations.json'), json(powerPointMotion));
console.log(`${review}: ${slides.length} scenes; review SHA-256 ${createHash('sha256').update(html).digest('hex')}`);
