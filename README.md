# Model Deck · 模型库

简体中文 · [English](README.en.md)

在 DeepSeek Harness Web 中接入自定义 API，或用已有订阅登录。两种方式可以单独使用。

| 你想做什么 | 在哪里操作 |
| --- | --- |
| 添加 OpenAI 兼容接口或本机模型 | **设置 → 模型库** |
| 登录订阅账号、选择要显示的模型、查看额度 | **左侧边栏 → 订阅** |

## 安装

在 DSH Web 插件管理器中添加[发布包](https://github.com/3shisan3/dsh-plugin-model-deck/releases)、仓库地址或本地目录。支持 `>=0.2.3-alpha.4 <0.4.0`，请保留版本检查。安装后刷新页面；宿主代码有变更时，重启 `dsh web`。

- 已安装 `dsh-plugin-subscriptions`？请先停用它，再重载 Model Deck。插件已内置订阅功能。
- 用 `link:` 链接源码目录？请先在该目录执行 `npm install --omit=dev` 安装 `undici`。仓库已包含预构建的 [client.js](client.js)。

## 接入自定义 API

在 **设置 → 模型库** 点击「添加服务商」，选择[预设](catalog.js)或「自定义兼容服务」。填写基础地址、密钥和模型 ID，保存后在主对话中选择模型。

| 服务 | 基础地址 | 模型 ID 示例 |
| --- | --- | --- |
| DeepSeek | `https://api.deepseek.com/v1` | `deepseek-chat` |
| OpenRouter | `https://openrouter.ai/api/v1` | `openai/gpt-4o-mini` |
| Ollama | `http://127.0.0.1:11434/v1` | `qwen2.5:7b` |

接口须兼容 OpenAI Chat Completions，地址末尾不要加 `/chat/completions`。远程服务需要 HTTPS 和密钥；本机环回地址可用 HTTP，密钥可留空。

## 使用订阅账号

支持 Codex、Claude、Grok、GitHub Copilot 和 Google AI Ultra。

1. 打开侧栏「订阅」→「账号管理」，在服务商卡片上通过 OAuth 或设备码登录。Google AI Ultra 需要自备桌面 OAuth 客户端。
2. 打开「在模型选择器中显示」，回到主对话选择模型。
3. 在「用量看板」或输入框旁查看额度。点击右上角齿轮调整偏好。

## 安全与边界

- 仅在可信的单用户 DSH Host 上使用。自 `0.3.0` 起，插件不再调用或探测本机 Codex CLI。
- 对话向所选服务商发送上下文与工具描述，可能计费或耗额度；不含预置账号、密钥或权益。
- API 密钥保存后不再显示，修改基础地址时会清除。插件不向 Agent 提供写入工具，也不接管外部子 Agent。

## 细则与开发

<details>
<summary>常见问题与细则</summary>

- 冲突与兼容：启动查五家订阅路由，被占时不加载内置副本并提示停用 `dsh-plugin-subscriptions` 重载；`deck-codex` 仅旧会话隐藏别名直连 `codex`；不接管外部子 Agent（Codex App-server/OAR、Antigravity OAR、CodeBuddy ACP）。
- 自定义 API：流式、`reasoning`/`reasoning_content`、`tool_calls`；上限 100 服务商、每项 1–256 模型；上下文 `1024`–`100000000`（默认估 `131072`，注意 DSH `65536` 压缩预留）；环回指宿主机 `localhost`/`127.0.0.1`/`[::1]`。隐藏可在「已隐藏」恢复；删仅删本地记录，卸载不清凭据。
- 五家订阅：`codex`（OAuth、推理/`/fast`、5h/周额度、工具）；`claude`（Claude Code 导入或 OAuth、`5m`/`1h` 缓存、5h/周额度）；`grok`（OAuth、推理/上下文档、周额度、工具）；`copilot`（设备码、无额度）；`google-ai-ultra`（OAuth，须配桌面客户端，固定目录、无额度）。
- 显隐与 Codex 多空间：关「在模型选择器中显示」仅隐模型，不影响账号、额度与侧栏入口；胶囊异常自动降级。Codex 同邮箱多空间分存分组（短哈希仅区分，组织仅供参考）；「设为默认」调优先级，池内输出前遇限额/429 可换号（输出后/超长不换，独立入口不回退）；「添加另一个工作空间」经官方页自选，额度与诊断独立重试。

</details>

<details>
<summary>隐私、鉴权与存储</summary>

- `/api/model-deck/manage` 仅挂宿主 `connection`（会话认证 + 同源），须 `POST` + `application/json` + `x-model-deck: 1`，拒 `cross-site`，≤ `131072`B。
- API 与显隐存 DSH `credentials`（`model-deck/*`），勿将密钥入 URL/模型名。
- 订阅凭据与用量存 `~/.dsh/plugins/subscriptions/`（`0600`），不回传明文；用量仅汇总计数与周期，无提示词或请求日志，清历史不影响账号与额度。

</details>

<details>
<summary>开发与测试（Node 24）</summary>

```bash
npm install --legacy-peer-deps && npm run build && npm test && npm pack --ignore-scripts
export DSH_ROOT=/path/to/dsh  # 离线集成（内存凭据 + mock，无真实网络）
npm run integration && node scripts/check-compaction.mjs && node scripts/check-subscription.mjs
```

源码：[catalog.js](catalog.js)、[ui](ui)、[host](host)、[subscriptions](vendor/subscriptions)。

</details>

## 许可证与出处

MIT（[LICENSE](LICENSE)，`Copyright (c) 2026 Model Deck contributors`）。内置订阅源自 [V1ki/dsh-plugin-subscriptions v0.10.0](https://github.com/V1ki/dsh-plugin-subscriptions)（`Copyright (c) 2026 V1ki`，[上游 LICENSE](vendor/subscriptions/LICENSE)），已最小补丁并移除内置 Google OAuth 凭据，详见 [UPSTREAM.md](vendor/subscriptions/UPSTREAM.md)。独立社区插件，无上游或厂商背书。
