import { animate, inView, scroll } from 'motion';
import { reducedMotion } from './env';

export function initTimeline() {
  document.querySelectorAll<HTMLElement>('[data-timeline]').forEach((box) => {
    const nodes = box.querySelectorAll<HTMLElement>('[data-timeline-node]');
    if (reducedMotion()) {
      nodes.forEach((n) => n.classList.add('is-lit'));
      return;
    }
    const line = box.querySelector<HTMLElement>('[data-timeline-line]');
    if (line) {
      scroll(animate(line, { transform: ['scaleY(0)', 'scaleY(1)'] }, { ease: 'linear' }), {
        target: box,
        offset: ['start 0.7', 'end 0.7'],
      });
    }
    nodes.forEach((n) => inView(n, () => n.classList.add('is-lit'), { margin: '0px 0px -30% 0px' }));
  });
}
