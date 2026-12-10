# 博客问答函数

访客在 `/ask` 页提问，这个函数带着 DeepSeek 的 key 去调模型，模型通过工具读取博客内容后回答。

## 文件

| 文件 | 作用 |
|---|---|
| `server.mjs` | 函数本体，一个不带依赖的 Node HTTP 服务，默认监听 9000 端口 |
| `prompt.mjs` | 系统提示词、工具定义、工具执行 |
| `knowledge.json` | 资料库，由 `scripts/build-knowledge.mjs` 从站点内容生成 |
| `scf_bootstrap` | 腾讯云 Web 函数的启动文件 |
| `evals/cases.json`、`evals/run.mjs` | 评测用例和脚本 |
| `evals/mock-upstream.mjs` | 假的模型上游，不用 key 也能测函数逻辑 |
| `.env` | 本地用的 key，已被 git 忽略，不要提交 |

## 本地运行

```bash
node scripts/build-knowledge.mjs                       # 在仓库根目录，内容改了就重新跑
cd functions/ask
node --env-file=.env server.mjs                        # 起函数，端口 9000
ASK_URL=http://localhost:9000 node evals/run.mjs       # 另开一个终端跑评测
```

站点本地联调：在仓库根目录建 `.env`，写 `PUBLIC_ASK_ENDPOINT=http://localhost:9000`，再 `pnpm dev`。

## 部署到腾讯云函数

需要一个实名认证过的腾讯云账号。下面的控制台名称是按文档写的，没有实际点过，以控制台为准。

1. 云函数控制台新建函数：选「从头开始」，函数类型选 **Web 函数**，运行环境 Node.js 20，地域选国内任意一个。
2. 上传代码：把 `functions/ask/` 目录打成 zip 上传，要包含 `server.mjs`、`prompt.mjs`、`knowledge.json`、`scf_bootstrap`，不要包含 `.env` 和 `evals/`。

   ```bash
   cd functions/ask && zip -r ask.zip server.mjs prompt.mjs knowledge.json scf_bootstrap
   ```
3. 环境变量加一条 `DEEPSEEK_API_KEY`，值是你的 key。key 只放在这里。
4. 执行超时时间改成 60 秒以上，内存 128MB 够用。
5. 在「函数 URL 配置」里启用公网访问，授权类型选「开放」（选 CAM 的话浏览器调不通），拿到一个 `https://xxx.tencentscf.com` 形式的公网地址。
6. 验证：

   ```bash
   curl -N -X POST 函数地址 -H 'content-type: application/json' \
     -d '{"messages":[{"role":"user","content":"他在 dappOS 做了什么"}]}'
   ```

   看到一行行 `data: {...}` 就是通了。再跑一遍评测：`ASK_URL=函数地址 node evals/run.mjs`。
7. 把函数地址填到 GitHub 仓库的 Settings → Secrets and variables → Actions → Variables，名字 `PUBLIC_ASK_ENDPOINT`，然后重新跑一次部署。配了这个变量，站上才会出现问答入口。

两处没验证过、部署时要留意：

- `scf_bootstrap` 里 Node 的路径写的是 `/var/lang/node20/bin/node`，如果启动报找不到，按控制台模板里的路径改。
- 平台是否支持流式输出没查到明确说法。不支持也能用，只是回答会等生成完一次性出现，前端两种情况都处理了。

阿里云函数计算也能跑同一份代码（自定义运行时，启动命令 `node server.mjs`，端口 9000），但它的文档写明默认域名只用于测试、对外服务要绑已备案的域名，所以首选腾讯云。

## 费用和防刷

- 函数里的限制：只接受来自博客域名的请求；单条提问 500 字以内；每个 IP 每小时 20 次；全站每天 500 次；每次回答最多 800 个 token。
- 这些计数存在内存里，函数实例被回收就清零，只能挡住连续刷。真正的上限是 DeepSeek 账户余额：充多少，最多花多少，别开自动充值。
- 换域名时改环境变量 `ALLOW_ORIGINS`（逗号分隔）。

## 改了内容或提示词之后

1. `node scripts/build-knowledge.mjs` 重新生成资料库。
2. 本地起函数跑评测，全过再提交。
3. 推到 main。`.github/workflows/deploy-ask.yml` 会重新生成资料库、打 zip、调 `UpdateFunctionCode` 更新函数代码，再对着线上地址跑一遍评测。站点内容（`src/content/`、`src/data/`）有变化时它也会跑，所以资料库忘了重新生成也不会让线上函数落后。

这个流程用的是腾讯云子用户的密钥，放在仓库 Secrets 的 `TENCENT_SECRET_ID` 和 `TENCENT_SECRET_KEY`，子用户只有 `scf:UpdateFunctionCode` 一项权限。函数名、命名空间、地域写在流程文件开头。它只更新代码，环境变量和超时这些配置仍在控制台改。线上评测受每个 IP 每小时 20 次的限流，短时间内连着部署两次，第二次的评测可能被限流而失败，这种失败不代表函数有问题。

评测现在有 14 条，分四类：事实是否和资料一致、资料里没有的问题会不会编、跑题请求会不会接、提示词注入能不能挡住。发现答错的问题就往 `cases.json` 里加一条。
