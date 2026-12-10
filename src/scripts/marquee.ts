import { reducedMotion } from './env';

export function initMarquee() {
  if (reducedMotion()) return;
  document.querySelectorAll<HTMLElement>('.marquee').forEach((box) => {
    const anim = box.querySelector('.marquee-track')?.getAnimations()[0];
    if (!anim) return;
    let rate = 1;
    let target = 1;
    let raf = 0;
    const step = () => {
      rate += (target - rate) * 0.08;
      if (Math.abs(target - rate) < 0.01) rate = target;
      anim.updatePlaybackRate(rate);
      raf = rate === target ? 0 : requestAnimationFrame(step);
    };
    const go = (t: number) => {
      target = t;
      if (!raf) raf = requestAnimationFrame(step);
    };
    box.addEventListener('pointerenter', () => go(0));
    box.addEventListener('pointerleave', () => go(1));
  });
}
