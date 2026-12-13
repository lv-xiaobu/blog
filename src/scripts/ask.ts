import { url } from '../data/url';
import { reducedMotion } from './env';
import { collect, originOf } from './coins';

type Msg = { role: 'user' | 'assistant'; content: string };
type Ev =
  | { type: 'tool'; label: string; href?: string }
  | { type: 'delta'; text: string }
  | { type: 'done' }
  | { type: 'error'; message: string };

const NET_ERROR = '连不上，稍后再试，或者直接发邮件。';
const MAX_HISTORY = 12;

// 换页时中断上一页还在进行的请求
let running: AbortController | null = null;

export function initAsk() {
  running?.abort();
  running = null;

  const root = document.querySelector<HTMLElement>('[data-ask]');
  if (!root) return;
  const endpoint = root.dataset.endpoint ?? '';
  const log = root.querySelector<HTMLElement>('[data-ask-log]')!;
  const empty = root.querySelector<HTMLElement>('[data-ask-empty]')!;
  const form = root.querySelector<HTMLFormElement>('[data-ask-form]')!;
  const input = root.querySelector<HTMLInputElement>('[data-ask-input]')!;
  const send = root.querySelector<HTMLButtonElement>('[data-ask-send]')!;
  const history: Msg[] = [];
  let busy = false;

  const scrollDown = () => {
    log.scrollTop = log.scrollHeight;
  };

  const addMsg = (role: 'user' | 'ai') => {
    const li = document.createElement('li');
    li.className = 'ask-msg';
    li.dataset.role = role;
    const who = document.createElement('p');
    who.className = 'label ask-who';
    who.textContent = role === 'user' ? 'YOU' : 'AI';
    const tools = document.createElement('div');
    tools.className = 'ask-tools';
    const text = document.createElement('div');
    text.className = 'ask-text';
    li.append(who, tools, text);
    log.append(li);
    empty.hidden = true;
    scrollDown();
    return { li, tools, text };
  };

  const setBusy = (v: boolean) => {
    busy = v;
    input.disabled = v;
    send.textContent = v ? '停止' : '发送';
    send.type = v ? 'button' : 'submit';
  };

  async function ask(question: string) {
    if (busy) return;
    const q = question.trim().slice(0, 500);
    if (!q) return;
    input.value = '';
    // 发出即得，不管接口是否返回
    collect('ask', originOf(send));

    const userMsg = addMsg('user');
    userMsg.text.textContent = q;
    history.push({ role: 'user', content: q });

    const ai = addMsg('ai');
    const node = document.createTextNode('');
    const caret = document.createElement('span');
    caret.className = reducedMotion() ? 'ask-caret' : 'ask-caret tw-cursor';
    caret.setAttribute('aria-hidden', 'true');
    ai.text.append(node, caret);

    const ctrl = new AbortController();
    running = ctrl;
    setBusy(true);
    let answer = '';
    let failed = false;

    const fail = (message: string) => {
      failed = true;
      ai.li.dataset.error = '';
      node.data = message;
      answer = '';
    };

    const handle = (ev: Ev) => {
      if (ev.type === 'tool') {
        const row = document.createElement('p');
        row.className = 'label ask-tool';
        row.append('▸ 翻了 ');
        if (ev.href) {
          const a = document.createElement('a');
          a.href = url(ev.href);
          a.textContent = ev.label;
          row.append(a);
        } else {
          row.append(ev.label);
        }
        ai.tools.append(row);
      } else if (ev.type === 'delta') {
        answer += ev.text;
        node.data = answer;
      } else if (ev.type === 'error') {
        fail(ev.message);
      }
      scrollDown();
    };

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ messages: history.slice(-MAX_HISTORY) }),
        signal: ctrl.signal,
      });
      if (!res.ok || !res.body) {
        let msg = NET_ERROR;
        try {
          msg = (await res.json()).error || msg;
        } catch {}
        fail(msg);
      } else {
        const reader = res.body.getReader();
        const dec = new TextDecoder();
        let buf = '';
        const flush = (frame: string) => {
          for (const line of frame.split('\n')) {
            if (!line.startsWith('data:')) continue;
            try {
              handle(JSON.parse(line.slice(5).trim()) as Ev);
            } catch {}
          }
        };
        for (;;) {
          const { done, value } = await reader.read();
          buf += dec.decode(value, { stream: !done });
          const frames = buf.split('\n\n');
          buf = frames.pop() ?? '';
          frames.forEach(flush);
          if (done) break;
        }
        if (buf.trim()) flush(buf);
      }
    } catch (e) {
      // 主动停止：保留已收到的文字；其余按网络异常处理
      if (!(e instanceof DOMException && e.name === 'AbortError')) fail(NET_ERROR);
    }

    caret.remove();
    if (running === ctrl) running = null;
    if (answer) {
      history.push({ role: 'assistant', content: answer });
    } else {
      history.pop();
      if (!failed) ai.li.remove();
    }
    if (!log.isConnected) return;
    setBusy(false);
    input.focus({ preventScroll: true });
    scrollDown();
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    void ask(input.value);
  });
  send.addEventListener('click', () => {
    if (busy) running?.abort();
  });
  root.querySelectorAll<HTMLElement>('[data-ask-suggest]').forEach((b) =>
    b.addEventListener('click', () => void ask(b.dataset.askSuggest ?? '')),
  );

  const params = new URLSearchParams(location.search);
  const preset = params.get('q');
  if (preset !== null) {
    window.history.replaceState(window.history.state, '', location.pathname + location.hash);
    if (preset.trim()) void ask(preset);
  }
}
