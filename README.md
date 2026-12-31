# Model Deck · 订阅与账号调度

简体中文 · [English](README.en.md)

在 DeepSeek Harness Web 中接入自定义 API、订阅账号或本机 Antigravity CLI。稳定核心、可选适配器与实验能力分层，三种方式可独立使用。

| 你想做什么 | 在哪里操作 |
| --- | --- |
| 查看用量与额度 | **左侧边栏 → 订阅 → 用量看板**（默认页） |
| 登录订阅账号、选择显示模型与偏好 | **左侧边栏 → 订阅 → 账号管理** |
| 添加 OpenAI 兼容接口或本机模型 | **左侧边栏 → 订阅 → 账号管理**（底部折叠的「自定义 API」） |
| 锁定本会话账号或开关本机 Codex 原生续聊（只读） | **主聊天当前模型菜单 → 底部「本会话来源」** |

## 兼容性与验证边界

- **核心**：DSH Web 中的自定义 API、订阅账号池与用量看板，无需外部模型 CLI。
- **可选适配器**：本机 `agy` 按需启动，需独立安装并登录，不使用订阅池；未使用时无需启动 CLI。
- **实验性**：显式委派及 Codex 原生只读续聊；后者仅支持 Windows x64、官方 npm CLI `0.179.0` 和就绪的 elevated 沙箱，不能降级为无沙箱运行。

**冲突模式**：订阅路由被占用时跳过内置订阅运行时，不覆盖现有路由或删除 API 配置。停用冲突插件后重载。

源码目录运行 `npm run compatibility`，只查 PATH、平台和 `undici` 解析，不执行 CLI 或联网。JSON 中 `unavailable` 表示对应条件不满足，退出码仍为 0；`detected` 不证明登录、版本、沙箱或额度可用。当前未部署 CI 工作流。模拟测试不验证真实推理、浏览器交互或未实测的平台。

## 安装

在 DSH Web 插件管理器中优先安装[发布包](https://github.com/3shisan3/dsh-plugin-model-deck/releases/latest)。本仓库当前源码版本为 `0.9.0`；若发布包尚未包含该版本，请按下方源码目录方式加载。DSH 声明范围为 `>=0.2.3-alpha.4 <0.4.0`，请保留版本检查。安装后检查激活状态，仅在宿主要求时重启。

- 共存时在 `model-deck` 插件行设置 `config: { subscriptionsMode: external }`，由外部插件管理订阅。默认 `auto` 在路由空闲时加载内置订阅；`embedded` 也不抢占路由。手动接管时先停用外部插件，再切回 `auto` 或 `embedded` 并重载 Model Deck。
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

## 0.9.0 · Antigravity 子智能体（可选）

在 **订阅 → 账号管理 → Antigravity CLI** 卡片的「子智能体模型」行选择模型与强度后保存。仅宿主所有者可保存；保存通过 DSH 配置编辑服务改写当前 DSH 配置中该 Antigravity OAR 子智能体提供方的 `model`（写入所选精确模型 ID，并移除单独的 `effort` 项），影响之后新建的 OAR 子智能体任务，不改主会话。不会自动安装或启用 OAR；未配置时展开「OAR 不可用，如何启用？」，完成配置后重试。模型和强度支持以当前 agy 为准；更换可能影响额度与费用。

「管理」里勾选的模型会出现在子智能体下拉框；取消勾选不会改写已经保存的子智能体配置。主会话是否显示这些模型由 **Antigravity CLI 卡片本行的「主会话接入」独立开关** 控制，不是在「管理」窗口勾选；该开关只影响主会话，不影响子智能体。

## 0.8.0 · CodeBuddy 可选（Windows）

仅 Windows 显示在 **侧栏 → 订阅 → 账号管理**，不接入主会话。在用户主目录（OS 账户主目录，非 `USERPROFILE`）创建 `~/.model-deck/codebuddy.json`，两个地区均可省略：

```json
{
  "cn": { "file": "C:/tools/codebuddy/codebuddy.cmd", "sha256": "<64位十六进制>" },
  "intl": { "file": "C:/tools/codebuddy/codebuddy-intl.cmd", "sha256": "<64位十六进制>" }
}
```

- `file` 须为可信、无空格、无符号链接的绝对路径（用正斜杠），文件名对应 `cn` 的 `codebuddy.cmd` / `intl` 的 `codebuddy-intl.cmd`。`sha256` 用 PowerShell `Get-FileHash "<路径>" -Algorithm SHA256`（或 `certutil -hashfile "<路径>" SHA256`）计算；更新 CLI 后请复核脚本并更新哈希，缺失或不匹配按未配置处理。
- 地区状态对应各自目录：`cn` 用 `~/.codebuddy`，默认登录记录为 `%LOCALAPPDATA%/CodeBuddyExtension/Data/Public/auth/Tencent-Cloud.coding-copilot.info`；`intl` 用 `~/.codebuddy-intl`，记录为其中的 `auth.info`。只配置一个区时只显示该区。
- 未安装、未配置或校验不通过时卡片隐藏，不查询积分。仅在打开账号管理页或点「刷新」时用本地登录凭据向 CodeBuddy 官方查询积分，折叠时账号名打码，展开时才从本地读取完整昵称（没有昵称时显示用户 ID）；凭据过期不自动续签，需重新登录。
- 「打开登录终端」会启动该区 CLI 控制台，在其中输入 `/login` 或按提示登录后回来刷新。
- 保存默认模型要求 `settings.json` 已存在且可写，且所选模型在当前 CLI 支持列表内；改写对应目录的 `settings.json` 会影响之后新启动的 CLI 和子智能体（ACP），不改变当前主会话，权限与费用以 CodeBuddy 官方为准。

## 0.7.0 · 本机 Antigravity CLI（`deck-agy`）

**查询与探测**

1. `测试下你能调哪些子智能体` 只查当前 DSH 配置，不调用子智能体。
2. `试试外部cli` 只列出可选通道，不启动外部 CLI。
3. 在同一会话的下一轮回复 `Codex`，才会在全权限下发送固定的 `OK` 探测。探测不转发聊天历史，但可能创建外部会话、消耗额度或产生费用。

模型只能建议，不能执行委派。是否执行、是否成功，以 DSH 工具回执为准。排查 ACP 时，依次确认进程启动、初始化握手、会话创建和提示响应；仅凭 `unsupported` 不能断定 CLI 版本不兼容。

主聊天按纯文字对话处理简短消息，遇到工具请求会停止并提示，不会自动批准。刷新不完整时，界面会标记可能过期的数据；确认退出或切换账号后，旧账号的额度不再显示。

**查看额度**：在「订阅 → 账号管理」找到 Antigravity CLI，查看各模型组的剩余额度和重置时间。账号管理中的服务商按单列排列，拖动卡片标题或聚焦标题后按 ↑ / ↓ 可调整顺序，顺序保存在当前浏览器。点击 Antigravity 账号行可收起或展开额度详情。CLI 未提供的值显示为未知。

1. 启动 DSH 前，先在宿主机登录 `agy`。这个独立通道使用本机 CLI 的默认登录账号，不走订阅账号池，也不是 Google AI Ultra 通道。
2. 在聊天栏独立的 **Model Deck** 管理入口打开「账号管理 → Antigravity CLI」，先手动刷新，再在卡片右上角点「管理」，在弹窗中搜索并选择要显示的模型。主聊天中每个模型只列一次，选定后可在推理强度菜单中选择该模型支持的档位。查看状态时复用已有发现结果；更换 CLI 或登录账号后，手动刷新以重新发现模型。
3. 使用同一 DSH 会话和模型继续对话。要重新开始，先停止当前请求，再重置该会话与模型的绑定。重置不等于删除 CLI 或服务商保存的历史。

**发送前请确认**：模型出现在列表中，不代表账号已付费或实际可用。CLI 可能将输入发送至外部服务，消耗额度或产生费用。仅发送获准外发的内容，不保证节省 token 或费用。只处理主聊天直接输入的纯文本，不导入旧对话。工作区工具请求按会话策略处理；进度和工具次数显示在聊天状态栏。

**全权限下的明确委派**：发送 `实测调用 Codex 和 CodeBuddy`，插件会为两个通道各建临时工作目录，并行发送固定的 OK 探测，不转发对话。CodeBuddy 默认国际版，可写 `CodeBuddy国内版`。发送 `调用 Codex：任务内容` 须允许交互审批并单次确认；子任务可访问当前工作区。两者均可能消耗外部额度，通过 DSH 工具步骤执行，结果直接显示在 DSH，不会自动重试。

`测试调用子智能体协作看看` 通过 DSH 默认子智能体做固定 OK 测试，等待实际回复，不传聊天历史。需要全权限和非 agy 的子智能体默认模型，可能消耗该模型额度。可接着说 `再尝试看看`。指定任务用 `让子智能体：任务内容`，仍需单次确认。

在同一会话、模型和目录下，15 分钟内的下一条消息可说 `再次尝试`、`只重试失败的` 或 `重试 Codex`。自定义任务每次重试都要重新确认。普通追问只附上次的通道和状态码，不发送上次的任务正文或回复。重置绑定或重载插件会清除续接信息。可发送 `检查委派通道`，在本地检查工具、后端和会话权限，不消耗外部模型额度。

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
- API 密钥保存后不再显示，修改基础地址时会清除。插件不向 Agent 提供写入工具，不接管外部子 Agent 运行；0.9.0 仅通过 DSH 配置编辑服务保存 Antigravity OAR 子智能体模型。

## 细则与开发

<details>
<summary>常见问题与细则</summary>

- 冲突与兼容：启动查五家订阅路由，被占时不重复挂载，也不会删除已有接口配置。要恢复内置管理页，请停用 `dsh-plugin-subscriptions` 重载；`deck-codex` 仅旧会话隐藏别名直连 `codex`；不接管外部子 Agent 运行（Codex App-server/OAR、Antigravity OAR、CodeBuddy ACP），仅 Antigravity OAR 的模型配置可按 0.9.0 保存。
- 自定义 API：流式、`reasoning`/`reasoning_content`、`tool_calls`；上限 100 服务商、每项 1–256 模型；上下文 `1024`–`100000000`（默认估 `131072`，注意 DSH `65536` 压缩预留）；环回指宿主机 `localhost`/`127.0.0.1`/`[::1]`。隐藏可在「已隐藏」恢复；删仅删本地记录，卸载不清凭据。
- 五家订阅：`codex`（OAuth、推理/`/fast`、5h/周额度、工具）；`claude`（Claude Code 导入或 OAuth、`5m`/`1h` 缓存、5h/周额度）；`grok`（OAuth、推理/上下文档、周额度、工具）；`copilot`（设备码、无额度）；`google-ai-ultra`（OAuth，须配桌面客户端，固定目录、无额度）。
- 显隐与 Codex 多空间：关「在模型选择器中显示」仅隐模型，不影响账号、额度与侧栏入口；胶囊异常自动降级。Codex 同邮箱多空间分存分组（短哈希仅区分，组织仅供参考）；「设为默认」调优先级，池内输出前遇限额/429 可换号（输出后/超长不换，独立入口不回退）；「添加另一个工作空间」经官方页自选，额度与诊断独立重试。

</details>

<details>
<summary>隐私、鉴权与存储</summary>

- `/api/model-deck/manage` 仅挂宿主 `connection`（会话认证 + 同源），须 `POST` + `application/json` + `x-model-deck: 1`，拒 `cross-site`，≤ `131072`B。
- API 与显隐存 DSH `credentials`（`model-deck/*`），勿将密钥入 URL/模型名。
- 订阅凭据与用量存 `~/.dsh/plugins/subscriptions/`（`0600`），不回传明文；用量仅汇总计数与周期，无提示词或请求日志，清历史不影响账号与额度。CodeBuddy 积分与 Antigravity 额度按需读取，不写入订阅用量历史。
- Antigravity 主会话接入与显隐存 DSH `credentials`（`model-deck/agy-visibility`），OAR 保存经 DSH 配置编辑服务写入当前配置。
- CodeBuddy 仅在本机读取配置的 CLI 脚本、该区 `settings.json` 和登录记录；打开账号管理页或点「刷新」时以本地登录凭据请求 CodeBuddy 官方积分接口，不向界面返回令牌；保存默认模型只改写该区 `settings.json` 的 `model`。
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
