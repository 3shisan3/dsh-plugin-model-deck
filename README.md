# Model Deck · 订阅与账号调度

简体中文 · [English](README.en.md)

在 DeepSeek Harness Web 中接入自定义 API、订阅账号或本机 Antigravity CLI。三种方式可独立使用。

| 你想做什么 | 在哪里操作 |
| --- | --- |
| 查看用量与额度 | **左侧边栏 → 订阅 → 用量看板**（默认页） |
| 登录订阅账号、选择显示模型与偏好 | **左侧边栏 → 订阅 → 账号管理** |
| 添加 OpenAI 兼容接口或本机模型 | **左侧边栏 → 订阅 → 账号管理**（底部折叠的「自定义 API」） |
| 锁定本会话账号或开关本机 Codex 原生续聊（只读） | **主聊天当前模型菜单 → 底部「本会话来源」** |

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
3. 在「用量看板」或输入框旁查看额度；点击右上角齿轮调整偏好。

## 0.5.5 · 本机 Antigravity CLI（`deck-agy`）

主聊天按纯文字对话处理简短消息，遇到工具请求会停止并提示，不会自动批准。刷新不完整时，界面会标记可能过期的数据；确认退出或切换账号后，旧账号的额度不再显示。

**查看额度**：在「订阅 → 账号管理」找到 Antigravity CLI，查看各模型组的剩余额度和重置时间。账号管理中的服务商按单列排列，拖动手柄可调整顺序，顺序保存在当前浏览器。点击 Antigravity 账号行可收起或展开额度详情。CLI 未提供的值显示为未知。

1. 启动 DSH 前，先在宿主机登录 `agy`。这个独立通道使用本机 CLI 的默认登录账号，不走订阅账号池，也不是 Google AI Ultra 通道。
2. 在「账号管理 → Antigravity CLI」卡片右上角点「管理」，在弹窗中搜索并选择要显示的模型。主聊天中每个模型只列一次，选定后可在推理强度菜单中选择该模型支持的档位。查看状态时复用已有发现结果；更换 CLI 或登录账号后，手动刷新以重新发现模型。
3. 使用同一 DSH 会话和模型继续对话。要重新开始，先停止当前请求，再重置该会话与模型的绑定。重置不等于删除 CLI 或服务商保存的历史。

**发送前请确认**：模型出现在列表中，不代表账号已付费或实际可用。CLI 可能将输入发送至外部服务，消耗额度或产生费用。仅发送获准外发的内容，不保证节省 token 或费用。只处理主聊天直接输入的纯文本，不导入旧对话，不调用 DSH 工具。CLI 的计划模式不是只读沙箱，仍可能调用自带工具。

## 0.4.4 变更与旧版迁移

- **本会话来源迁入主聊天模型菜单（0.4.4）**：账号锁定与「本机 Codex 原生续聊（只读）」开关不再位于订阅页，统一收拢至主聊天当前模型菜单底部的「本会话来源」；主聊天输入区下方状态条改为只读提示，不再可点击跳转订阅页。
- **订阅页与路由简化（0.4.4）**：订阅页仅保留**用量看板**与**账号管理**（含底部折叠「自定义 API」、登录、额度与偏好），移除会话账号、原生开关与管理服务商筛选等调度 UI。工作区/任务级账号指定已不再生效，0.4.4 仅支持按会话锁定；旧规则数据即使存在也不会覆盖「账号池自动」。
- **0.4.2 / 0.4.0 迁移**：「自定义 API」折叠在「账号管理」底部，「设置」不再保留额外入口；不再提供独立原生聊天页，原生模式直接沿用主聊天框。

## 本会话来源与原生续聊

在主聊天点击当前模型菜单，底部会按需显示「**本会话来源**」行（当前模型存在可用账号池、当前模型为 Codex 或 `deck-agy`，或本会话已有锁定/原生设置时显示）。点进去可为当前会话选择执行来源：

- **账号池自动**（默认）：仅按账号池的额度与会话粘性自动调度，不锁定具体账号，也不合并订阅。两个及以上池内账号才有切换余地，不代表一定可立即接单。旧版遗留的工作区/任务规则不会覆盖此项。仅使用获授权且服务商允许的账号。
- **指定池内单个账号**：选择当前模型对应服务商池中支持该模型的一个具体账号，仅锁定当前会话。锁定仅适用于订阅对话模型，不约束图片等独立工具或本机 Codex 原生续聊。锁定账号不可用或不再支持当前模型时不会静默借用其他账号，请改选账号或切回「账号池自动」。
- **本机 Codex 原生续聊（只读）**：仅在当前模型为 Codex 时可选（旧别名 `deck-codex` 不会接管）。

以上选择**每会话独立**，切换来源不会改变当前模型，其他服务商与其他会话不受影响。额度和恢复时间以服务商返回为准，缺失不代表为零；缓存占比按已上报的缓存读取量与输入量计算，不是费用折扣或剩余额度。

### 本机 Codex 原生续聊（只读）

实验功能，使用已登录本机的 Codex CLI 默认账号与持久线程，**只读、不走账号池**，仅发送本轮用户直接输入的纯文本，不导入 DSH 旧聊天，不支持 DSH 工具或定时任务，关闭期间的对话也不会回填，由 Codex 自行管理线程上下文与压缩。设计动机是尝试减少每轮由 DSH 重复打包上下文，但**未实测，不保证实际节省 token**。

当前要求 **Windows x64**、官方 npm 版 Codex CLI `0.179.0`、已登录本机的 CLI 账号，以及已就绪的 `elevated` 只读 Windows 原生沙箱（`sandbox=elevated` 是沙箱服务模式，不是为命令授予管理员权限）；条件不满足时不会降级为无沙箱运行。线程 ID 按 DSH 会话保存并恢复，关闭不删除绑定，再次开启继续该线程。切换来源前请先停止未完成请求；两种模式都可能占用额度或产生费用，原生请求及工具结果可能发送至 Codex 服务。

### 主聊天状态条与统一内存回执

主聊天输入区下方的状态条现为**只读提示**（不再可点击跳转订阅页），按需显示原生运行/成功/失败/取消/待接管/DSH 回退状态、本会话固定账号（含失效提示），或关闭原生后的上轮原生回执；需要更改请在模型菜单 →「本会话来源」中操作。原生与普通 DSH 调用共写会话级统一内存回执（仅记录类型、provider、model、状态、时间与简短错误码/原因，不存提示词，重启即清空）。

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
- 会话账号锁定规则与累计计数存于该目录下的 `model-deck-routing.json`（旧版遗留的工作区/任务规则不再生效，也不会覆盖账号池自动），不保存提示词。原生线程绑定单独存于宿主凭据服务；主聊天状态条使用的统一内存回执仅驻留宿主内存（不存提示词，重启清空）；Codex 自身会按本机设置保留原生会话。

</details>

<details>
<summary>开发与测试（Node 24）</summary>

```bash
npm install --legacy-peer-deps && npm run build && npm pack --ignore-scripts
export DSH_ROOT=/path/to/dsh  # 离线测试（内存凭据 + mock，无真实网络）
npm test && npm run integration && node scripts/check-compaction.mjs && node scripts/check-subscription.mjs
```

源码：[catalog.js](catalog.js)、[ui](ui)、[host](host)、[subscriptions](vendor/subscriptions)。

</details>

## 许可证与出处

从 0.4.0 起，新增原创代码采用自定义 **MIT-NC**（仅限非商业使用，非 OSI 开源许可）。先前 MIT 版本与第三方组件的既有授权不变（[LICENSE](LICENSE)，`Copyright (c) 2026 Model Deck contributors`）。内置订阅源自 [V1ki/dsh-plugin-subscriptions v0.10.0](https://github.com/V1ki/dsh-plugin-subscriptions)（`Copyright (c) 2026 V1ki`，[上游 LICENSE](vendor/subscriptions/LICENSE)），已作本地修改并移除内置 Google OAuth 凭据，详见 [UPSTREAM.md](vendor/subscriptions/UPSTREAM.md)。独立社区插件，无上游或厂商背书。
