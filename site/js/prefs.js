// Visitor preferences, with switches for testing: ?calm for reduced motion, ?flat for no WebGL.
const asked = new URLSearchParams(location.search);
const motion = matchMedia('(prefers-reduced-motion: reduce)');
export const calm = { get matches() { return motion.matches || asked.has('calm'); } };
export const noGL = asked.has('flat');
export const cold = asked.has('cold');
export const debugging = asked.has('debug');
