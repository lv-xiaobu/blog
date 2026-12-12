import { initReveal } from './reveal';
import { initDecode } from './decode';
import { initTypewriter } from './typewriter';
import { initCountup } from './countup';
import { initPixelburst } from './pixelburst';
import { initCursor } from './cursor';
import { initHeader } from './header';
import { initTheme } from './theme';
import { initTimeline } from './timeline';
import { initCopy } from './copy';
import { initMarquee } from './marquee';
import { initReading } from './reading';
import { initFilter } from './filter';
import { initAsk } from './ask';
import { initHarbor } from './harbor';
import { initXiaogang } from './xiaogang';
import { initDissolve } from './dissolve';

document.addEventListener('astro:page-load', () => {
  // 挂在 document / window 上的监听，模块内部各自只绑一次
  initTheme();
  initCursor();
  initPixelburst();
  initCopy();
  initHeader();
  initHarbor();
  initXiaogang();
  initDissolve();
  // 依赖页面元素的效果，每次换页重新扫描
  initReveal();
  initDecode();
  initTypewriter();
  initCountup();
  initTimeline();
  initMarquee();
  initReading();
  initFilter();
  initAsk();
});
