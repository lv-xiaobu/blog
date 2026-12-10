import { inView } from 'motion';
import { reducedMotion } from './env';

export function initTimeline() {
  document.querySelectorAll<HTMLElement>('[data-timeline]').forEach((box) => {
    const nodes = box.querySelectorAll<HTMLElement>('[data-timeline-node]');
    if (reducedMotion()) {
      nodes.forEach((n) => n.classList.add('is-lit'));
      return;
    }
    nodes.forEach((n) => inView(n, () => n.classList.add('is-lit'), { margin: '0px 0px -30% 0px' }));
  });
}
