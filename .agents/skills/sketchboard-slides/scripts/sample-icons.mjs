/** Sample trusted local SVGs with a headless browser's native geometry engine.
 * Usage: node sample-icons.mjs icon-dir output.json playwright-module browser-executable
 * Input must be a self-contained SVG with a viewBox. Inspect paint order and use terms.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
const [dir,out,modulePath,executablePath]=process.argv.slice(2);
const {chromium}=createRequire(import.meta.url)(modulePath);
const browser=await chromium.launch({executablePath});
try {
  const page=await browser.newPage();
  await page.route('**/*',route=>route.abort());
  const result={};
  for(const name of (await fs.readdir(dir)).filter(f=>f.endsWith('.svg')).sort()){
    const bytes=await fs.readFile(path.join(dir,name));
    const geometry=await page.evaluate(source=>{
      const root=new DOMParser().parseFromString(source,'image/svg+xml').documentElement;
      if(root.localName!=='svg'||root.querySelector('script,foreignObject,image,use'))throw Error('Expected a standalone geometric SVG');
      document.body.replaceChildren(document.importNode(root,true));
      const svg=document.body.firstElementChild, box=svg.viewBox.baseVal;
      const parts=[];
      for(const shape of svg.querySelectorAll('path,rect,line,polyline,polygon,ellipse,circle')){
        if(shape.closest('defs,mask,clipPath,symbol'))continue;
        const length=shape.getTotalLength();
        if(!length)continue;
        const matrix=svg.getScreenCTM().inverse().multiply(shape.getScreenCTM());
        const count=Math.max(2,Math.ceil(length/Math.max(box.width,box.height)*100));
        let points=[];
        for(let i=0;i<=count;i++){
          const p=shape.getPointAtLength(length*i/count).matrixTransform(matrix);
          const xy=[p.x-box.x,p.y-box.y].map(n=>Math.round(n*1000)/1000);
          // A move across disconnected subpaths is a pen lift.
          const last=points.at(-1);
          if(last && Math.hypot(xy[0]-last[0],xy[1]-last[1])>Math.max(box.width,box.height)*.04){
            if(points.length>1)parts.push(points);
            points=[];
          }
          points.push(xy);
        }
        if(points.length>1)parts.push(points);
      }
      return {width:box.width,height:box.height,parts};
    },bytes.toString('utf8'));
    if(!geometry.parts.length)throw Error('No drawable paths: '+name);
    result[name.slice(0,-4)]={source:name,sha256:createHash('sha256').update(bytes).digest('hex'),...geometry};
  }
  await fs.writeFile(out,JSON.stringify(result));
}finally{await browser.close()}
