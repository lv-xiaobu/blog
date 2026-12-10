export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const canHover = () => window.matchMedia('(hover: hover) and (pointer: fine)').matches;
export const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
