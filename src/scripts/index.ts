import { initReveal } from './reveal';
import { initDecode } from './decode';
import { initCountup } from './countup';
import { initSpotlight } from './spotlight';
import { initTilt } from './tilt';
import { initMagnetic } from './magnetic';
import { initRipple } from './ripple';
import { initCursor } from './cursor';
import { initHeader } from './header';
import { initTheme } from './theme';
import { initTimeline } from './timeline';
import { initCopy } from './copy';
import { initMarquee } from './marquee';
import { initReading } from './reading';
import { initFilter } from './filter';

document.addEventListener('astro:page-load', () => {
  // 挂在 document / window 上的监听，模块内部各自只绑一次
  initTheme();
  initSpotlight();
  initCursor();
  initTilt();
  initMagnetic();
  initRipple();
  initCopy();
  initHeader();
  // 依赖页面元素的效果，每次换页重新扫描
  initReveal();
  initDecode();
  initCountup();
  initTimeline();
  initMarquee();
  initReading();
  initFilter();
});
