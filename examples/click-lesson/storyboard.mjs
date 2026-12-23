// Reuse a fictional library scene. The desk, shelf and finding each get a click.
import original from '../return-desk/storyboard.mjs';

export const mode = 'hybrid';
export const language = 'en';
export const reviewTitle = 'Where is book 42?';

const {shots, moves, ...page} = structuredClone(original[0]);
const ids = (first, last) => page.elements.slice(first,last+1).map(e=>e.id);
const id = i => page.elements[i].id;
for (const i of [40,123,124]) page.elements[i].customData.textRole = 'annotation';
page.lesson = [
  {duration:3200, actions:[
    ['draw', ids(7,20), 0,650],
    ['fade', id(21),680,190],
    ['draw', ids(22,39),920,820],
    ['write',id(40),1810,360],
    ['draw',ids(119,120),2260,480]
  ]},
  {duration:4450, actions:[
    ['draw',ids(41,86),0,1460], ['fade',id(87),1510,150],
    ['draw',ids(88,90),1710,230], ['fade',id(91),1990,150],
    ['draw',[...ids(92,107),...ids(109,118)],2190,870],
    ['fade',id(108),3090,175],
    ['draw',ids(121,122),3310,325], ['write',id(123),3660,390]
  ]},
  {duration:2100, actions:[['write',id(124),0,1370]]}
];
export default [page];
