import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import * as scene from './scene.mjs';
import * as lesson from './lesson-timing.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const repo = path.join(root, '.tools/excalimate');
const require = createRequire(path.join(repo, 'package.json'));
const load = spec => import(pathToFileURL(require.resolve(spec)).href);
const packageEntry = name => import(pathToFileURL(path.join(repo, 'packages', name, 'dist/index.js')).href);
const { Client } = await load('@modelcontextprotocol/sdk/client/index.js');
const { StdioClientTransport } = await load('@modelcontextprotocol/sdk/client/stdio.js');
const { AnimationEngine } = await packageEntry('animation-core');
const { CAMERA_FRAME_TARGET_ID, decodeProjectDocument, encodeProjectDocument } =
  await packageEntry('project-schema');
const { generateNKeysBetween } = await load('fractional-indexing');
const version = process.argv[2];
assert.match(version ?? '', /^v[1-9][0-9]*$/);
const extended = process.argv[3] === '--lesson';
const { getStroke } = require('perfect-freehand');
const { colors } = scene;
const { beats, chapters, duration } = extended ? lesson : scene;
if (extended) scene.addLessonTitle();
const shots = extended ? scene.shots.map(([t,...state])=>[lesson.time(t),...state]) : scene.shots;
const marks = scene.marks.map(mark => {
  const at = extended ? lesson.markTime(mark) : Math.round(mark.at);
  const span = extended && mark.tag ? Math.round(mark.span*1.2)
    : extended ? Math.max(120, lesson.time(mark.at+mark.span)-lesson.time(mark.at))
    : Math.round(mark.span);
  const motion = extended ? mark.motion?.map(([time,...v])=>[lesson.time(time),...v]) : mark.motion;
  if (!mark.brush) return { ...mark, at, span, motion };
  const outline = getStroke(mark.points.map(([x,y], i)=>[x,y,.44+.28*Math.sin(i*.63+.4)]),{
    size:mark.width*1.14, thinning:.68, smoothing:.52, streamline:.16,
    simulatePressure:false, start:{taper:2.3}, end:{taper:3.1},
  });
  const ink = 'M'+outline.map(p=>p.map(n=>n.toFixed(1)).join(' ')).join(' L')+' Z';
  return { ...mark, at, span, motion, ink };
});
const output = path.join(root, 'examples/whiteboard/revisions', version);
await mkdir(path.dirname(output), { recursive: true });
await mkdir(output);
const temp = path.join(root, '.tools/project-tmp');
await mkdir(temp, { recursive: true });
const safe = string => string.replaceAll('<', '\\u003c');
const indices = generateNKeysBetween(null, null, marks.length);
const elements = marks.map((m, i) => {
  const id = `ink-${i + 1}`;
  const common = { id, index: indices[i], seed: 120381+i*983, strokeColor: m.color, roughness: 0 };
  if (m.value) return {
    ...common, type:'text', x:m.x, y:m.y-m.size, width:m.value.length*m.size, height:m.size*1.25,
    fontSize:m.size, fontFamily:2, text:m.value,
  };
  const [x,y] = m.points[0];
  const positions = m.points.map(([a,b])=>[a-x,b-y]);
  const range = n => Math.max(...positions.map(p=>p[n]))-Math.min(...positions.map(p=>p[n]));
  return {
    ...common, type:'line', x, y, width:range(0), height:range(1), points:positions,
    strokeWidth:m.fill ? 1 : m.width, backgroundColor:m.fill ? m.color : 'transparent',
  };
});
const ease = 'easeInOutCubic';
const framesFor = (id, property, values, easing) =>
  values.map(([time,value]) => ({ targetId:id, property, time, value, easing }));
const keyframes = marks.flatMap((m,i) => {
  const id=elements[i].id;
  const property = m.value || m.fill ? 'opacity' : 'drawProgress';
  const reveal = framesFor(id,property,[[0,0],[m.at,0],[m.at+m.span,1]],'linear');
  return reveal.concat(...['translateX','translateY'].map((property,i) =>
    framesFor(id,property,m.motion?.map(([t,...v])=>[t,v[i]]) ?? [],ease)));
});
const cameraKeys = ['translateX','translateY','scaleX','scaleY'].flatMap((property,i) => shots.map(
  ([time,x,y,s])=>({time,property,value:[x,y,s,s][i],easing:ease})));
const transport = new StdioClientTransport({
  command:process.execPath, args:[path.join(repo,'mcp-server/dist/index.js'),'--stdio'],
  cwd:root, env:{...process.env,TEMP:temp,TMP:temp},
});
const client = new Client({name:'technical-whiteboard',version:'1.0.0'});
async function call(name,args) {
  const result = await client.callTool({name,arguments:args});
  assert.ok(!result.isError,`${name}: ${JSON.stringify(result.content)}`);
  return result.content[0].text;
}
let project;
await client.connect(transport);
try {
  await call('create_animated_scene',{
    elements,keyframes,duration,clipEnd:duration,cameraFrame:{x:0,y:0,width:1280,aspectRatio:'16:9'},
  });
  await call('add_camera_keyframes_batch',{keyframes:cameraKeys});
  const id = `whiteboard-${randomUUID()}`;
  await call('save_checkpoint',{id});
  project=decodeProjectDocument(await readFile(path.join(temp,'excalimate-mcp-checkpoints',`${id}.json`),'utf8'));
  project.metadata.name='주문은 왜 두 건이 됐을까?';
  project.scene.appState.viewBackgroundColor=colors.paper;
  project.preferredWorkspace='studio';
  assert.match(await call('validate_project',{input:{project}}),/^Project is valid V2:/);
} finally {
  await client.close();
}
await writeFile(path.join(output,'whiteboard.excanim'),encodeProjectDocument(project));
await writeFile(path.join(output,'whiteboard.excalidraw'),JSON.stringify({
  type:'excalidraw',version:2,source:'https://excalidraw.com',
  elements:project.scene.elements,appState:{viewBackgroundColor:colors.paper},files:{},
},null,2));

const engine = new AnimationEngine();
const digits = n => Math.round(n*1000)/1000;
const vector = time => {
  const states = engine.computeFrame(project.timeline,time);
  const cam = states.get(CAMERA_FRAME_TARGET_ID);
  const camera = [cam.translateX,cam.translateY,cam.scaleX*1280,cam.scaleY*720].map(digits);
  const strokes = elements.map(({id})=>{
    const s=states.get(id);
    return [s.opacity,s.drawProgress,s.translateX,s.translateY].map(digits);
  });
  return [camera, strokes];
};
assert.ok(vector(0)[1].every(([opacity,draw])=>opacity*draw===0));
assert.ok(vector(duration)[1].every(([opacity,draw])=>opacity*draw===1));
assert.deepEqual(vector(duration)[0], [1800,0,1280,720]);
const fps=30;
const frames = Array.from({length:duration/1000*fps+1},(_,i)=>vector(i*1000/fps));
const player = await readFile(new URL('./review-template.html',import.meta.url),'utf8');
await writeFile(path.join(output,'review.html'),player.replace('__DATA__',
  () => safe(JSON.stringify({version,marks,beats,chapters,frames,fps,duration}))));
console.log(`${version}: ${marks.length} editable elements, ${project.timeline.tracks.length} tracks, ${frames.length} frames`);
