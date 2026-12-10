// 假的 DeepSeek 上游，用来在没有 key 的情况下测函数的工具循环和流式转发。
// 第一轮返回一个分片下发的工具调用，第二轮返回文字。
import http from 'node:http';

const sse = (res, chunks) => {
  res.writeHead(200, { 'content-type': 'text/event-stream' });
  for (const c of chunks) res.write(`data: ${JSON.stringify({ choices: [{ delta: c }] })}\n\n`);
  res.end('data: [DONE]\n\n');
};

http
  .createServer(async (req, res) => {
    let raw = '';
    for await (const chunk of req) raw += chunk;
    const body = JSON.parse(raw);
    const hasToolResult = body.messages.some((m) => m.role === 'tool');
    console.error(`[mock] roles=${body.messages.map((m) => m.role).join(',')} tools=${body.tools.length}`);
    if (!hasToolResult) {
      sse(res, [
        { tool_calls: [{ index: 0, id: 'call_1', function: { name: 'get_project', arguments: '{"id":"dappos' } }] },
        { tool_calls: [{ index: 0, function: { arguments: '-wallet"}' } }] },
        { tool_calls: [{ index: 1, id: 'call_2', function: { name: 'get_profile', arguments: '{}' } }] },
      ]);
    } else {
      const tool = body.messages.find((m) => m.role === 'tool');
      sse(res, [{ content: '他在 dappOS ' }, { content: `做了多签。资料长度 ${tool.content.length}` }]);
    }
  })
  .listen(9101, () => console.error('[mock] :9101'));
