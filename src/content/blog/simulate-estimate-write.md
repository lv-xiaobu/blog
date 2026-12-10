---
title: "合约调用三步走：先模拟，再估 gas，最后才让钱包弹窗"
description: "把 simulateContract、estimateGas 和 writeContract 封成一个函数，让用户少付几次失败交易的 gas。"
date: 2025-09-08
written: 2026-12-10
tags: ["Web3", "wagmi", "viem"]
minutes: 5
---

DApp 里最伤用户的事，是交易上链之后才失败：gas 花了，事没办成，钱包里只留一句 `execution reverted`。

在 WorldBank、SAAS 盲盒和后来的 VORAN 里，我把合约写操作统一封成了一个函数，名字就叫它做的三件事：`simulateEstimateAndWrite`。

## 第一步：模拟

`simulateContract` 在节点上用当前状态把这笔交易跑一遍，不上链、不花钱。余额不够、额度没授权、活动没开始、今日已售完，这些情况合约会 revert，在这一步就能拿到原因。

```ts
try {
  await simulateContract(config, { address, abi, functionName, args, account });
} catch (e) {
  throw new Error(extractRevertReason(e));
}
```

关键在 `extractRevertReason`。viem 抛出来的错误是一层套一层的，直接 `e.message` 给用户看是一大段英文加调用参数。要顺着错误链找到 `ContractFunctionRevertedError`，取它的 `reason`：

```ts
const reverted = err.walk?.(
  (cause) => cause?.name === 'ContractFunctionRevertedError',
);
if (reverted?.reason) return reverted.reason;
return err.shortMessage ?? String(e);
```

拿到 reason 后再映射成多语言文案，用户看到的就是「今日额度已用完」，而且此时钱包还没弹窗。

## 第二步：估 gas，留余量

模拟通过后估算 gas，在估算值上加 20%：

```ts
const gas = await estimateGas(config, {
  to: address,
  data: encodeFunctionData({ abi, functionName, args }),
  account,
});
const gasWithBuffer = (gas * 120n) / 100n;
```

加余量是因为估算和真正执行之间链上状态会变。质押池里多了一个人、价格动了一下，实际消耗就可能超过估算值，交易会因为 gas 不够而失败。多给的部分用不完会退回，不是白花的。

## 第三步：估算失败也要能发

有些钱包的内置浏览器、有些 RPC 节点，`estimateGas` 会莫名其妙失败，但交易本身没问题。所以估算失败时不拦用户，用调用方传进来的 `gasFallback` 发出去：

```ts
try {
  // 估算 + 缓冲
  writeContract({ address, abi, functionName, args, gas: gasWithBuffer });
} catch {
  writeContract({ address, abi, functionName, args, gas: gasFallback });
}
```

每个业务动作的默认 gas 不一样，授权和质押差好几倍，所以这个值由各个 hook 自己给。

## 用起来

业务 hook 里只剩一行调用，授权、质押、兑换、提现都走同一个入口，错误提示和 gas 策略也就统一了。

## 两点提醒

- 模拟通过不代表上链一定成功，两者之间状态还会变，交易回执的失败状态仍然要处理。
- 模拟要带上真实的 `account`。不带的话，和余额、授权有关的检查会用零地址去跑，结果没有意义。
