import { inView } from 'motion';

export function initWebCorner() {
  document.querySelectorAll<SVGElement>('[data-web]').forEach((el) => {
    inView(el, () => el.setAttribute('data-drawn', ''), { amount: 0.3 });
  });
}
