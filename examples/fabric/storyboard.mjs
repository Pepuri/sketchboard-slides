const ink = '#173044';
const teal = '#087d76';
const blue = '#2355a7';
const rust = '#a05127';
const paper = '#fffdf7';
const lightTeal = '#e2f5ee';
const lightBlue = '#eaf0fc';
const lightRust = '#fff0df';
const muted = '#455d6c';

const learn = 'https://learn.microsoft.com/en-us/fabric';
const oneLake = `${learn}/onelake/onelake-overview`;
const lakehouse = `${learn}/data-engineering/lakehouse-overview`;
const delta = `${learn}/data-engineering/lakehouse-and-delta-tables`;
const parquet = 'https://parquet.apache.org/docs/overview/';
const protocol = 'https://github.com/delta-io/delta/blob/master/PROTOCOL.md';

export function slide(key, section, title, deck, takeaway, sources, design, zoom, series = 'MICROSOFT FABRIC') {
  const elements = [];
  const steps = {};
  function add(type, x, y, width, height, props, at) {
    const id = `${key}-${elements.length + 1}`;
    elements.push({ id, type, x, y, width, height, seed: 12345 + elements.length * 957, ...props });
    if (at) steps[id] = at;
  }
  const box = (x, y, w, h, fill, color, at) =>
    add('rectangle', x, y, w, h, { backgroundColor: fill, strokeColor: color, strokeWidth: 3 }, at);
  const line = (x, y, dx, dy, color, at, arrow = false) =>
    add(arrow ? 'arrow' : 'line', x, y, Math.abs(dx), Math.abs(dy),
      { points: [[0, 0], [dx, dy]], strokeColor: color, strokeWidth: 3 }, at);
  const text = (x, y, label, size, color, at, bold = false) =>
    add('text', x, y, Math.min(1160, 1280 - x - 34), size * 1.25, {
      text: label, fontSize: size, fontFamily: 2, strokeColor: color, roughness: 0,
      customData: { bold },
    }, at);
  const card = (x, y, w, title, detail, fill, color, at) => {
    box(x, y, w, 112, fill, color, at);
    text(x + 22, y + 17, title, 29, color, at, true);
    text(x + 22, y + 64, detail, 22, ink, at);
  };
  text(65, 47, `${series}  /  ${section}`, 18, teal, 0, true);
  text(65, 85, title, 47, ink, 0, true);
  text(66, 155, deck, 24, muted, 0);
  line(67, 210, 1145, 0, teal, 0);
  design({ box, line, text, card });
  line(67, 621, 1145, 0, teal, 0);
  text(67, 646, takeaway, 24, ink, 3500, true);
  return { key, section, title, deck, takeaway, sources, elements, steps, zoom, paper };
}

export default [
  slide('01', '개념 지도', 'OneLake에서 Delta Table까지',
    '저장소, Fabric 항목, 파일 형식, 테이블 형식의 관계를 한눈에 봅니다.',
    'Delta Table은 Parquet 데이터 파일과 트랜잭션 로그로 구성됩니다.',
    [oneLake, lakehouse, delta, protocol], ({ box, line, text, card }) => {
      box(68, 244, 1144, 340, lightTeal, teal, 300);
      text(91, 261, 'OneLake', 28, teal, 300, true);
      text(870, 268, 'Fabric 테넌트의 통합 데이터 레이크', 19, teal, 300);
      box(102, 319, 1075, 231, paper, teal, 980);
      text(124, 335, 'Lakehouse', 28, teal, 980, true);
      text(870, 342, 'Workspace 안의 Fabric 항목', 19, teal, 980);
      card(128, 405, 276, 'Files', '원본 .parquet 파일', lightBlue, blue, 1640);
      card(550, 405, 600, 'Tables  /  Delta Table', 'Parquet 데이터 파일 + _delta_log', lightRust, rust, 2500);
      line(422, 461, 110, 0, blue, 2150, true);
    }),
  slide('02', '저장 구조', 'Lakehouse의 Files와 Tables',
    'Workspace에 만든 Lakehouse의 파일과 테이블은 OneLake에 저장됩니다.',
    'Files에 Parquet을 올린 뒤, 테이블로 로드하면 Tables에서 조회할 수 있습니다.',
    [oneLake, lakehouse, delta], ({ box, line, text, card }) => {
      card(78, 258, 397, 'Workspace / Lakehouse', '예제 항목  Sales.Lakehouse', lightTeal, teal, 300);
      line(280, 379, 0, 55, teal, 950, true);
      line(474, 315, 315, 0, teal, 950);
      line(789, 315, 0, 119, teal, 1200, true);
      card(78, 445, 490, 'Files / incoming', 'sales.parquet 파일을 저장', lightBlue, blue, 1550);
      card(685, 445, 512, 'Tables / sales', 'Delta 형식으로 저장한 sales 테이블', lightRust, rust, 2650);
      line(578, 505, 96, 0, blue, 2110, true);
      text(599, 465, '로드', 20, blue, 2110, true);
    }),
  slide('03', '파일 형식', 'Parquet에서 필요한 열만 읽기',
    '매출 합계에 필요한 amount 열만 선택하는 간단한 예시입니다.',
    'Parquet은 열 단위 데이터 읽기와 압축을 지원하는 파일 형식입니다.',
    [parquet, delta], ({ box, line, text, card }) => {
      const columns = [
        ['date', '12-01', '12-02', '12-03', lightBlue, blue],
        ['product', 'A', 'B', 'A', lightBlue, blue],
        ['amount', '100', '140', '160', lightRust, rust],
      ];
      columns.forEach(([name, a, b, c, fill, color], i) => {
        const x = 80 + i * 214;
        const at = i === 2 ? 1400 : 350;
        box(x, 263, 184, 274, fill, color, at);
        text(x + 25, 283, name, 27, color, at, true);
        line(x + 22, 331, 140, 0, color, at);
        [a, b, c].forEach((value, row) => text(x + 25, 352 + row * 53, value, 25, ink, at));
      });
      line(709, 410, 116, 0, rust, 2200, true);
      card(847, 355, 344, 'SUM(amount)', '100 + 140 + 160 = 400', lightTeal, teal, 2720);
    }, { x: 55, y: 33, scale: 1.10 }),
  slide('04', '테이블 형식', 'Delta 로그가 읽을 파일을 정합니다',
    'Tables/sales 폴더 안에서 트랜잭션 로그와 Parquet 파일이 함께 동작합니다.',
    'Delta 엔진은 로그를 기준으로 특정 버전의 테이블 스냅샷을 읽습니다.',
    [delta, protocol], ({ box, line, text, card }) => {
      box(66, 244, 1146, 338, lightTeal, teal, 300);
      text(88, 262, 'Tables / sales', 27, teal, 300, true);
      card(90, 337, 334, '_delta_log', 'v1의 활성 파일은 B', lightRust, rust, 1450);
      card(533, 337, 305, 'part-B.parquet', 'v1에서 읽는 파일', lightBlue, blue, 750);
      card(866, 337, 321, 'part-A.parquet', 'v1에서 논리적으로 제외', paper, muted, 750);
      line(435, 392, 87, 0, rust, 2150, true);
      text(94, 507, '예시 커밋  v0에서 A 추가 → v1에서 A 제거 및 B 추가', 24, ink, 2700);
    }, { x: 28, y: 28, scale: 1.08 }),
  slide('05', '읽기 흐름', '원본 파일에서 SQL 조회까지',
    'Fabric Lakehouse에서 매출 파일을 불러와 조회하는 예시입니다.',
    '파일을 저장할 때는 Files, SQL로 조회할 Delta Table은 Tables를 사용합니다.',
    [lakehouse, delta], ({ box, line, text, card }) => {
      text(85, 260, '원본 저장', 22, blue, 330, true);
      text(478, 260, 'Delta로 쓰기', 22, rust, 1350, true);
      text(878, 260, '테이블 조회', 22, teal, 2500, true);
      card(80, 308, 315, 'Files', 'incoming/sales.parquet', lightBlue, blue, 330);
      card(472, 308, 322, 'Tables / sales', 'Parquet + _delta_log', lightRust, rust, 1350);
      card(874, 308, 324, 'SQL analytics', '테이블 읽기 전용 SQL', lightTeal, teal, 2500);
      line(407, 364, 51, 0, blue, 900, true);
      line(806, 364, 55, 0, rust, 2050, true);
      box(438, 475, 760, 86, lightTeal, teal, 2980);
      text(464, 496, 'SELECT SUM(amount) FROM sales;', 30, ink, 2980);
    }),
];
