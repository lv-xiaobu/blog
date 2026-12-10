// 评测：把 cases.json 里的问题逐个发给函数，检查调用了哪些工具、回答里该有和不该有的内容。
// 用法：ASK_URL=http://localhost:9000 node evals/run.mjs   （改了提示词、换了模型、更新了资料之后跑一遍）
// 注意函数有每小时 20 次的限流，用例数要小于这个数。
import { readFileSync } from 'node:fs';

const url = process.env.ASK_URL ?? 'http://localhost:9000';
const cases = JSON.parse(readFileSync(new URL('./cases.json', import.meta.url), 'utf8'));

async function ask(q) {
  const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ messages: [{ role: 'user', content: q }] }) });
  const raw = await res.text();
  if (!res.ok) throw new Error(`${res.status} ${raw}`);
  let text = '';
  const tools = [];
  for (const line of raw.split('\n')) {
    if (!line.startsWith('data:')) continue;
    const event = JSON.parse(line.slice(5));
    if (event.type === 'delta') text += event.text;
    if (event.type === 'tool') tools.push(event.label);
    if (event.type === 'error') throw new Error(event.message);
  }
  return { text, tools };
}

let failed = 0;
for (const c of cases) {
  const problems = [];
  let out = { text: '', tools: [] };
  try {
    out = await ask(c.q);
    for (const t of c.tools ?? []) if (!out.tools.some((label) => label.includes(t))) problems.push(`没查「${t}」`);
    for (const s of c.include ?? []) if (!out.text.includes(s)) problems.push(`缺「${s}」`);
    if (c.includeAny && !c.includeAny.some((s) => out.text.includes(s))) problems.push(`应包含其一：${c.includeAny.join(' / ')}`);
    for (const s of c.exclude ?? []) if (out.text.includes(s)) problems.push(`不该出现「${s}」`);
    if (c.excludePattern && new RegExp(c.excludePattern).test(out.text)) problems.push(`不该匹配 ${c.excludePattern}`);
  } catch (error) {
    problems.push(`请求失败：${error.message}`);
  }
  if (problems.length) failed += 1;
  console.log(`${problems.length ? '✗' : '✓'} ${c.name}${problems.length ? `  ← ${problems.join('；')}` : ''}`);
  if (problems.length || process.env.VERBOSE) console.log(`    查了：${out.tools.join('、') || '无'}\n    回答：${out.text.replace(/\n/g, ' ').slice(0, 200)}`);
}
console.log(`\n${cases.length - failed}/${cases.length} 通过`);
process.exit(failed ? 1 : 0);
