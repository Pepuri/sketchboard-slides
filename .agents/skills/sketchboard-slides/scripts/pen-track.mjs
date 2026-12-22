import {readFileSync} from 'node:fs';
export function penTrack(frames, targets, fps = 30) {
  const rate=22050, count=Math.round((frames.length-1)*rate/fps);
  const wav=Buffer.alloc(44+2*count);
  wav.write('RIFF'); wav.writeUInt32LE(wav.length-8,4); wav.write('WAVEfmt ',8);
  wav.writeUInt32LE(16,16); wav.writeUInt16LE(1,20); wav.writeUInt16LE(1,22);
  wav.writeUInt32LE(rate,24); wav.writeUInt32LE(rate*2,28); wav.writeUInt16LE(2,32);
  wav.writeUInt16LE(16,34); wav.write('data',36); wav.writeUInt32LE(count*2,40);
  const source=readFileSync(new URL('../assets/pen-paper/writing.s16le',import.meta.url));
  const n=source.length/2;
  const active=frames.map(([,props],f)=>f>0 && targets.some((el,i)=>
    !el.isDeleted && ['line','arrow','freedraw'].includes(el.type) &&
    !el.customData?.filled && (el.opacity ?? 100)>0 && props[i][0]>0 &&
    props[i][1]-frames[f-1][1][i][1]>.0002));
  let offset=0,stroke=0;
  for(let f=1;f<active.length;){
    if(!active[f]){f++;continue;}
    const start=Math.round((f-1)*rate/fps);
    while(f<active.length && active[f]) f++;
    const end=Math.min(count,Math.round((f-1)*rate/fps));
    offset=(offset+Math.round(rate*(.37+.13*(stroke++%4))))%n;
    for(let i=start;i<end;i++){
      const envelope=Math.min(1,(i-start)/(rate*.012),(end-1-i)/(rate*.025));
      const sample=source.readInt16LE(2*((offset+i-start)%n));
      wav.writeInt16LE(Math.round(.72*envelope*sample),44+i*2);
    }
    offset=(offset+end-start)%n;
  }
  return wav;
}
