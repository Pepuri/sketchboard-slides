// Stable scene element IDs keep animation independent of SVG stacking order.
import assert from 'node:assert/strict';

const array = target => Array.isArray(target) ? target : [target];

export function prepareLesson(spec) {
  assert.ok(!spec.shots && !spec.zoom && !spec.moves?.length, 'Use a fixed page for classroom ink');
  const available = new Set(spec.elements.map(el => el.id));
  const steps = Object.create(null), inkDurations = Object.create(null);
  let offset = 1;
  for (const {duration,actions} of spec.lesson) {
    assert.ok(Number.isInteger(duration) && duration > 0 && actions.length);
    for (const [,selection,start,span] of actions) {
      assert.ok(start >= 0 && span > 0 && start+span <= duration);
      for (const id of array(selection)) {
        assert.ok(available.delete(id), 'Missing or repeated element '+id);
        steps[id] = offset + start;
        inkDurations[id] = span;
      }
    }
    offset += duration;
  }
  return {...spec,steps,inkDurations,clipEnd:offset+75};
}

export function classroomBoard(spec, elements, mode, draw) {
  const nodes = [], keys = new Map(), ops = new Map();
  for (const {actions} of spec.lesson) {
    for (const [op,selection] of actions) for (const id of array(selection)) ops.set(id,op);
  }
  for (const el of elements) {
    const op = ops.get(el.id);
    const first = nodes.length+1;
    if (op==='arrow' || (op==='draw' && !el.customData?.filled)) {
      assert.ok(el.points?.length>=2, 'Supply a centerline for '+el.id);
      const points = el.points.map(([dx,dy]) => [el.x+dx,el.y+dy]);
      const stroke = pts => nodes.push('<path d="M'+pts.map(p=>p.join(' ')).join(' L')+'" fill="none" stroke="'+el.strokeColor+'" stroke-width="'+el.strokeWidth+'" stroke-linecap="round" stroke-linejoin="round"/>');
      stroke(points);
      if (op==='arrow') {
        const [x,y] = points.at(-1), [px,py] = points.at(-2);
        const angle = Math.atan2(y-py,x-px);
        for (const bend of [-.52,.52]) stroke([[x,y],[x-13*Math.cos(angle+bend),y-13*Math.sin(angle+bend)]]);
      }
    } else {
      const svg = draw(el);
      // Wrap multi-path rough graphics as one editable object for restrained reveals.
      nodes.push((svg.match(/<path\b/g)||[]).length>1 ? '<g id="art-'+first+'">'+svg+'</g>' : svg);
    }
    keys.set(el.id, Array.from({length:nodes.length-first+1},(_,i)=>first+i));
  }
  const beats = spec.lesson.map(({duration,actions})=>({
    duration, actions:actions.flatMap(([op,sel,start,span])=>{
      const ids = array(sel).flatMap(id=>keys.get(id));
      if (op!=='arrow') return [[op,ids,start,span]];
      assert.ok(ids.length===3 && span>=130, 'Animate one arrow per action');
      const shaft=Math.round(span*.59), gap=Math.min(35,Math.round(span*.08));
      const head=Math.floor((span-shaft-gap)/2);
      return [['draw',ids[0],start,shaft],['draw',ids[1],start+shaft+gap,head],['draw',ids[2],start+shaft+gap+head,head]];
    })
  }));
  return {svg:nodes.join(''),plan:{title:spec.title,beats,sound:mode!=='formal' && spec.sound!==false}};
}
