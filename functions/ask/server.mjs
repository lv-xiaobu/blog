// 博客问答函数。一个不带依赖的 Node HTTP 服务，阿里云函数计算（自定义运行时）和腾讯云 Web 函数都按 9000 端口启动它。
// 环境变量：
//   DEEPSEEK_API_KEY  必填。只配在云函数平台的环境变量里，不进仓库
//   DEEPSEEK_MODEL    可选，默认 deepseek-chat
//   DEEPSEEK_BASE_URL 可选，默认 https://api.deepseek.com（本地测试时指向假上游）
//   ALLOW_ORIGINS     可选，逗号分隔，默认只放行博客域名和本地开发地址
//   PORT              可选，默认 9000
import http from 'node:http';
import { readFileSync } from 'node:fs';
import { systemPrompt, tools, runTool } from './prompt.mjs';

const knowledge = JSON.parse(readFileSync(new URL('./knowledge.json', import.meta.url), 'utf8'));
const SYSTEM = systemPrompt(knowledge);
const TOOLS = tools(knowledge);

const BASE_URL = process.env.DEEPSEEK_BASE_URL ?? 'https://api.deepseek.com';
const MODEL = process.env.DEEPSEEK_MODEL ?? 'deepseek-chat';
const ORIGINS = (process.env.ALLOW_ORIGINS ?? 'https://lv-xiaobu.github.io,http://localhost:4321').split(',');

// 用量限制。计数存在内存里，实例回收后清零，只能挡住连续刷，挡不住有耐心的人；
// 真正的上限是 DeepSeek 账户余额，充多少最多花多少。
const LIMITS = { perIpPerHour: 20, perDay: 500, maxMessages: 12, maxChars: 500, maxBody: 16 * 1024, maxRounds: 4, maxTokens: 800 };
const hits = new Map(); // ip -> 时间戳数组
let day = { date: '', count: 0 };

function overLimit(ip) {
  const now = Date.now();
  const today = new Date(now).toISOString().slice(0, 10);
  if (day.date !== today) day = { date: today, count: 0 };
  if (day.count >= LIMITS.perDay) return '今天的提问次数用完了，明天再来，或者直接发邮件。';
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 3600_000);
  if (recent.length >= LIMITS.perIpPerHour) return '问得太快了，过一会儿再来。';
  recent.push(now);
  hits.set(ip, recent);
  day.count += 1;
  if (hits.size > 5000) hits.clear();
  return null;
}

// 只接受 user / assistant 两种角色的纯文本，长度和条数都有上限
function parseMessages(body) {
  const list = body?.messages;
  if (!Array.isArray(list) || list.length === 0) return null;
  const clean = [];
  for (const m of list.slice(-LIMITS.maxMessages)) {
    if ((m?.role !== 'user' && m?.role !== 'assistant') || typeof m.content !== 'string') return null;
    const max = m.role === 'user' ? LIMITS.maxChars : 2000;
    clean.push({ role: m.role, content: m.content.slice(0, max) });
  }
  return clean.at(-1).role === 'user' && clean.at(-1).content.trim() ? clean : null;
}

// 调一轮模型，边收边把文字转发出去；返回这一轮的完整回复（含工具调用）
async function modelRound(messages, onText) {
  const res = await fetch(`${BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${process.env.DEEPSEEK_API_KEY}` },
    body: JSON.stringify({ model: MODEL, messages, tools: TOOLS, stream: true, temperature: 0.2, max_tokens: LIMITS.maxTokens }),
    signal: AbortSignal.timeout(60_000),
  });
  if (!res.ok || !res.body) throw new Error(`upstream ${res.status}: ${(await res.text()).slice(0, 200)}`);

  let content = '';
  const calls = []; // 工具调用是按 index 分片下发的，要自己拼
  let buffer = '';
  const decoder = new TextDecoder();
  for await (const chunk of res.body) {
    buffer += decoder.decode(chunk, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      const data = line.startsWith('data:') ? line.slice(5).trim() : '';
      if (!data || data === '[DONE]') continue;
      let delta;
      try {
        delta = JSON.parse(data).choices?.[0]?.delta;
      } catch {
        continue; // 上游偶尔会发注释行或不完整的行
      }
      if (!delta) continue;
      if (delta.content) {
        content += delta.content;
        onText(delta.content);
      }
      for (const part of delta.tool_calls ?? []) {
        const call = (calls[part.index] ??= { id: '', type: 'function', function: { name: '', arguments: '' } });
        if (part.id) call.id = part.id;
        if (part.function?.name) call.function.name += part.function.name;
        if (part.function?.arguments) call.function.arguments += part.function.arguments;
      }
    }
  }
  return { content, calls: calls.filter(Boolean) };
}

async function answer(userMessages, send) {
  const messages = [{ role: 'system', content: SYSTEM }, ...userMessages];
  for (let round = 0; round < LIMITS.maxRounds; round += 1) {
    const { content, calls } = await modelRound(messages, (text) => send({ type: 'delta', text: text.replaceAll('`', '') }));
    if (calls.length === 0) return;
    messages.push({ role: 'assistant', content: content || null, tool_calls: calls });
    for (const call of calls) {
      let args = {};
      try {
        args = JSON.parse(call.function.arguments || '{}');
      } catch {
        // 参数不是合法 JSON 时按空参数处理，工具会返回「没有这个 id」，模型可以自己纠正
      }
      const result = runTool(knowledge, call.function.name, args);
      send({ type: 'tool', label: result.label, href: result.href });
      messages.push({ role: 'tool', tool_call_id: call.id, content: result.content });
    }
  }
  send({ type: 'delta', text: '\n（查的资料太多，先说到这里。可以把问题问得具体一点。）' });
}

function cors(req) {
  const origin = req.headers.origin;
  return {
    'access-control-allow-origin': ORIGINS.includes(origin) ? origin : ORIGINS[0],
    'access-control-allow-methods': 'POST, OPTIONS',
    'access-control-allow-headers': 'content-type',
    'access-control-max-age': '86400',
    vary: 'origin',
  };
}

const server = http.createServer(async (req, res) => {
  const headers = cors(req);
  const json = (status, body) => res.writeHead(status, { ...headers, 'content-type': 'application/json; charset=utf-8' }).end(JSON.stringify(body));

  if (req.method === 'OPTIONS') return res.writeHead(204, headers).end();
  if (req.method !== 'POST') return json(405, { error: '只支持 POST' });
  if (req.headers.origin && !ORIGINS.includes(req.headers.origin)) return json(403, { error: '来源不在允许列表里' });
  if (!process.env.DEEPSEEK_API_KEY) return json(500, { error: '函数没有配置 DEEPSEEK_API_KEY' });

  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > LIMITS.maxBody) return json(413, { error: '内容太长' });
  }
  let messages;
  try {
    messages = parseMessages(JSON.parse(raw));
  } catch {
    messages = null;
  }
  if (!messages) return json(400, { error: '请求格式不对' });

  const ip = String(req.headers['x-forwarded-for'] ?? req.headers['x-scf-remote-addr'] ?? req.socket.remoteAddress ?? '').split(',')[0].trim();
  const limited = overLimit(ip);
  if (limited) return json(429, { error: limited });

  res.writeHead(200, { ...headers, 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-cache', 'x-accel-buffering': 'no' });
  const send = (event) => res.write(`data: ${JSON.stringify(event)}\n\n`);
  try {
    await answer(messages, send);
    send({ type: 'done' });
  } catch (error) {
    console.error(error);
    send({ type: 'error', message: '回答的时候出错了，稍后再试，或者直接发邮件。' });
  }
  res.end();
});

server.listen(Number(process.env.PORT ?? 9000), '0.0.0.0', () => console.log(`ask function on :${server.address().port}`));
