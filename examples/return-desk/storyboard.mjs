// Two moments in a fictional library. Keep the furniture in place across the cut.
export const language = 'en';
export const mode = 'sketch';
export const reviewTitle = 'The journey of book 42';

const paper = '#FFFDF6', ink = '#243447', blue = '#45637B', teal = '#087367';
const mint = '#C5E9DA', gold = '#FFCA60', red = '#B54B30', wood = '#FFE7BB';
const shadow = '#E7E6DA', steel = '#D7E6EB', warm = '#DFAA69';
const ring = (x, y, r) => Array.from({length: 25}, (_, i) => [
  x + r * Math.cos(i * Math.PI / 12), y + r * Math.sin(i * Math.PI / 12),
]);

function scene(shelved) {
  const key = shelved ? '02' : '01';
  const title = shelved ? 'How do we confirm its location?' : 'Where is book 42?';
  const takeaway = shelved ? 'A second scan records when book 42 reaches the shelf.'
    : 'The desk logged a return. Book 42 is still on the cart.';
  const elements = [], steps = {}, inkDurations = {};
  function add(kind, data, at, duration) {
    const id = 'p' + key + '-' + kind + '-' + elements.length;
    elements.push({id, seed: 120 + elements.length, roughness: 0, ...data});
    steps[id] = at;
    inkDurations[id] = duration;
  }
  function label(x, baseline, text, fontSize, strokeColor = ink, at = 0, bold = false, textRole = 'label') {
    add('label', {type: 'text', x, y: baseline - fontSize, text, fontFamily: 2, fontSize,
      width: Math.min(1270 - x, text.length * fontSize * .82), height: fontSize * 1.4,
      strokeColor, customData: {bold, textRole}}, at, 270);
  }
  function mark(points, color, width, at, duration, kind) {
    const [x, y] = points[0], filled = kind === 'paint';
    const extent = axis => {
      const values = points.map(p => p[axis]);
      return Math.max(.1, Math.max(...values) - Math.min(...values));
    };
    add(kind, {type: 'line', x, y, width: extent(0), height: extent(1),
      points: points.map(([a,b]) => [a-x,b-y]), strokeWidth: width,
      strokeColor: filled ? 'transparent' : color, backgroundColor: filled ? color : 'transparent',
      customData: {filled}}, at, duration);
  }
  const pen = (points, color = ink, width = 3, at = 0, duration = 230, curve = false) =>
    mark(points, color, width, at, duration, curve ? 'pen' : 'contour');
  const paint = (points, color, at = 0) => mark(points, color, 1, at, 160, 'paint');
  function shape(points, color, border = ink, width = 3, at = 0, duration = 240) {
    paint(points, color, at);
    pen([...points, points[0]], border, width, at, duration);
  }
  function tick(x, y, at) {
    pen([[x,y],[x+8,y+9],[x+26,y-13]], teal, 5, at, 300);
  }
  function scanner(x,y) {
    const part = points => points.map(([a,b]) => [x+a,y+b]);
    shape(part([[-34,34],[-5,37],[-2,43],[-39,43]]), blue);
    shape(part([[-31,5],[-16,6],[-11,36],[-27,36]]), steel);
    shape(part([[-51,-7],[-37,-19],[-3,-15],[0,6],[-37,12],[-50,7]]), blue);
    pen(part([[-32,-14],[-9,-11]]), steel, 2);
    pen(part([[-7,-8],[-6,0]]), gold, 3);
  }

  // The clock and the yellow cover identify the time and the single physical copy.
  label(74,104,title,40,ink,0,true,'title');
  shape(ring(1050,86,24),paper,blue,2.8);
  pen([[1050,86],[1039,85]],blue,3);
  pen([[1050,86],shelved ? [1050,104] : [1065,77]],teal,3);
  label(1092,98,shelved ? '9:30' : '9:10',26,blue,0,false,'number');
  pen([[76,130],[153,127],[230,129],[286,125]],gold,8,0,230,true);
  for (const [x,w] of [[62,354],[465,286],[851,355]]) {
    paint([[x,503],[x+26,492],[x+w-15,494],[x+w,502],[x+w-54,510],[x+51,511]],shadow);
  }

  // Return desk with the first scan recorded on its display.
  shape([[90,384],[374,382],[373,494],[93,497]],wood);
  paint([[93,390],[373,389],[373,404],[94,401]],warm);
  for (let i=0;i<5;i++) pen([[102+i*10,488],[108+i*10,478]],warm,2);
  shape([[76,366],[389,367],[388,390],[75,388]],warm);
  pen([[88,374],[271,375],[361,373]],wood,2);
  label(156,458,'Returns',26,ink,0,true);
  scanner(365,323);
  shape([[173,323],[207,324],[209,357],[170,356]],steel);
  shape([[149,356],[228,356],[236,365],[143,365]],blue);
  shape([[87,229],[289,227],[290,335],[85,336]],steel);
  shape([[97,240],[280,238],[279,316],[96,317]],paper,blue,2);
  pen([[181,326],[196,326]],blue,2);
  tick(109,278,shelved ? 0 : 1570);
  label(144,287,'Returned',20,teal,shelved ? 0 : 1850,true,'ui');

  // Cart frame, wheels, and two unrelated books shown on both pages.
  for (const x of [515,689]) {
    shape([[x-7,448],[x+7,448],[x+5,480],[x-6,480]],steel);
    shape(ring(x,481,17),blue);
    shape(ring(x,481,7),paper,ink,2);
  }
  pen([[439,354],[466,353],[483,370],[488,451],[714,451],[717,313],[734,312]],ink,10);
  pen([[439,353],[465,352],[483,370],[488,451],[714,451],[717,313],[734,312]],steel,4);
  shape([[471,392],[729,390],[727,420],[472,422]],mint);
  pen([[483,411],[713,408]],teal,2);
  for (const [x,y,fill] of [[596,365,steel],[607,340,mint]]) {
    shape([[x,y],[x+96,y-1],[x+96,y+24],[x,y+25]],fill);
    pen([[x+6,y+6],[x+84,y+5],[x+84,y+18],[x+7,y+18]],paper,4);
    pen([[x+8,y+12],[x+72,y+11]],blue,1.6);
  }

  // Shelf and neighbouring volumes stay fixed. Leave an actual gap for the return.
  shape([[861,214],[1178,211],[1193,202],[875,202]],wood);
  shape([[1178,211],[1193,202],[1194,484],[1177,498]],warm);
  shape([[861,214],[1178,211],[1177,498],[859,499]],wood);
  shape([[877,231],[1161,229],[1160,393],[875,394]],'#FBF5E6',ink,2.5);
  paint([[879,232],[1159,231],[1159,241],[892,242],[889,392],[877,392]],'#F2E5CA');
  pen([[861,411],[1175,410]],ink,3);
  for (const [x,w,h,fill,id] of [[882,34,123,mint],[917,37,143,steel],[955,30,115,'#EDAE93',41],
      [1062,35,131,steel,43],[1097,24,139,mint],[1122,33,109,'#EDAE93']]) {
    const y = 392-h;
    shape([[x,y],[x+w-1,y-1],[x+w,392],[x,392]],fill,ink,2.6);
    pen([[x+5,y+11],[x+w-5,y+10]],blue,2);
    if (id) label(x+3,379,String(id),14,ink,0,true,'number');
    else pen([[x+4,375],[x+w-4,375]],paper,7);
  }
  for (let i=0;i<4;i++) pen([[1130+i*10,488],[1136+i*10,478]],warm,2);

  // A single reusable drawing keeps the barcode and the bookmark in the same place.
  const x = shelved ? 990 : 507;
  if (shelved) {
    pen([[526,239],[546,193],[601,176],[689,156],[832,180],[938,211],[1006,237]],
      teal,4.5,310,1010,true);
    pen([[973,240],[1006,237],[989,212]],teal,4.5,1360,190);
    pen([[778,373],[823,373],[863,401]],blue,5);
    scanner(831,329);
  }
  const firstPart = elements.length;
  shape([[x,251],[x+6,246],[x+65,247],[x+66,391],[x+1,391]],
    gold,ink,3.5,0,475);
  pen([[x+8,253],[x+9,386]],red,2.5,0,170);
  paint([[x+45,248],[x+57,248],[x+57,268],[x+51,262],[x+45,269]],red,0);
  label(x+15,301,'42',25,ink,0,true,'number');
  paint([[x+12,313],[x+60,313],[x+60,346],[x+12,346]],paper,0);
  for (const [i,w] of [[16,2],[21,3],[27,1],[31,2],[36,4],[41,1],[46,3],[51,1],[55,2]]) {
    paint([[x+i,318],[x+i+w,318],[x+i+w,341],[x+i,341]],ink,0);
  }
  pen([[x+16,374],[x+58,373]],red,3,0,130);

  const moves = shelved ? [{
    ids: elements.slice(firstPart).map(el => el.id),
    offsets: [[0,-483,0], [1590,-483,0], [2070,-240,-86], [2630,0,0]],
  }] : [];
  if (!shelved) {
    // Follow the first scan. Hold on the missing book between 41 and 43.
    pen([[372,321],[432,324],[499,329],[564,330]],red,3,790,580);
    pen([[1009,295],[1019,286],[1032,286],[1038,295],[1041,307],[1025,319],[1024,331]],
      red,5,4300,470,true);
    pen([[1024,347],[1025,348]],red,7,4850,100);
    label(948,469,'Empty slot',22,red,5100,true,'diagram');
  } else {
    // The same shelf and cart anchor a match cut. Trace the handoff, then scan.
    pen([[838,328],[897,331],[969,330],[1045,329]],red,3,3890,550);
    tick(930,458,4670);
    label(972,469,'Shelved',23,teal,4930,true,'action');
  }
  const end = shelved ? 7420 : 7180;
  label(81,638,takeaway,28,ink,end,true,'annotation');
  const shots = [
    [0,0,0,1280], [shelved ? 2780 : 2700,0,0,1280],
    [shelved ? 3750 : 3800,426,151,816], [shelved ? 6200 : 5910,426,151,816],
    [end-200,0,0,1280],
  ];
  return {key, title, section: shelved ? 'At the shelf' : 'At the desk', takeaway,
    deck: 'A fictional library tracks two events for the same copy, twenty minutes apart.',
    sources: [], paper, elements, steps, inkDurations, shots, moves, clipEnd: end+4200};
}

export default [scene(false), scene(true)];
