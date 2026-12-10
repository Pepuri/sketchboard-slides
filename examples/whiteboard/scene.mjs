export const colors = {
  ink: '#253b36', teal: '#087f70', red: '#bc4b34', amber: '#b16c19',
  paper: '#fffcf1', green: '#c7e9d6', yellow: '#f8df9d', pink: '#f6d3c8', shadow: '#e4dcca',
};
const { ink, teal, red, amber, paper, green, yellow, pink, shadow } = colors;
export const duration = 32000;
export const shots = [
  [0, 0, 0, 1], [3700, 0, 0, 1], [5000, 43, 55, .92],
  [8500, 43, 55, .92], [10400, 860, 35, .94],
  [15800, 840, 35, .94], [17100, 1020, 65, .82],
  [18300, 1020, 65, .82], [20000, 1800, 0, 1],
  [25700, 1800, 0, 1], [26800, 2010, 73, .83],
  [29000, 2010, 73, .83], [30500, 1800, 0, 1], [32000, 1800, 0, 1],
];
export const beats = [
  [0, '한 번 눌렀는데 왜 두 건이 생길까요?', '주문 버튼을 누르면 앱이 서버로 요청을 보냅니다.'],
  [3600, '서버는 주문 #41을 만들었습니다.', '그런데 확인 응답이 중간에 끊겨 앱은 성공 여부를 모릅니다.'],
  [8900, '앱은 같은 주문을 다시 요청합니다.', '서버가 재시도를 새 주문으로 처리하면 영수증이 두 장이 됩니다.'],
  [16400, '버튼 한 번, 주문은 두 건.', '응답이 사라져도 서버가 저장한 주문은 남아 있습니다.'],
  [19100, '이번에는 요청에 주문표 K7을 붙입니다.', '같은 시도를 다시 보낼 때 같은 키를 붙입니다.'],
  [24000, '서버가 K7에 연결된 기존 주문을 찾아냅니다.', 'K7을 보고 기존 주문 #41의 결과를 돌려줍니다.'],
  [27900, '재시도는 여러 번, 주문 생성은 한 번.', '같은 작업에는 같은 멱등성 키를 사용합니다.'],
];
export const chapters = [
  [0, '응답이 끊기는 순간'], [9000, '주문이 두 건이 되는 이유'], [19200, '같은 키로 다시 보내기'],
];
export const marks = [];

function stroke(points, at, span, color = ink, width = 5, motion = [], brush = false, tag) {
  marks.push({ points, at, span, color, width, motion, brush, tag });
}
function fill(points, color, at, motion = []) {
  marks.push({ points, color, at, span: 260, fill: true, motion });
}
export function curve(knots) {
  return knots.slice(0, -1).flatMap((p, i) => {
    const a = knots[Math.max(0, i - 1)];
    const b = knots[i + 1];
    const c = knots[Math.min(knots.length - 1, i + 2)];
    return Array.from({ length: 6 }, (_, j) => {
      const s = j / 6;
      return p.map((k, d) => Math.round((2 * k + (-a[d] + b[d]) * s +
        (2*a[d] - 5*k + 4*b[d] - c[d]) * s*s +
        (-a[d] + 3*k - 3*b[d] + c[d]) * s*s*s) * 5) / 10);
    });
  }).concat([knots.at(-1)]);
}
function box(x, y, w, h) {
  return [[x+5,y+3],[x+w*.48,y],[x+w-2,y+3],[x+w,y+h*.61],
    [x+w-5,y+h-1],[x+w*.45,y+h+2],[x+2,y+h-1],[x,y+h*.48],[x+5,y+3]];
}
function arrow(knots, at, span, color) {
  const p = curve(knots);
  stroke(p, at, span, color, 6);
  const [x,y] = p.at(-1);
  const [px,py] = p.at(-4);
  const angle = Math.atan2(y-py, x-px);
  stroke([[x-22*Math.cos(angle-.63),y-22*Math.sin(angle-.63)],[x,y],
    [x-22*Math.cos(angle+.63),y-22*Math.sin(angle+.63)]], at+span-40, 140, color, 6);
}
const glyphs = {
  '주': [[[1,1],[10,1]],[[5,1],[4,5],[0,8]],[[5,3],[8,6],[10,7]],[[0,10],[11,10]],[[6,10],[6,15]]],
  '문': [[[2,1],[10,1],[10,6],[2,6],[2,1]],[[0,8],[12,8]],[[6,8],[6,11]],[[3,11],[3,15],[11,15]]],
  '한': [[[4,0],[7,0]],[[1,3],[10,3]],[[8,6],[7,4],[4,4],[2,6],[3,8],[6,9],[8,6]],[[12,0],[12,10]],[[12,5],[16,5]],[[4,11],[4,15],[14,15]]],
  '번': [[[1,0],[1,7],[8,7],[8,0]],[[1,3],[8,3]],[[8,3],[12,3]],[[12,0],[12,9]],[[4,10],[4,15],[12,15]]],
  '두': [[[11,0],[2,0],[2,6],[11,6]],[[0,9],[12,9]],[[6,9],[6,15]]],
  '건': [[[0,1],[8,1],[7,5],[2,9]],[[12,0],[12,10]],[[8,5],[12,5]],[[5,11],[5,15],[13,15]]],
  '같': [[[1,1],[7,1],[7,5]],[[3,5],[3,9],[8,9]],[[11,0],[11,9]],[[11,4],[15,4]],[[2,11],[12,11]],[[2,14],[12,14]]],
  '은': [[[10,4],[8,1],[4,1],[2,4],[4,7],[8,7],[10,4]],[[0,9],[12,9]],[[2,11],[2,15],[11,15]]],
  '키': [[[1,1],[8,1],[8,5],[4,9],[1,11]],[[1,6],[7,6]],[[12,0],[12,14]]],
  '멱': [[[1,1],[7,1],[7,7],[1,7],[1,1]],[[8,3],[12,3]],[[8,6],[12,6]],[[12,0],[12,9]],[[4,11],[12,11],[12,15]]],
  '등': [[[11,1],[2,1],[2,5],[11,5]],[[0,8],[13,8]],[[10,12],[8,10],[4,10],[2,12],[3,14],[7,15],[10,14],[10,12]]],
  '성': [[[5,1],[4,5],[0,8]],[[5,3],[7,6],[9,7]],[[9,3],[13,3]],[[13,0],[13,9]],[[12,12],[10,10],[6,10],[4,12],[5,14],[8,15],[12,14],[12,12]]],
  K: [[[0,0],[0,13]],[[9,0],[1,7],[10,13]]],
  7: [[[0,0],[10,0],[4,13]]],
  1: [[[1,3],[5,0],[5,13]],[[1,13],[9,13]]],
  2: [[[0,3],[2,0],[7,0],[10,3],[9,6],[0,13],[10,13]]],
};
function soften(points) {
  return [points[0], ...points.slice(1).flatMap((p, i) => {
    const prev = points[i];
    return [.18, .5, .82].map(f => prev.map((value, axis) => value+(p[axis]-value)*f));
  }), points.at(-1)];
}
function write(text, x, y, scale, at, color = ink, motion = [], tag) {
  let letter = 0;
  for (const ch of text) {
    if (ch === ' ') { x += 8*scale; continue; }
    if (!glyphs[ch]) throw new Error(`Missing handwritten glyph: ${ch}`);
    const strokes = glyphs[ch];
    for (const [s, part] of strokes.entries()) {
      const offset = .45 * Math.sin(letter * 1.7);
      const lean = .075 + .048 * Math.cos(letter * 1.8);
      const pen = soften(part.map(([a,b], i) =>
        [x+(a+(8-b)*lean)*scale+.4*(i%2),y+(b+offset+a*.025)*scale+.4*(i%3)]));
      const distance = pen.slice(1).reduce((sum,[a,b],i) =>
        sum + Math.hypot(a-pen[i][0],b-pen[i][1]),0);
      const span = Math.max(95, Math.min(235, distance*2.9));
      stroke(pen, at, span, color, 1.52*scale, motion, true, tag);
      at += span * .55 + 7*Math.sin(s+letter);
    }
    x += ((/[A-Z0-9]/.test(ch) ? 13 : 17.7 + Math.sin(letter) * .8) * scale);
    at += 38;
    letter++;
  }
}
function label(value, x, y, size, at, color = ink, motion = []) {
  marks.push({ value, x, y, size, at, span: 290, color, motion });
}
function receipt(x, y, at, number, tone, motion = []) {
  const shape = [[x,y],[x+134,y+5],[x+132,y+147],[x+115,y+136],[x+99,y+147],
    [x+80,y+136],[x+63,y+148],[x+45,y+137],[x+26,y+148],[x+1,y+140],[x,y]];
  fill(shape.map(([a,b])=>[a+9,b+8]), shadow, at+390, motion);
  fill(shape, tone, at+390, motion);
  stroke(shape, at, 470, ink, 4.5, motion);
  label(`ORDER #${number}`, x+15, y+43, 19, at+450, ink, motion);
  stroke([[x+15,y+66],[x+111,y+65]], at+550, 260, teal, 4, motion);
  stroke([[x+16,y+86],[x+86,y+85]], at+690, 180, ink, 3, motion);
  stroke([[x+17,y+106],[x+73,y+105]], at+770, 180, ink, 3, motion);
}
function phone(x, y, at) {
  fill(box(x+13,y+10,175,304), shadow, at+640);
  fill(box(x,y,175,304), green, at+640);
  stroke(curve(box(x,y,175,304)), at, 670, ink, 6);
  fill(box(x+17,y+35,143,223), paper, at+720);
  stroke(box(x+17,y+35,143,223), at+470, 500, ink, 4);
  stroke([[x+69,y+20],[x+102,y+20]], at+960, 210);
  stroke(curve([[x+78,y+282],[x+83,y+274],[x+95,y+274],[x+102,y+281],[x+91,y+287],[x+78,y+282]]), at+1030, 260);
  coffee(x+55,y+68,.61,at+1100,green);
  fill(box(x+36,y+170,105,47), yellow, at+1250);
  label('주문하기', x+50, y+202, 23, at+1450);
}
function server(x,y,at) {
  for (let i=0;i<3;i++) {
    const top=y+i*58;
    fill(box(x+9,top+6,205,52), shadow, at+i*170+310);
    fill(box(x,top,205,52), i===1 ? yellow : paper, at+i*170+310);
    stroke(box(x,top,205,52), at+i*170, 370, ink, 5);
    stroke([[x+22,top+22],[x+39,top+22]], at+i*170+340, 130, teal, 6);
    stroke([[x+124,top+21],[x+177,top+21]], at+i*170+390, 210, ink, 4);
  }
  label('주문 서버', x+45,y+217, 27, at+760);
}
function envelope(x,y,at,motion,color = yellow) {
  fill(box(x,y,85,53),color,at,motion);
  stroke(box(x,y,85,53),at,300,ink,4,motion);
  stroke([[x+4,y+5],[x+43,y+29],[x+81,y+5]],at+180,330,ink,4,motion);
}
function post(x,y,keyAt, moveAt, dx, dy) {
  const motion = [[moveAt,0,0],[moveAt+1100,dx,dy]];
  fill(box(x,y,90,60),green,keyAt,motion);
  stroke(box(x,y,90,60),keyAt,360,teal,4,motion);
  write('K7',x+17,y+12,2.4,keyAt+220,teal,motion);
}

function coffee(x,y,scale,at,tone) {
  const map = points => points.map(([a,b])=>[x+a*scale,y+b*scale]);
  const outline = [[9,28],[18,91],[30,97],[63,98],[78,91],[87,28],[9,28]];
  const sleeve = [[13,52],[83,52],[78,77],[17,77],[13,52]];
  fill(map(outline),paper,at+240);
  stroke(map(outline),at,330,ink,4.2*scale);
  fill(map(sleeve),tone,at+360);
  stroke(map([[13,52],[81,52],[78,77],[17,77]]),at+350,225,teal,3*scale);
  const lid = [[3,29],[7,18],[24,15],[28,7],[63,7],[70,14],[88,18],[94,29],[3,29]];
  fill(map(lid),tone,at+320);
  stroke(map(lid),at+285,265,ink,4*scale);
  stroke(map(curve([[43,72],[36,64],[38,57],[47,61],[54,57],[58,63],[49,71],[43,72]])),
    at+575,300,teal,3.1*scale);
}

function customer(x,y,at) {
  const p = points => points.map(([a,b])=>[x+a,y+b]);
  const seam = (points, delay, span, color=ink, width=4.2) =>
    stroke(p(curve(points)),at+delay,span,color,width);
  const head = [[29,31],[55,14],[83,19],[97,43],[96,64],[108,77],
    [97,81],[90,98],[68,114],[43,103],[24,76],[24,51],[29,31]];
  const hair = [[20,71],[14,51],[26,26],[46,13],[76,9],[93,18],[104,36],
    [96,50],[79,34],[64,44],[48,35],[40,62],[28,57],[20,71]];
  const shirt = [[61,120],[89,122],[122,147],[140,202],[123,243],
    [27,244],[13,217],[20,162],[42,135],[61,120]];
  const drawShape = (outline, shade, delay) => {
    fill(p(curve(outline)),shade,at+delay+205);
    seam(outline,delay,490);
  };
  drawShape(shirt,green,0);
  drawShape(head,'#f2c7a6',120);
  drawShape(hair,'#535247',280);
  seam([[56,120],[67,136],[80,137],[91,119]],550,250);
  seam([[30,159],[42,174],[43,221]],600,270,teal);
  seam([[112,157],[108,179],[118,210]],645,310,teal);
  seam([[77,63],[80,60],[85,65]],700,220,ink,3.5);
  seam([[79,85],[85,87],[93,83]],745,225,red,3.4);
  const arm = [[104,182],[122,194],[151,178],[169,157],[175,158],
    [174,169],[164,187],[137,212],[115,208],[104,182]];
  drawShape(arm,'#f2c7a6',730);
  seam([[47,36],[61,25],[79,23]],780,295,'#9b8767',3.4);
  seam([[37,222],[57,228],[78,225]],900,285,teal,3.4);
}

stroke(curve([[91,181],[175,174],[293,178],[384,172]]), 400, 800, '#eed289', 24);
write('주문 한 번',102,105,3.8,310,ink);
customer(76,285,490);
phone(245,237,730);
server(690,262,1800);
arrow([[430,386],[490,345],[573,340],[672,367]],2400,1220,teal);
envelope(432,322,2630,[[3200,0,0],[4000,205,-24]]);
receipt(950,255,4060,41,green,[[4860,0,0],[5740,77,-16],[10250,77,-16],[12080,315,-22]]);
arrow([[682,505],[627,522],[603,521]],5650,770,amber);
arrow([[532,521],[488,513],[438,489]],5730,740,amber);
stroke([[554,497],[580,542]],6420,250,red,7);
stroke([[584,500],[552,539]],6680,250,red,7);
label('응답 끊김', 503,579,29,6800,red);

stroke(curve([[1062,168],[1160,164],[1290,165],[1440,166]]), 9550, 890, '#f2c9b9', 26);
write('주문 두 건',1083,92,4.2,9550,red,[],'duplicate-title');
arrow([[1070,483],[1214,548],[1404,521],[1491,411]],10700,1530,red);
label('같은 주문을 다시 보냄', 1105,612,27,11700,red);
envelope(1097,499,10900,[[11650,0,0],[12750,335,-118]],pink);
receipt(1490,247,13750,42,pink,[[14500,0,0],[15450,115,18]]);
coffee(1304,394,.87,14920,green);
coffee(1643,418,.87,15420,pink);
stroke(curve([[1378,559],[1486,553],[1620,558],[1762,548]]),15700,1370,red,6);
label('둘 다 저장됨', 1500,596,31,16150,red);

stroke(curve([[1899,170],[1999,166],[2112,169],[2203,158]]),19250,1100,'#c5e5d0',30);
write('같은 키', 1925,97,4.1,19370,teal);
phone(1895,245,19950);
server(2480,255,20350);
arrow([[2090,359],[2200,295],[2357,299],[2460,345]],21400,1270,teal);
post(2110,276,21450,22300,248,-15);
arrow([[2101,461],[2207,501],[2367,478],[2463,409]],23100,1430,teal);
post(2120,414,22950,24090,239,-10);
receipt(2768,247,24600,41,green,[[25300,0,0],[26400,-40,16]]);
coffee(2761,420,.81,26250,green);
arrow([[2701,365],[2733,358],[2756,350]],24550,550,teal);
stroke(curve([[2475,489],[2562,514],[2674,511],[2770,474]]),26300,1000,teal,5);
label('K7 → #41',2518,552,33,26700,teal);
stroke(curve([[2310,651],[2420,648],[2530,644],[2632,650]]),27650,1350,'#c5e5d0',22);
write('주문 한 번',2320,586,3.8,27650,teal,[],'final-title');

export function addLessonTitle() {
  write('멱등성 키', 2460, 105, 3.55, 0, teal, [], 'key-definition');
}

// Reuse the board illustrations in independent, paginated lessons.
export function illustrate(kind, ...args) {
  const start = marks.length;
  ({customer,phone,server,receipt,coffee,write})[kind](...args);
  return marks.splice(start);
}
