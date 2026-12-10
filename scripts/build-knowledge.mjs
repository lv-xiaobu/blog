// 把站点内容打包成 functions/ask/knowledge.json，给问答函数当资料库。
// 用法：node scripts/build-knowledge.mjs（内容改了之后重新跑，再重新部署函数）
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const field = (text, key) => text.match(new RegExp(`^${key}:\\s*"?(.*?)"?\\s*$`, 'm'))?.[1] ?? '';

async function collection(dir, summaryKey) {
  const base = path.join(root, 'src/content', dir);
  const out = {};
  for (const file of (await readdir(base)).sort()) {
    if (!/\.mdx?$/.test(file)) continue;
    const raw = await readFile(path.join(base, file), 'utf8');
    const [, front = '', body = ''] = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/) ?? [];
    out[file.replace(/\.mdx?$/, '')] = {
      title: field(front, 'title'),
      summary: field(front, summaryKey),
      // 去掉 mdx 的 import 和组件标签，只留正文
      text: `${front}\n\n${body.replace(/^import .*$/gm, '').replace(/^<[A-Z].*\/>$/gm, '').trim()}`,
    };
  }
  return out;
}

const site = await import(path.join(root, 'src/data/site.ts'));
const workflow = await import(path.join(root, 'src/data/workflow.ts'));

const knowledge = {
  profile: { site: site.site, stats: site.stats, strengths: site.strengths, skills: site.skills, experience: site.experience },
  workflow: {
    intro: workflow.workflowIntro,
    stats: workflow.workflowStats,
    steps: workflow.workflowSteps,
    tools: workflow.workflowTools,
    knowledgeBase: workflow.knowledgeBase,
  },
  projects: await collection('projects', 'summary'),
  posts: await collection('blog', 'description'),
};

const target = path.join(root, 'functions/ask/knowledge.json');
await writeFile(target, JSON.stringify(knowledge));
console.log(`knowledge.json：${Object.keys(knowledge.projects).length} 个项目，${Object.keys(knowledge.posts).length} 篇文章，${(JSON.stringify(knowledge).length / 1024).toFixed(0)} KB`);
