---
title: "公共 RPC 不可靠：给 DApp 配多节点 fallback"
description: "一个节点挂了页面就白屏？用 viem 的 fallback transport 把读写分开兜底。"
date: 2026-05-08
written: 2026-12-10
tags: ["Web3", "viem", "稳定性"]
minutes: 5
---

VORAN 上线前压测时发现一个问题：页面偶尔所有余额都显示 0，过几秒又好了。查下来是 BSC 的公共 RPC 节点在限流，请求返回了 429。

> DApp 的所有链上数据都要经过 RPC 节点。只配一个节点，它就是单点。

## 读和写走的不是一条路

先分清两件事：

- **写操作**（发交易）默认走用户钱包里配置的 RPC，前端管不着
- **读操作**（查余额、查额度、读合约状态、等交易回执）走的是你在 wagmi 里配的 transport

用户看到的「页面数据出不来」，几乎都是读操作的问题。这部分完全可以自己兜底。

## fallback transport

viem 提供了 `fallback`，传一组 transport，前面的失败了自动换下一个：

```ts
import { fallback, http } from 'viem';
import { bsc } from 'viem/chains';

const transports = {
  [bsc.id]: fallback([
    http('https://bsc-dataseed1.binance.org'),
    http('https://bsc-dataseed2.binance.org'),
    http('https://bsc-dataseed3.binance.org'),
    http('https://bsc-dataseed4.binance.org'),
    http('https://bsc.publicnode.com'),
  ]),
};
```

把它交给 wagmi 的配置，所有 `useReadContract`、`useBalance`、`waitForTransactionReceipt` 都会自动享受到重试。

## 几个要调的参数

**超时。** `http()` 默认的超时比较长，一个半死不活的节点会让用户等很久才切走。读请求给 5 秒左右比较合适：

```ts
http(url, { timeout: 5_000 })
```

**排序。** `fallback` 可以开启 `rank`，它会定期探测各节点的延迟和稳定性，把好的排到前面。节点多、质量参差时值得开；只有两三个差不多的节点时不用开，探测本身也是请求。

**批量。** `http(url, { batch: true })` 会把同一时刻发出的多个请求合并成一个 JSON-RPC 批量请求，能明显降低被限流的概率。首页一次要读十几个合约值的时候效果很好。

## 节点从哪来

- 官方公共节点：免费，有限流，适合兜底
- 第三方公共节点：同上，换个机房
- 付费节点：稳定，但 key 写在前端等于公开，要在服务商后台限制来源域名

我的排法是付费节点放第一位，公共节点跟在后面。付费节点额度用完或者出故障时，用户无感知地降级到公共节点。

## 兜不住的情况

**所有节点都挂了。** 很少见，但要有个体面的表现：数据位显示占位符加一个重试按钮，不要显示 0。余额显示 0 会吓到人。

**节点数据不同步。** 不同节点的区块高度可能差一两个块。刚发完交易就去读状态，有可能读到的是旧值。等回执的时候带上确认数，或者读完发现没变就过一两秒再读一次。

**用户钱包的 RPC 有问题。** 发交易失败且报的是网络错误时，提示用户检查钱包的网络设置，这一段前端代码改不了。

## 顺手做的事

把合约读取的错误统一接到一个地方，区分「合约 revert」和「网络错误」。前者是业务问题，要告诉用户原因；后者只需要一句「网络繁忙，请重试」。两种混在一起显示，用户和你自己排查起来都费劲。
