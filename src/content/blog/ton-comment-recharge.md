---
title: "TON 链上充值：用一条 comment 认出是谁付的钱"
description: "Telegram Mini App 里做链上充值，没有合约也能把转账和用户对上号。"
date: 2024-09-27
written: 2026-12-10
tags: ["Web3", "TON", "Telegram"]
minutes: 6
---

做短剧 Mini App 的充值时，需求很简单：用户用 TON 付款，到账后给账号加余额。难点只有一个：后端在链上看到一笔转账，怎么知道是哪个用户付的？

## 为什么不能靠付款地址

EVM 上常见的做法是让用户先绑定钱包地址，后端按地址认人。在 Telegram 里这条路不好走：

- 用户可能今天用 Tonkeeper，明天换 Telegram 自带的钱包，地址不一样
- 很多人是从交易所直接提币过来的，付款地址是交易所的热钱包
- 为了一次充值先走一遍「绑定钱包」，转化率会掉一截

所以要把用户标识放进这笔转账本身。

## comment 是什么

TON 的转账消息可以带一段消息体。约定俗成的格式是：前 32 位写 0，后面跟一段 UTF-8 文本，钱包会把它显示成「备注」。这就是 comment。

后端收款地址是固定的一个，每个充值订单生成一个唯一的 comment。链上扫到转入交易后读出 comment，就能对上订单。

## 前端怎么发

用 TON Connect 发交易，把 comment 编码成 payload：

```ts
import { beginCell } from '@ton/core';

const body = beginCell()
  .storeUint(0, 32)            // 0 表示这是一条文本备注
  .storeStringTail(commentId)  // 订单的唯一标识
  .endCell();

await tonConnectUI.sendTransaction({
  validUntil: Math.floor(Date.now() / 1000) + 300,
  messages: [
    {
      address: receiveAddress,
      amount: toNano(amount).toString(),
      payload: body.toBoc().toString('base64'),
    },
  ],
});
```

三个细节：

- `amount` 的单位是 nanoTON，1 TON 等于 10 的 9 次方 nanoTON，传字符串
- `validUntil` 是这笔交易请求的有效期，给 5 分钟足够，过期后钱包会拒绝签名
- `storeStringTail` 会在文本超长时自动拆到后续的 cell 里，不用自己处理长度

## 发出去之后

`sendTransaction` 成功返回，只代表钱包签了名并广播了，不代表到账。TON 上一笔转账从广播到被后端扫到，通常要几秒到十几秒。

页面上的做法是：发送成功后进入「确认中」状态，拿订单号轮询后端，后端确认到账再显示成功。不要自己在前端查链来判断到账，那样要处理的边界情况太多，而且余额终究是后端说了算。

用户在钱包里点了取消，`sendTransaction` 会抛错，要单独接住，回到可以重新发起的状态，不要弹一个吓人的报错。

## 几个坑

**comment 要够随机。** 它是明文上链的，任何人都看得到。如果用递增的订单号，别人可以猜到下一个，转一笔极小的金额去「抢」订单。用足够长的随机串，并且后端要同时校验金额。

**金额要精确匹配，或者只认大于等于。** 有的钱包会让用户改金额。后端规则要想清楚：少付了怎么办，多付了怎么办。

**交易所提币不带 comment。** 部分交易所提币时可以填 memo，部分不行。这类用户走不了这条路，充值页要写清楚「请使用钱包直接支付」。

**Mini App 里跳钱包会离开页面。** 回来时页面可能被重新加载。订单号要存在本地，回来后继续轮询，不能只放在内存里。
