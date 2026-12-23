import {prepareLesson, classroomBoard} from '../../.agents/skills/sketchboard-slides/scripts/lesson-board.mjs';
import {lettering, pageMode} from '../../.agents/skills/sketchboard-slides/scripts/lettering.mjs';
import {cameraTrack, verifyCamera, objectTrack} from '../../.agents/skills/sketchboard-slides/scripts/camera-track.mjs';
import {planStroke} from '../../.agents/skills/sketchboard-slides/scripts/native-ink.mjs';
import {penTrack} from './pen-track.mjs';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';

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
const topic = process.argv[3] ?? 'fabric';
assert.match(topic, /^[a-z][a-z0-9-]*$/);
const example = path.join(root, 'examples', topic);
const { default: storyboard, mode = 'sketch', language = 'ko', reviewTitle = 'Microsoft Fabric 시각 초안' } =
  await import(pathToFileURL(path.join(example, 'storyboard.mjs')).href);
for (const page of storyboard) pageMode(mode, page.mode);
const classroom = storyboard.some(s => s.lesson);
if(classroom) assert.ok(storyboard.every(s => s.lesson?.length), 'Provide a lesson plan for every page');
const lessonPages = [];
let activeMode = mode;
if (process.platform === 'win32') {
  execFileSync('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File',
    path.join(root, '.agents/skills/sketchboard-slides/scripts/ensure-fonts.ps1'), '-Mode', mode], {stdio: 'inherit'});
}
const dest = path.join(example, 'revisions', review);
await mkdir(path.dirname(dest), { recursive: true });
await mkdir(dest);
await writeFile(path.join(dest, 'font-mode.txt'), mode);
const temp = path.join(root, '.tools/project-tmp');
await mkdir(temp, { recursive: true });
for (const folder of ['scenes', 'animation', 'svg_output', 'notes']) {
  await mkdir(path.join(dest, folder));
}

const xml = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const round = n => Number(n.toFixed(4));
assert.ok(['ko', 'en'].includes(language), 'Expected language ko or en');
const svgOpen = `<svg xmlns="http://www.w3.org/2000/svg" lang="${language === 'en' ? 'en' : 'ko-KR'}" viewBox="0 0 1280 720">`;
const json = data => JSON.stringify(data, null, 2) + '\n';

let artwork = {};
function draw(el) {
  if (artwork[el.id]) return `<image x="${el.x}" y="${el.y}" width="${el.width}" height="${el.height}" href="${artwork[el.id].dataURL}"/>`;
  const { x, y, width, height, strokeColor, strokeWidth, backgroundColor } = el;
  const options = {
    roughness: activeMode==='formal'?0:1.1, bowing: activeMode==='formal'?0:1.3, seed: el.seed, stroke: strokeColor,
    strokeWidth, fixedDecimalPlaceDigits: 2, fillStyle: 'solid',
  };
  if (el.type === 'text') {
    const type = lettering(activeMode, el.customData);
    const meta = mode === 'hybrid'
      ? ` id="label-${xml(el.id)}" data-role="${xml(el.customData?.textRole ?? 'body')}" data-lettering="${type.style}"`
      : '';
    return `<text${meta} x="${x}" y="${round(y + el.fontSize)}" font-size="${el.fontSize * type.scale}" font-family="${type.family}" font-weight="${el.customData?.bold ? 'bold' : 'normal'}" fill="${strokeColor}">${xml(el.text)}</text>`;
  }
  if (el.customData?.filled) {
    const points=el.points.map(([a,b])=>[x+a,y+b].join(',')).join(' ');
    return `<polygon points="${points}" fill="${backgroundColor}"/>`;
  }
  if (el.id.includes('-contour-')) {
    const pts=el.points.map(([a,b])=>[x+a,y+b].join(' '));
    return `<path d="M${pts.join(' L')}" stroke="${strokeColor}" stroke-width="${strokeWidth}" fill="none" stroke-linejoin="round" stroke-linecap="round"/>`;
  }
  if ((el.id.includes('-pen-') || el.id.includes('-motif-'))) {
    const pts=el.points.map(([dx,dy])=>[x+dx,y+dy]);
    let d='M'+pts[0].join(' ');
    for(let i=1;i<pts.length-1;i++) d+=' Q'+pts[i].join(' ')+' '+pts[i].map((v,k)=>(v+pts[i+1][k])/2).join(' ');
    d+=' L'+pts.at(-1).join(' ');
    return `<path d="${d}" fill="none" stroke="${strokeColor}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round"/>`;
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

const client = new Client({ name: 'sketchboard-slides-review', version: '1.0.0' });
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
  for (const input of storyboard) {
    const spec = classroom ? prepareLesson(input) : input;
    activeMode = pageMode(mode, spec.mode);
    const ink = activeMode !== 'formal';
    const clipEnd = spec.clipEnd ?? 6500;
    artwork = {};
    const files = {};
    for (const [id, name] of Object.entries(spec.icons ?? {})) {
      const source = await readFile(path.join(example, 'icons', name + '.svg'));
      const fileId = createHash('sha1').update(source).digest('hex');
      const asset = {id: fileId, mimeType: 'image/svg+xml', dataURL: 'data:image/svg+xml;base64,' + source.toString('base64'), created: 1};
      artwork[id] = files[fileId] = asset;
    }
    function attachArtwork(scene) {
      Object.assign(scene.files, files);
      for (const el of scene.elements) {
        if (artwork[el.id]) Object.assign(el, {type:'image', fileId:artwork[el.id].id, status:'saved', scale:[1,1], crop:null});
      }
    }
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
    const animationElements = structuredClone(scene.elements);
    attachArtwork(scene);
    await writeFile(path.join(dest, 'scenes', `${spec.key}.excalidraw`), json(scene));
    const keyframes = scene.elements.flatMap(el => {
      const at = spec.steps[el.id];
      if (!at) return [];
      const property = !el.customData?.filled && (el.type === 'arrow' || el.type === 'line') ? 'drawProgress' : 'opacity';
      return [
        { targetId: el.id, property, time: 0, value: 0 },
        { targetId: el.id, property, time: at, value: 0 },
        { targetId: el.id, property, time: at + (spec.inkDurations?.[el.id] ?? 430), value: 1, easing: 'easeInOutCubic' },
      ];
    });
    const translations = objectTrack(spec.moves ?? [], elements, clipEnd);
    const moving = new Set(translations.map(k => k.targetId));
    keyframes.push(...translations);
    await call('create_animated_scene', {
      elements: animationElements, keyframes, duration: clipEnd, clipEnd,
      cameraFrame: { x: 0, y: 0, width: 1280, aspectRatio: '16:9' },
    });
    if (spec.shots != null) {
      assert.ok(!spec.zoom, 'Choose either shots or zoom for '+spec.key);
      await call('add_camera_keyframes_batch', { keyframes: cameraTrack(spec.shots, clipEnd) });
    } else if (spec.zoom) {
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
    attachArtwork(project.scene);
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
    const starts = new Map();
    const durations = new Map();
    for (const el of targets) {
      const at = spec.steps[el.id] ?? 0;
      const role = ['arrow','line','image'].includes(el.type) ? 'arrow' : 'reveal';
      const key = at === 0 ? 'static' : `${String(at).padStart(4, '0')}-${role}`;
      starts.set(key, at);
      durations.set(key,Math.max(durations.get(key) ?? 0,spec.inkDurations?.[el.id] ?? 430));
      groups.set(key, [...(groups.get(key) ?? []), draw(el)]);
    }
    const sortedGroups = [...groups].sort(([a], [b]) =>
      starts.get(a) - starts.get(b) || a.localeCompare(b));
    const pptSvg = svgOpen + background + sortedGroups
      .map(([key, nodes]) => key === 'static' ? nodes.join('') :
        `<g id="step-${key}">${nodes.join('')}</g>`).join('') + '</svg>';
    powerPointMotion.slides[spec.key] = {
      groups: Object.fromEntries(sortedGroups.filter(([key]) => key !== 'static')
        .map(([key], i) => [`step-${key}`, {
          effect: key.endsWith('-arrow') ? 'entrance_wipe' : 'entrance_fade',
          order: i + 1, delay: starts.get(key) / 1000,
          duration: durations.get(key)/1000, trigger: 'with-previous',
        }])),
    };
    let releaseSvg=pptSvg;
    if(classroom) {
      const {svg,plan} = classroomBoard(spec,targets,activeMode,draw);
      releaseSvg = svgOpen + background + svg + '</svg>';
      lessonPages.push(plan);
    } else if(ink){
      const nodes=[], cues=[];
      function insert(markup, start, duration, edge){
        if(!start){nodes.push(markup);return;}
        const key='ink-'+String(nodes.length).padStart(4,'0')+'-'+(edge??'fade');
        nodes.push(`<g id="${key}">${markup}</g>`);
        cues.push({key,start,duration,edge});
      }
      for(const el of targets){
        const at=spec.steps[el.id]??0, span=spec.inkDurations?.[el.id]??430;
        if(!at || !['line','arrow'].includes(el.type) || el.customData?.filled){
          insert(draw(el),at,span,null);
          continue;
        }
        const points=el.points.map(([dx,dy])=>[el.x+dx,el.y+dy]);
        const paths=[points];
        if(el.type==='arrow'){
          const [x,y]=points.at(-1), [px,py]=points.at(-2), angle=Math.atan2(y-py,x-px);
          for(const bend of [-.52,.52]) paths.push([[x,y],[x-13*Math.cos(angle+bend),y-13*Math.sin(angle+bend)]]);
        }
        const lengths=paths.map(path=>path.slice(1).reduce((sum,p,i)=>sum+Math.hypot(p[0]-path[i][0],p[1]-path[i][1]),0));
        const total=lengths.reduce((a,b)=>a+b,0);
        let time=at;
        for(const [j,path] of paths.entries()){
          const duration=total?span*lengths[j]/total:0;
          for(const run of planStroke(path,time,duration)){
            const d='M'+run.points.map(point=>point.join(' ')).join(' L');
            insert(`<path d="${d}" fill="none" stroke="${el.strokeColor}" stroke-width="${el.strokeWidth}" stroke-linecap="round" stroke-linejoin="round"/>`,run.startMs,run.durationMs,run.edge);
          }
          time+=duration;
        }
      }
      releaseSvg=svgOpen+background+nodes.join('')+'</svg>';
      cues.sort((a,b)=>a.start-b.start);
      powerPointMotion.slides[spec.key]={groups:Object.fromEntries(cues.map((c,i)=>[c.key,{
        effect:c.edge?'entrance_wipe':'entrance_fade',order:i+1,delay:Math.round(c.start)/1000,
        duration:Math.max(20,Math.round(c.duration))/1000,trigger:'with-previous'
      }]))};
    }
    await writeFile(path.join(dest, 'svg_output', `${spec.key}.svg`), releaseSvg);
    await writeFile(path.join(dest, 'notes', `${spec.key}.md`),
      `${spec.deck}\n\n${spec.takeaway}\n\n## Sources\n\n${spec.sources.map(s => `- ${s}`).join('\n')}\n`);

    const engine = new AnimationEngine();
    const frames = Array.from({ length: Math.round(clipEnd*30/1000)+1 }, (_, i) => {
      const state = engine.computeFrame(project.timeline, i * 1000 / 30);
      const camera = state.get(CAMERA_FRAME_TARGET_ID);
      return [
        [camera.translateX, camera.translateY, camera.scaleX * 1280, camera.scaleY * 720].map(round),
        targets.map(el => {
          const change = state.get(el.id);
          const props = [round(change?.opacity ?? 1), round(change?.drawProgress ?? 1)];
          if (moving.has(el.id)) props.push(round(change.translateX), round(change.translateY));
          return props;
        }),
      ];
    });
    assert.ok(frames[0][1].some(([opacity, draw]) => opacity === 0 || draw === 0));
    assert.ok(frames.at(-1)[1].every(([opacity, draw]) => opacity === 1 && draw === 1));
    for (const {ids, offsets} of spec.moves ?? []) {
      for (const id of ids) {
        const i = targets.findIndex(el => el.id === id);
        assert.ok(i >= 0 && frames.at(-1)[1][i][2] === 0 && frames.at(-1)[1][i][3] === 0,
          'Motion must end at the SVG position of ' + id);
        assert.deepEqual(frames[0][1][i].slice(2), offsets[0].slice(1).map(round), 'Wrong start for ' + id);
      }
    }
    if (spec.shots != null) verifyCamera(spec.shots, frames);
    if (spec.zoom) assert.ok(frames.some(([camera]) => camera[2] < 1280));
    let audioData;
    if (ink && !classroom) {
      await mkdir(path.join(dest,'media'),{recursive:true});
      const wav=penTrack(frames,targets);
      audioData='data:audio/wav;base64,'+wav.toString('base64');
      const credit=await readFile(path.join(root,'.agents/skills/sketchboard-slides/assets/pen-paper/SOURCE.txt'));
      await writeFile(path.join(dest,'media','pen-source.txt'),credit);
      await writeFile(path.join(dest,'media',spec.key+'-pen.wav'),wav);
    }
    slides.push({ id: spec.key, title: spec.title, section: spec.section, sources: spec.sources,
      audioData, takeaway: spec.takeaway, finishedArtwork: spec.finishedArtwork ?? [], pen: ink, mode: activeMode, frames, svg: previewSvg });
    results.push({ slide: spec.key, elements: targets.length, fps: 30, durationMs: clipEnd,
      tracks: project.timeline.tracks.length, frames: frames.length, cameraMotion: !!(spec.shots || spec.zoom), movingElements: moving.size });
  }
  await writeFile(path.join(dest, 'mcp-test.json'), json({ tools: tools.length, results }));
} finally {
  await client.close();
}
if (classroom) {
  assert.deepEqual(storyboard.map(s=>s.key), storyboard.map(s=>s.key).sort(), 'Keep SVGs in lecture order');
  await writeFile(path.join(dest,'animation','lesson.json'),json({title:reviewTitle,lang:language,pages:lessonPages}));
  const python = path.join(root,'.tools','ppt-venv',process.platform==='win32'?'Scripts/python.exe':'bin/python');
  execFileSync(python,[path.join(root,'.agents/skills/sketchboard-slides/scripts/lesson_ink.py'),dest],{stdio:'inherit'});
} else {
const wrapper = await readFile(new URL('./review-template.html', import.meta.url), 'utf8');
let template=wrapper;
if(mode!=='formal'){
  const font=await readFile(path.join(root,'assets/nanum-pen/NanumPenScript-Regular.ttf'));
  template=template.replace('<style>', `<style>@font-face{font-family:"Nanum Pen Script";src:url(data:font/ttf;base64,${font.toString('base64')}) format("truetype");}`);
  const media=path.join(dest,'media');await mkdir(media,{recursive:true});
  await writeFile(path.join(media,'NanumPenScript-Regular.ttf'),font);
  await writeFile(path.join(media,'OFL.txt'),await readFile(path.join(root,'assets/nanum-pen/OFL.txt')));
}
if (language === 'en') template = template.replace('<html lang="ko">', '<html lang="en">');
const html = template.replaceAll('Microsoft Fabric 시각 초안', () => xml(reviewTitle))
  .replaceAll('__REVIEW_VERSION__', review)
  .replace('__SLIDE_DATA__', () => JSON.stringify(slides).replaceAll('<', '\\u003c'));
await writeFile(path.join(dest, 'review.html'), html);
await writeFile(path.join(dest, 'animations.json'), json(powerPointMotion));
console.log(`${review}: ${slides.length} scenes; review SHA-256 ${createHash('sha256').update(html).digest('hex')}`);
}
