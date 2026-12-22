/** Split an editable centerline at turns and allocate its approved duration by arc length. */
export function planStroke(points, startMs, durationMs) {
  if (points.length < 2) return [];
  const runs = [];
  let run = [points[0]], travel = 0;
  for (const end of points.slice(1)) {
    const last = run.at(-1);
    const dx = end[0]-last[0], dy = end[1]-last[1];
    const distance = Math.hypot(dx,dy);
    if (!distance) continue;
    const x = last[0]-run[0][0], y = last[1]-run[0][1];
    // Keep nearby curve samples together, but split even a short stroke when it doubles back.
    const turnLimit = travel > 6 ? .6 : -.6;
    if (travel > 92 || x*dx+y*dy < turnLimit*Math.hypot(x,y)*distance) {
      runs.push({points:run,length:travel}); run=[last]; travel=0;
    }
    run.push(end); travel+=distance;
  }
  if (travel) runs.push({points:run,length:travel});
  const total = runs.reduce((sum,r)=>sum+r.length,0);
  let elapsed=0;
  return runs.map(r=>{
    const [a,b]=[r.points[0],r.points.at(-1)];
    const dx=b[0]-a[0], dy=b[1]-a[1];
    const edge=Math.abs(dx)>=Math.abs(dy)?(dx>=0?'left':'right'):(dy>=0?'up':'down');
    const start=startMs+durationMs*elapsed/total;
    elapsed+=r.length;
    return {points:r.points,edge,startMs:start,durationMs:startMs+durationMs*elapsed/total-start};
  });
}
