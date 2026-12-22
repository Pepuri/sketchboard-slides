// A controlled lettering comparison. Keep the same illustration, words and timing.
import lesson from '../return-desk/storyboard.mjs';

export const mode = 'hybrid';
export const language = 'en';
export const reviewTitle = 'One scene, three lettering modes';

export default ['formal', 'hybrid', 'sketch'].map((style, i) => {
  const scene = structuredClone(lesson[0]);
  scene.key = String(i + 1).padStart(2, '0');
  scene.mode = style;
  scene.section = style[0].toUpperCase() + style.slice(1);
  return scene;
});
