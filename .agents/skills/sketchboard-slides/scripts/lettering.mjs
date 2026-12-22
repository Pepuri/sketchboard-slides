/** Resolve a page and an editable label independently. Never infer a role from its language. */
const styles = {
  formal: { family: 'Arial, Malgun Gothic', scale: 1 },
  sketch: { family: 'Segoe Print, Nanum Pen Script, Malgun Gothic', scale: 1.17 },
  code: { family: 'Consolas, Malgun Gothic', scale: 1 },
};
const hand = new Set(['diagram', 'action', 'question', 'annotation', 'definition']);
const print = new Set(['section', 'title', 'subtitle', 'body', 'step', 'label', 'product',
  'ui', 'table', 'number', 'caption', 'source', 'code']);

export function pageMode(deck, override) {
  if (!['formal', 'hybrid', 'sketch'].includes(deck)) throw new Error('Invalid deck mode ' + deck);
  const current = override ?? deck;
  if (current !== deck && (deck !== 'hybrid' || !['formal', 'sketch'].includes(current))) {
    throw new Error('Choose a hybrid deck for per-page mode changes. Invalid page mode ' + current);
  }
  return current;
}

export function lettering(mode, data = {}) {
  pageMode(mode);
  let style = mode;
  if (mode === 'hybrid') {
    const role = data.textRole ?? 'body';
    if (!hand.has(role) && !print.has(role)) throw new Error('Unknown textRole ' + role);
    style = data.lettering ?? (role === 'code' ? 'code' : hand.has(role) ? 'sketch' : 'formal');
    if (!Object.hasOwn(styles, style)) throw new Error('Unknown lettering ' + style);
  }
  return { style, ...styles[style] };
}
