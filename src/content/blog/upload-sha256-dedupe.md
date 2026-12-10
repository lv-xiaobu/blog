---
title: "小程序批量传文件：秒传、并发队列和一个不骗人的进度条"
description: "体检报告上传的三个细节：先算哈希再决定传不传，控制同时上传的数量，把上传和解析合成一条进度。"
date: 2026-07-14
written: 2026-12-10
tags: ["小程序", "上传", "体验"]
minutes: 7
---

凡溢健康的用户会一次上传好几份体检报告，PDF 和照片混着来，大的几十兆。最早的版本是选完文件挨个传，传完等解析。问题有三个：同一份报告反复传、几个大文件一起传把网络挤死、进度条走到 100% 之后还要干等半分钟。

## 先算哈希，再决定传不传

用户经常把同一份报告传两遍，尤其是换手机之后。文件传上去才发现重复，流量和时间都白花了。

改成上传前先在本地算 sha256，拿哈希问后端「这个文件你有没有」：

```ts
const fs = Taro.getFileSystemManager();

function hashFile(path: string): Promise<string> {
  return new Promise((resolve, reject) => {
    fs.readFile({
      filePath: path,
      success: (res) => resolve(sha256(res.data as ArrayBuffer)),
      fail: reject,
    });
  });
}

const hash = await hashFile(file.path);
const { exists, reportId } = await api.precheck({ hash, size: file.size });
if (exists) return reportId; // 秒传：直接拿到已有的报告
```

后端回答有三种：已经有了而且解析完成，直接用；已经有了但上次解析失败，问用户要不要重新解析；没有，正常上传。

有一点要注意：`readFile` 是把整个文件读进内存。几十兆的文件在老机型上会卡一下，所以哈希计算也要排进队列，一次只算一个，并且在界面上给出「正在检查文件」的状态。

## 并发队列

小程序对同时进行的上传数量有限制，而且用户多半在用移动网络。五个文件同时传，每个都慢，还容易集体超时。

写一个很小的队列，限制同时跑的任务数：

```ts
async function runQueue<T>(tasks: (() => Promise<T>)[], limit = 2) {
  const results: T[] = [];
  let next = 0;

  async function worker() {
    while (next < tasks.length) {
      const i = next++;
      results[i] = await tasks[i]();
    }
  }

  await Promise.all(Array.from({ length: limit }, worker));
  return results;
}
```

并发数我设的是 2。一个失败不影响其他的，失败的任务在列表里单独显示重试按钮。

## 超时按文件大小算

固定超时在这里不合适：设短了大文件必然失败，设长了小文件出问题要等很久才报错。

按体积算一个超时：给一个保底时间，再按每兆多少秒往上加，封顶几分钟。这样 500KB 的照片十几秒没传完就判失败，40MB 的 PDF 可以慢慢传。

## 一条进度，两个阶段

文件传完只是开始，后端还要做识别和结构化，这一步往往比上传还久。如果进度条只反映上传，用户看到的是「100% 了怎么还不好」。

我把两段合成一条：上传占 30%，解析占 70%。

- 上传阶段用 `uploadTask.onProgressUpdate` 的真实进度，映射到 0 到 30
- 解析阶段轮询后端的任务状态，后端有阶段信息就按阶段推进，没有就按经验时长匀速走到 95 停住，等真正完成再跳到 100

匀速走那一段本质上是估计，所以一定要在 95 停住，不能自己走到 100。进度条可以慢，但不能在没完成的时候说完成了。

## 离开页面也要能看到

用户传完不会盯着看，会切去别的页面。进度状态放在全局，页面底部挂一个悬浮的小胶囊，显示「2 份报告解析中 64%」，点一下回到列表。解析完成时胶囊变成完成状态，停几秒后消失。

## 失败要告诉用户下一步

解析失败的原因很多：照片太糊、不是体检报告、文件损坏。后端除了返回失败，还会返回建议的下一步动作，比如重新拍照、重新解析、联系客服。前端按这个字段显示对应的按钮，而不是只弹一句「解析失败」。
