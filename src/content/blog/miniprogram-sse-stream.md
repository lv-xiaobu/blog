---
title: "小程序里没有 EventSource，AI 流式对话怎么做"
description: "用 wx.request 的 enableChunked 手动解析 SSE，顺带解决中文被切成乱码的问题。"
date: 2026-06-10
written: 2026-12-10
tags: ["AI", "小程序", "SSE"]
minutes: 6
---

做凡溢健康小程序的 AI 咨询页时，后端给的是标准 SSE 接口：一条 POST 请求，持续往回写 `data: {...}\n\n`。浏览器里用 `fetch` 读流或者 `EventSource` 就行，小程序里这两样都没有。

## 能用的只有 enableChunked

`wx.request` 有个 `enableChunked` 选项，打开后可以在请求任务上监听 `onChunkReceived`，每到一块数据回调一次，拿到的是 `ArrayBuffer`。SSE 的分帧和解码要自己做。

```ts
const task = wx.request({
  url,
  method: 'POST',
  enableChunked: true,
  timeout: 180000,
  data: body,
});

task.onChunkReceived((res) => {
  // res.data 是 ArrayBuffer
});
```

超时要放宽。带多轮工具调用的回答可能跑一两分钟，默认 60 秒会把请求中途掐断，用户看到的就是「网络异常」。

## 坑一：一个汉字被切成两半

分块的边界是按字节切的，不管字符。UTF-8 里一个汉字占 3 个字节，一块数据很可能结束在汉字中间。每块单独解码，就会在流式输出里看到乱码。

我的做法是不急着解码：把收到的字节接到上一次剩下的字节后面，从后往前找最后一个换行符 `0x0A`，只解码换行符之前的部分，剩下的留到下一次。换行符是单字节，在它那里切开一定不会切坏字符。

```ts
let carry = new Uint8Array(0); // 还不能解码的尾巴
let textBuffer = '';           // 已解码、还没凑满一帧的文本

task.onChunkReceived((res) => {
  const bytes = concat(carry, new Uint8Array(res.data));
  const lastNL = bytes.lastIndexOf(0x0a);
  if (lastNL === -1) {
    carry = bytes;
    return;
  }
  carry = bytes.slice(lastNL + 1);
  textBuffer += utf8Decode(bytes.subarray(0, lastNL + 1));

  const frames = textBuffer.split('\n\n');
  textBuffer = frames.pop() ?? '';
  frames.forEach(dispatch);
});
```

这里有两层缓冲：`carry` 管字节，`textBuffer` 管文本。SSE 的一帧以空行结束，所以按 `\n\n` 切，最后一段可能不完整，留着等下一块。

## 坑二：后端没走流式

有时候请求在进入流式之前就失败了，比如参数校验没过，后端直接回一个普通 JSON。这时候 `onChunkReceived` 可能收到一段不成帧的数据，也可能什么都收不到，页面会一直停在「发送中」。

所以 `success` 回调里要兜底：请求结束了但还没收到结束事件，就把缓冲里剩下的内容当成普通 JSON 试着解析，拿到业务错误码；解析不了就按连接中断处理。

## 事件分发

每帧去掉 `data:` 前缀后是一段 JSON，按 `type` 分发：文本增量追加到当前气泡，工具调用显示「正在查询报告」之类的状态，追问选项渲染成单选多选卡片，结束事件带回会话 ID。

返回的 `task` 留着，用户点停止时调 `task.abort()`。

## 切后台怎么办

小程序切到后台，请求很可能被系统断掉。回到前台时用会话 ID 重新拉一次这条会话的完整消息，比试图续上流要可靠得多。
