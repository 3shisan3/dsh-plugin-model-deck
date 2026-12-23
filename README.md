# Model Deck · 订阅与账号调度

简体中文 · [English](README.en.md)

在 DeepSeek Harness Web 中接入自定义 API，或用已有订阅登录。两种方式可以单独使用。

| 你想做什么 | 在哪里操作 |
| --- | --- |
| 查看额度、调度账号或开关本机 Codex 续聊（只读） | **左侧边栏 → 订阅 → 用量看板**（默认页） |
| 登录订阅账号、选择要显示的模型 | **左侧边栏 → 订阅 → 账号管理** |
| 添加 OpenAI 兼容接口或本机模型 | **左侧边栏 → 订阅 → 账号管理**（底部折叠的「自定义 API」） |

## 安装

在 DSH Web 插件管理器中添加[发布包](https://github.com/3shisan3/dsh-plugin-model-deck/releases)、仓库地址或本地目录。支持 `>=0.2.3-alpha.4 <0.4.0`，请保留版本检查。安装后刷新页面；宿主代码有变更时，重启 `dsh web`。

- 已安装 `dsh-plugin-subscriptions`？请先停用它，再重载 Model Deck。插件已内置订阅功能。
- 用 `link:` 链接源码目录？请先在该目录执行 `npm install --omit=dev` 安装 `undici`。仓库已包含预构建的 [client.js](client.js)。

## 接入自定义 API

在 **侧栏 → 订阅 → 账号管理** 底部展开「自定义 API」（「设置」不再保留额外入口），点击「添加服务商」，选择[预设](catalog.js)或「自定义兼容服务」。填写基础地址、密钥和模型 ID，保存后在主对话中选择模型。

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

## 0.4.3 / 0.4.2 变更与 0.4.0 迁移

- **主聊天来源状态条与文案澄清（0.4.3）**：保留「本机 Codex 续聊（只读）」开关在 **订阅 → 用量看板 → Codex** 行；主聊天输入区新增紧凑可点击的来源状态条（点击返回订阅页），并以会话级内存回执区分原生与普通 DSH 来源；看板顶部「管理服务商」明确仅筛选账号与开关、不切换主聊天模型。
- **入口收拢（0.4.2）**：侧栏「订阅」仅保留**用量看板**（默认）与**账号管理**两项；「自定义 API」折叠在「账号管理」底部，「设置」不再保留额外入口。
- **原生模式整合（0.4.2）**：不再提供独立原生聊天页；仅在看板选定 **Codex** 时显示开关，开启后直接沿用主聊天框。

## 账号调度与原生会话

打开 **侧栏 → 订阅**，默认进入「用量看板」。看板顶部选择**管理服务商**（仅筛选账号与开关，不会切换主聊天模型）和**本会话账号**；点击**更多**展开工作区/任务规则、任务分类、模型池、上次订阅成功及原生线程状态。默认的**模型模式**由 DSH 管理主对话、工具和定时任务；常规模型请用官方「模型」配置，仅额外兼容接口需要「自定义 API」。

- **账号调度**按服务商和模型列出可参与的账号。两个及以上才有切换余地，不代表一定能立即接单。自动模式考虑额度和会话粘性，不逐条轮换，也不合并订阅。仅使用获授权且服务商允许的账号。
- **指定账号**仅适用于订阅对话模型，不约束图片等独立工具或本机 Codex 续聊（只读）。按会话、工作区、任务的顺序匹配。具名子任务可按名称分配，普通会话可设置任务分类。指定不可用时请更改或解除规则，不会静默借用其他账号。清除某一级规则后，较低优先级规则仍可能生效。
- **上次订阅成功**只指当前会话最近一次订阅请求的成功记录，不是下次请求的承诺，也不代表原生续聊来源。重启后须等新的回执。额度和恢复时间以服务商返回为准，缺失不代表为零。缓存占比按已上报的缓存读取量与输入量计算，不是费用折扣或订阅剩余额度。
- **本机 Codex 续聊（只读）**：开关保留在 **订阅 → 用量看板 → Codex** 行，用于借本机 Codex 持久线程减少每轮由 DSH 重复打包上下文（实际消耗视会话与服务商计费而定，不承诺必然节省 token）。先选定一个 DSH 会话，在看板选中 **Codex** 并开启「本机 Codex 续聊（只读）」，再回主聊天选择 Codex 模型发送消息。关闭后恢复原订阅路由与已保存的指定账号规则；其他服务商不受影响。
- **主聊天来源状态条与内存回执**：仅当本会话已开启「本机 Codex 续聊（只读）」或上轮确由本机 Codex 处理时，主聊天输入区才显示紧凑可点击的来源状态条，点击直接回到「订阅」页。状态区分：待接管、上轮由本机回答、当前模型不会接管（含未选模型或 `deck-codex` 旧别名）、运行中、失败、取消、已关闭，以及重启后来源未知。原生调用与普通 DSH 调用共用会话级内存「最近回执」，仅记录类型、provider、model、状态、时间与简短错误码/原因，不存提示词；重启后回执清空，不会把旧的订阅池账号误当成本轮来源。

本机续聊为实验功能，当前要求 **Windows x64**、官方 npm 版 Codex CLI `0.179.0`、已登录本机的 CLI 账号，以及已就绪的 `elevated` 只读 Windows 原生沙箱（`sandbox=elevated` 是沙箱服务模式，不是为命令授予管理员权限）。条件不满足时不会降级为无沙箱运行。线程 ID 按 DSH 会话保存并恢复，关闭开关不删除绑定，再次开启继续该线程；工作目录变化请先在「更多」中解绑（解绑不删 Codex 本地记录）。主聊天仍须有可选的 Codex 订阅模型；该模式仅处理当前会话中用户直接提交的纯文本，不处理 DSH 工具、定时任务或其他服务商请求。

两种模式共用主聊天框。本机 Codex 续聊（只读）使用登录本机的 Codex CLI，仅传本轮纯文本续接，不支持 DSH 工具，只读，不走账号池，不会导入旧聊天，关闭期间的对话也不会回填，由 Codex 自行管理线程上下文与压缩。切换模式前请先停止未完成请求。两种模式都可能占用额度或产生费用，原生请求及工具结果可能发送至 Codex 服务。

## 安全与边界

- 仅在可信的单用户 DSH Host 上使用。模型模式不需要本机 Codex CLI。
- 对话向所选服务商发送上下文与工具描述，可能计费或耗额度；不含预置账号、密钥或权益。
- API 密钥保存后不再显示，修改基础地址时会清除。插件不向 Agent 提供写入工具，也不接管外部子 Agent。

## 细则与开发

<details>
<summary>常见问题与细则</summary>

- 冲突与兼容：启动查五家订阅路由，被占时不重复挂载，也不会删除已有接口配置。要恢复内置管理页，请停用 `dsh-plugin-subscriptions` 重载；`deck-codex` 仅旧会话隐藏别名直连 `codex`；不接管外部子 Agent（Codex App-server/OAR、Antigravity OAR、CodeBuddy ACP）。
- 自定义 API：流式、`reasoning`/`reasoning_content`、`tool_calls`；上限 100 服务商、每项 1–256 模型；上下文 `1024`–`100000000`（默认估 `131072`，注意 DSH `65536` 压缩预留）；环回指宿主机 `localhost`/`127.0.0.1`/`[::1]`。隐藏可在「已隐藏」恢复；删仅删本地记录，卸载不清凭据。
- 五家订阅：`codex`（OAuth、推理/`/fast`、5h/周额度、工具）；`claude`（Claude Code 导入或 OAuth、`5m`/`1h` 缓存、5h/周额度）；`grok`（OAuth、推理/上下文档、周额度、工具）；`copilot`（设备码、无额度）；`google-ai-ultra`（OAuth，须配桌面客户端，固定目录、无额度）。
- 显隐与 Codex 多空间：关「在模型选择器中显示」仅隐模型，不影响账号、额度与侧栏入口；胶囊异常自动降级。Codex 同邮箱多空间分存分组（短哈希仅区分，组织仅供参考）；「设为默认」调优先级，池内输出前遇限额/429 可换号（输出后/超长不换，独立入口不回退）；「添加另一个工作空间」经官方页自选，额度与诊断独立重试。

</details>

<details>
<summary>隐私、鉴权与存储</summary>

- `/api/model-deck/manage` 仅挂宿主 `connection`（会话认证 + 同源），须 `POST` + `application/json` + `x-model-deck: 1`，拒 `cross-site`，≤ `131072`B。
- API 与显隐存 DSH `credentials`（`model-deck/*`），勿将密钥入 URL/模型名。
- 订阅凭据与用量存 `~/.dsh/plugins/subscriptions/`（`0600`），不回传明文；用量仅汇总计数与周期，无提示词或请求日志，清历史不影响账号与额度。
- 调度规则、任务分类、工作区路径和累计计数存于该目录下的 `model-deck-routing.json`，不保存提示词。原生线程绑定单独存于宿主凭据服务；主聊天状态条使用的会话级「最近回执」仅驻留宿主内存（只含类型、provider、model、状态、时间与简短错误码/原因，不存提示词），重启后清空；Codex 自身会按本机设置保留原生会话。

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

从 0.4.0 起，新增原创代码采用自定义 **MIT-NC**（仅限非商业使用，非 OSI 开源许可）。先前 MIT 版本与第三方组件的既有授权不变（[LICENSE](LICENSE)，`Copyright (c) 2026 Model Deck contributors`）。内置订阅源自 [V1ki/dsh-plugin-subscriptions v0.10.0](https://github.com/V1ki/dsh-plugin-subscriptions)（`Copyright (c) 2026 V1ki`，[上游 LICENSE](vendor/subscriptions/LICENSE)），已作本地修改并移除内置 Google OAuth 凭据，详见 [UPSTREAM.md](vendor/subscriptions/UPSTREAM.md)。独立社区插件，无上游或厂商背书。
