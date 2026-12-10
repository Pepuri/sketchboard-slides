/** Add editable, ordered Excalidraw line elements derived from an audited SVG. */
export function traceIcon(spec,asset,{id,x,y,size,at,duration,color,width=2.8}){
  const scale=size/Math.max(asset.width,asset.height);
  const weights=asset.parts.map(pts=>Math.max(1,pts.slice(1).reduce((sum,p,i)=>sum+Math.hypot(p[0]-pts[i][0],p[1]-pts[i][1]),0)));
  const total=weights.reduce((a,b)=>a+b,0),gap=Math.min(55,duration/(weights.length*5));
  const inkTime=duration-gap*(weights.length-1);
  let start=at;
  spec.inkDurations??={};
  for(const [i,coords] of asset.parts.entries()){
    const [sx,sy]=coords[0],key=id+'-contour-'+i;
    const points=coords.map(([a,b])=>[(a-sx)*scale,(b-sy)*scale]);
    const dims=[0,1].map(axis=>Math.max(.01,Math.max(...points.map(p=>p[axis]))-Math.min(...points.map(p=>p[axis]))));
    spec.elements.push({id:key,type:'line',x:x+sx*scale,y:y+sy*scale,width:dims[0],height:dims[1],points,strokeColor:color,strokeWidth:width,roughness:0,seed:123+i,customData:{sourceIcon:asset.source,sourceSha256:asset.sha256}});
    spec.steps[key]=Math.round(start);
    spec.inkDurations[key]=Math.max(2,Math.round(inkTime*weights[i]/total));
    start+=inkTime*weights[i]/total+gap;
  }
}
