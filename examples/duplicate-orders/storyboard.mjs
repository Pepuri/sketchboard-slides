import { slide } from '../fabric/storyboard.mjs';
import { illustrate, colors } from '../whiteboard/scene.mjs';
export const mode='sketch', reviewTitle='한 번 누른 주문이 왜 두 건이 될까?';
const {ink,teal,red,green,pink}=colors;
const sources=['https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/'];
function page(id,section,title,deck,ending,design){
  const marks=[];
  const spec=slide(id,section,title,deck,ending,sources,tools=>{
    const art=(kind,x,y,scale,...args)=>{
      for(const m of illustrate(kind,...args)) marks.push({...m,localX:m.x,localY:m.y,x,y,scale});
    };
    const emphasis=(x,y,phrase,at,color,width)=>{
      tools.text(x,y,phrase,49,color,at);
      tools.line(x+3,y+69,width,-2,color,at+470);
    };
    design({...tools,art,emphasis});
  },undefined,'커피 주문 실험');
  spec.elements.find(e=>e.text===title).fontSize=38; spec.elements.find(e=>e.text===title).y=80; spec.elements.find(e=>e.text===deck).y=167; spec.elements[0].y=13; spec.inkDurations={}; spec.clipEnd=9000;
  for(const [i,m] of marks.entries()){
    const k=id+'-motif-'+i, sc=m.scale;
    spec.steps[k]=m.at;spec.inkDurations[k]=m.span;
    if(m.value){
      spec.elements.push({id:k,type:'text',x:m.x+m.localX*sc,y:m.y+(m.localY-m.size)*sc,width:180,height:32,text:m.value,fontFamily:2,fontSize:m.size*sc,strokeColor:m.color,roughness:0,seed:800+i});
      continue;
    }
    const pts=m.points.map(([a,b])=>[m.x+a*sc,m.y+b*sc]), [x,y]=pts[0];
    const extent=d=>Math.max(...pts.map(p=>p[d]))-Math.min(...pts.map(p=>p[d]));
    spec.elements.push({id:k,type:'line',x,y,width:Math.max(.1,extent(0)),height:Math.max(.1,extent(1)),points:pts.map(([a,b])=>[a-x,b-y]),strokeColor:m.fill?'transparent':m.color,backgroundColor:m.fill?m.color:'transparent',strokeWidth:m.fill?1:m.width*sc,roughness:0,seed:850+i,customData:{filled:!!m.fill}});
  }
  // Keep the concluding sentence for the reading hold.
  for(const e of spec.elements) if(e.text===ending)spec.steps[e.id]=6650;
  for(const e of spec.elements){
    if(e.text===deck || e.text===ending) e.fontSize=28;
    if(e.text===ending) e.customData={bold:false};
  }
  return spec;
}
const arrow=(tools,x,y,dx,dy,at,color=teal)=>tools.line(x,y,dx,dy,color,at,true);
export default [
 page('01','응답 유실','주문은 됐는데, 앱은 모른다','아메리카노 한 잔을 주문하고 확인 응답을 기다린다.','응답은 끊겼지만 서버에는 주문 41번이 남아 있다.',t=>{
   t.art('customer',65,310,.77,0,0,300);t.art('phone',206,279,.78,0,0,600);
   arrow(t,365,340,216,-4,1400);t.text(393,280,'주문 요청',27,ink,1300);
   t.art('server',611,297,.84,0,0,1960);
   arrow(t,802,337,116,-1,2750);t.art('receipt',946,280,1.02,0,0,3020,41,green);
   arrow(t,600,459,-105,0,4330,red);t.line(469,445,23,26,red,4950);t.line(491,444,-24,27,red,5120);
   t.text(363,494,'확인 응답이 끊겼다',29,red,5300);
   t.emphasis(905,480,'주문 한 번',4800,teal,171);
 }),
 page('02','재시도','같은 주문을 다시 보내면?','앱이 자동으로 재시도한다. 서버는 두 요청을 구별할 수 있을까?','서버가 재시도를 새 주문으로 처리해 41번과 42번이 생겼다.',t=>{
   t.art('phone',112,275,.9,0,0,320);
   arrow(t,305,335,252,0,920);t.text(361,279,'첫 요청',28,ink,820);
   arrow(t,305,457,252,-12,2400,red);t.text(353,480,'같은 내용 재전송',27,red,2300);
   t.art('server',585,321,.8,0,0,1200);
   t.art('receipt',831,289,.9,0,0,1790,41,green);t.art('receipt',1017,307,.9,0,0,3430,42,pink);
   t.art('coffee',841,446,.59,0,0,1,2700,green);t.art('coffee',1039,446,.59,0,0,1,4390,pink);
   t.emphasis(856,526,'주문 두 건',4780,red,176);
 }),
 page('03','멱등성 키','같은 키로 다시 보내면, 주문은 한 건','첫 요청과 재시도에 같은 키 K7을 붙인다.','서버는 K7과 주문 41번을 함께 저장한다. 새 주문에는 새 키를 쓴다.',t=>{
   t.art('phone',111,281,.86,0,0,280);
   arrow(t,293,344,232,0,1050);t.text(320,279,'첫 요청 · K7',27,ink,950);
   arrow(t,293,452,232,-8,2850);t.text(317,484,'재시도 · K7',27,teal,2720);
   t.art('server',554,312,.84,0,0,1300);
   t.text(545,533,'K7 → 주문 41번',28,teal,2320);
   arrow(t,755,366,132,0,3600);
   t.art('receipt',923,269,1,0,0,2230,41,green);
   t.text(878,438,'주문 41번 반환',26,ink,4170);
   t.emphasis(912,526,'같은 키',4800,teal,130);
 })
];
