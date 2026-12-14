# Model Deck · DSH 模型库

面向 DeepSeek Harness Web `0.2.3-alpha.4` 及以上（`>=0.2.3-alpha.4 <0.4.0`）的独立社区插件。采用**单一独立模式**：插件始终加载内置的 MIT 许可 `dsh-plugin-subscriptions@0.10.0` 运行时，提供五家订阅登录、额度与用量能力。**设置 → 模型库** 仅管理自定义 OpenAI Chat Completions 兼容 API 与主对话模型显隐；订阅的唯一入口是左侧边栏主界面 **订阅**，不再注册到全局设置：五家服务商的登录/退出、账号管理与模型显示开关都在页面卡片上，完整用量看板保留在同页，右上角齿轮在页内展开偏好（状态栏额度、百分比、代理）。输入框额度胶囊继续可用。自 `0.3.0` 起不再调用或探测本机 Codex CLI。

**Model Deck** is a standalone community plugin for DeepSeek Harness Web `0.2.3-alpha.4` and newer (`>=0.2.3-alpha.4 <0.4.0`). It runs in a single standalone mode: the bundled MIT-licensed `dsh-plugin-subscriptions@0.10.0` runtime always provides the five subscription providers, while **Settings → 模型库** only manages custom OpenAI-compatible APIs and model visibility. Subscriptions live only on the sidebar **订阅** page (no global Settings section): provider cards carry sign-in/sign-out, account management and per-provider visibility switches, the full usage dashboard stays on the same page, and a gear button in the top-right expands in-page preferences (status-bar quota, percentage, proxy). The composer quota pill still works. Requires a trusted, single-user host. Using a model sends conversation context to the selected provider and may incur charges or consume subscription quota.

## 安装 / Install

在 DSH Web `0.2.3-alpha.4` 及以上的插件管理器中添加本仓库地址、本地目录或发布包（不要跳过版本检查）。预构建客户端 [client.js](client.js) 随包提供，无需安装期构建脚本；独立运行时需可解析依赖 `undici`（`^7.0.0`）及 DSH 同伴依赖——以源码目录（`link:`）安装时须在插件目录执行一次 `npm install --omit=dev`，否则订阅运行时会报 `Cannot find package 'undici'`。安装或更新后刷新页面（宿主侧变更需重启 `dsh web`）。

- 五家订阅能力由本插件内置提供，无需再单独安装 `dsh-plugin-subscriptions`。
- 若环境中已安装原版 `dsh-plugin-subscriptions`，请先停用并重载 Model Deck；否则会触发下方的路由冲突提示，插件不会接管。

## 单一独立模式与路由冲突

Model Deck 不再提供共存模式或运行时模式切换，启动时按以下规则工作：

1. 检查 DSH `ctx.llm` 中 `codex`、`claude`、`grok`、`copilot`、`google-ai-ultra` 五家订阅路由是否已被其他插件占用。
2. 五家路由全部空闲时，加载内置 `vendor/subscriptions` 宿主与前端，注册并包装五家路由，并在左侧边栏提供 **订阅** 主界面（服务商卡片、用量看板与页内偏好）与额度胶囊。
3. 任一路由已被占用时，**不加载**内置副本、**不重复注册**任何路由、不改动占用方，并在 **设置 → 模型库** 顶部给出可读提示与重试按钮：「检测到其他插件占用订阅路由（…），请停用 dsh-plugin-subscriptions 后重载 Model Deck。」清理占用后重载本插件（或重启 `dsh web`）即可恢复。

内置副本持有全部 `/api/subscriptions-auth.*` 认证路由与账号池，任何时刻都不会出现两个同名订阅适配器或两套认证路由。插件不会在运行期自动改换模式，避免热重载时出现路由撞重与半挂载状态。

## 模型库：仅自定义 API

打开 **设置 → 模型库**，本页只保留自定义 API 服务商管理：

1. **添加 API 服务商**：点击 **添加服务商**，可按名称、模型或关键词搜索预设目录（国内、国际、聚合、本地及自定义端点，维护在 [catalog.js](catalog.js)），或直接选择 **自定义兼容服务**。同一服务商可创建多个实例（上限 100 个 API 服务商）。预设仅提供配置建议，不会自动创建账号或发起请求，不代表厂商背书。
2. **填写端点与密钥**：输入实例名、API 基础地址（保留 `/v1` 等版本路径，不含 `/chat/completions`）与 API 密钥。远程服务强制要求 HTTPS 与密钥；环回地址（`localhost`、`127.0.0.1`、`[::1]`）允许 HTTP 且密钥可留空（如 Ollama 默认 `http://127.0.0.1:11434/v1`，此处本机指运行 DSH Host 的机器）。
3. **选择模型与上下文窗口**：可勾选预设示例或手动输入模型 ID（每个服务商 1–256 个模型）。自定义 API 模型支持填写服务商实际上下文容量（`1024`–`100000000` tokens）；留空时按 `131072` tokens 估算，并非厂商保证上限。小窗口模型请核对 DSH 压缩预留（默认 `65536`），切勿虚增容量。
4. **API 协议范围**：自定义 API 路由面向 OpenAI Chat Completions 兼容接口，支持流式文本对话、推理内容（`reasoning` / `reasoning_content`，仅在同一服务商与模型内回传）和函数工具调用（`tool_calls`）。
5. **隐藏、恢复与删除**：
   - API 服务商与单个模型均可隐藏，隐藏后不再出现在主对话模型选择器，但保留原有配置与密钥，可随时在 **已隐藏** 页签恢复（恢复服务商时，单独隐藏的模型会保持隐藏）。
   - 删除 API 服务商只删除本插件保存的实例与密钥，不会删除厂商账号或撤销远端密钥。
   - 隐藏或删除正在使用的模型前，请先将当前会话切换到其他模型。卸载插件不会自动清除已保存凭据记录，如需彻底清理请先逐项删除。

> 订阅模型、账号与显示开关不在本页管理，请前往左侧边栏 **订阅**。

## 左侧边栏「订阅」：登录、用量与偏好

订阅界面只有一个入口：左侧边栏主界面 **订阅**。全局设置中不再注册订阅页，原先「设置 → 订阅」的跳转与注册全部取消；页面内的操作也不再跳回设置，偏好直接在此页展开。

| 路由 | 订阅 | 认证方式与模型目录 | 额度与用量遥测 |
|------|------|--------------------|----------------|
| `codex` | ChatGPT Plus / Pro | 浏览器 OAuth；实时拉取模型目录，支持推理等级与 Fast 速度（`/fast`） | 5 小时、每周、按模型每周窗口、套餐与 credits |
| `claude` | Claude Pro / Max | 自动导入本机 Claude Code 凭据或浏览器 OAuth；实时拉取目录，支持 `5m` / `1h` 提示缓存 | 5 小时、每周及按模型每周窗口 |
| `grok` | X Premium (xAI) | 浏览器 OAuth；实时拉取目录及推理档/上下文档位 | 共享每周额度与档位 |
| `copilot` | GitHub Copilot | GitHub OAuth 设备码；实时拉取目录（`/chat/completions` 与 `/responses`） | Copilot 未提供额度接口 |
| `google-ai-ultra` | Google AI Ultra | 浏览器 OAuth（须自行配置桌面 OAuth 客户端；支持订阅页、配置或环境变量，或使用内置客户端）；固定 Gemini 目录 | 无额度查询接口 |

页面分为 **用量看板** 和 **账号管理** 两个页签。账号默认折叠，同一邮箱的 Codex 授权合并为一组展示；展开后仍可按套餐和短标识分别操作，额度不合并。

- **服务商卡片**：Codex、Claude、Grok、GitHub Copilot、Google AI Ultra 各一张卡片，可登录 / 退出、管理账号池、配置模型显示名 / 默认推理档 / 上下文预算，以及按服务商开关订阅内置工具（Codex `web_search` 与 `image_generate`；Grok `x_search`、`image_generate` 与 `video_generate`）。
- **模型显示开关**：每张卡片都有 **在模型选择器中显示** 开关，控制该服务商模型是否出现在主对话模型选择器。
- **用量看板**：查看 KPI、26 周 UTC 热力图、每日 Token 趋势与额度周期。
- **右上角齿轮**：在页内展开偏好，包含状态栏额度显示、额度百分比与插件代理；保存后立即生效，不再跳转全局设置。
- **侧栏入口**：不提供隐藏侧栏入口的选项；此前在旧版本中隐藏过入口的用户，升级后同样可以直接从左侧边栏进入。

### 服务商卡片显示

有账号时，订阅页优先展示已连接的服务商。未绑定的服务商收在 **更多服务商** 中；首次使用且没有账号时，默认直接显示登录入口。

- **管理显示**：逐家显示或隐藏未绑定服务商，或选择 **全部显示** / **恢复自动**。登录中、已连接和异常卡片保持可见。
- 选择保存在当前浏览器；存储不可用时会提示。收起卡片不会退出账号，也不改变模型选择器。
- 账号行优先展示套餐、用量和重置时间；长说明、已知组织和详细诊断可按需展开。

### 服务商显示开关（订阅卡片内）

每家服务商卡片内都有一个 **在模型选择器中显示** 开关，可分别控制 Codex / Claude / Grok / GitHub Copilot / Google AI Ultra 的模型是否出现在主对话模型选择器：

- 关闭后，该服务商的**全部模型**从主模型选择器移除；账号登录、额度查询与用量统计不受影响，开关本身仍可随时恢复。
- 开关状态保存在凭据键 `model-deck/provider-visibility`，重载插件后保持。
- 模型级显隐不再在 **设置 → 模型库** 提供；模型库只保留自定义 API。
- 该开关只影响模型选择器，不影响侧栏 **订阅** 入口本身。

### Codex 工作空间（同邮箱多空间）

同一邮箱在官方授权返回不同账号空间标识时，可分别保存。重复授权同一身份和空间会更新原记录，不一定新增一行。

- **识别**：每个账号显示邮箱、服务商回报的套餐、是否为默认账号，以及空间短标识（不可逆哈希，仅用于区分，不参与路由）。
- **已知组织**：授权信息里列出的组织只作参考。组织默认标记不是插件的默认账号；不能由这份列表判断当前绑定、团队成员资格或模型权限。
- **切换**：点 **设为默认** 调整默认排序，不是强制锁定。账号池仍可按模型支持、额度和冷却状态选择其他账号。组织列表本身不是切换入口。
- **自动换号**：普通 Codex 模型默认按额度选择同一模型池内的可用账号。无额外 credits 且额度用完时可跳过该账号；首段输出前遇到可重试的额度限制或 429，可尝试池内另一个账号。开始输出后不会从头重放；上下文过长也不会触发换号。
- **指定账号**：选择独立账号模型时，不参与自动回退。普通模型无法切换时，请检查管理页里两个账号是否都允许此模型参与合并。
- **添加工作空间**：点 **添加另一个工作空间** 打开官方授权页。若官方提供选择，请选择目标空间；插件不能代选，也不会给未授权的空间虚构一条账号记录。
- **额度**：按账号分别查询可用额度与重置时间，互不混用。
- **诊断**：区分授权过期、权限错误、额度限制与未知；free 套餐只表示服务商回报的套餐，不等于没有权限；额度查询成功也不等同于推理可用。读取失败只影响该账号，可单独重试。

## 额度胶囊与用量看板

订阅额度与用量直接复用内置原版订阅界面，不另设 Model Deck 专属用量面板：

- **输入框额度胶囊**：在主对话输入框旁显示当前订阅模型的额度窗口与重置时间；读取失败或认证路由暂不可用时降级为可读提示，不阻塞输入与发送。
- **用量看板**：**订阅** 页内的看板汇总 **Codex**、**Claude**、**Grok** 的 KPI、26 周 UTC 日历热力图、每日 Token 趋势与 5 小时/每周额度周期图。Copilot 与 Google AI Ultra 不提供用量统计，界面会明确标注；读取失败可重试。
- **数据存储路径**：订阅令牌、代理设置与用量统计沿用原版 `~/.dsh/plugins/subscriptions/`（权限 `0600`），用量目录仅记录汇总计数与周期元数据，不保存提示词、凭据或逐请求日志；可在用量看板清空插件本地历史而不影响会话、账号或实时额度。

## deck-codex：仅历史会话兼容

`deck-codex` 是旧版本注册的兼容路由别名，仅为已有会话保留：

- 它绑定到当前内置的 `codex` 订阅适配器（无二次 LLM 调用），继续按 Codex 账号池与额度执行。
- 它**不再出现在主模型选择器**；新会话请直接选择 `codex` 服务商下的模型。
- 管理接口会把 `deck-codex` 规范化为 `codex`，历史会话的模型切换与上下文容量检查仍可工作。
- 该别名属于历史兼容路径，不再是 Codex 的展示入口或第二套配置。

## 与外部 Agent 不混同

Model Deck 仅面向 DSH **主对话模型**（自定义 OpenAI 兼容 API、内置五家订阅模型及 `deck-codex` 兼容别名）。本插件**不接管、不修改、不混同**外部子 Agent 派发及其模型配置（例如由独立插件管理的 Codex App-server / Codex OAR / Antigravity OAR / CodeBuddy ACP 等外部 Agent 通道、CLI 配置、定时任务或子 Agent 工具权限）。

## 权限边界与安全

- **单用户可信宿主**：本插件假设运行在受信任的单用户 DSH Host 环境。
- **管理接口鉴权**：管理接口 `/api/model-deck/manage` 仅注册于宿主 `connection` 通道（复用 DSH 会话认证与同源校验），仅允许 `POST` + `application/json` + `x-model-deck: 1` 头，拒绝 `sec-fetch-site: cross-site`，并限制单次请求体 ≤ `131072` 字节；仅向已认证的宿主所有者开放，不向 Agent 暴露写工具。
- **凭据隔离**：
  - API 服务商配置与显隐记录以插件专用键（`model-deck/providers`、`model-deck/<provider>-visibility`、`model-deck/provider-visibility`）写入 DSH `credentials` 服务。API Key 永不从管理接口回显；变更服务商基础地址时自动丢弃旧密钥，不会沿用。请勿在 URL 或模型名中放入密钥。
  - 订阅 OAuth 令牌与代理凭据由内置订阅模块存放在 `~/.dsh/plugins/subscriptions/`（权限 `0600`），不向浏览器回传明文密码或密钥。
- **外发数据与授权责任**：实际调用模型会把对话上下文与工具描述发送至所选服务商，可能产生费用或消耗订阅额度。本插件不含任何预置账号、API 密钥、OAuth 凭据或付费权益；请仅对可信服务商及本人获准的订阅使用官方授权，并遵守各厂商条款。

## 开发与离线验证

- 环境：Node 24。安装开发依赖 `npm install --legacy-peer-deps`，运行 `npm run build` 构建 [client.js](client.js)，`npm test` 执行单元测试，`npm pack --ignore-scripts` 生成分发包（分发包包含 `host/*.js`、`vendor/subscriptions` 全部运行文件与许可证、`client.js`、`cordis.patch.yml`、`locale/*.json`、`icon.svg`、`README.md`、`LICENSE`）。
- 离线集成验证：将环境变量 `DSH_ROOT` 指向已构建的 DSH 源码目录（测试均使用内存凭据与 mock 传输，禁用真实网络，不发起真实推理）：
  - `npm run integration`：验证五家订阅接管、`deck-codex` 兼容与上下文容量、服务商显示开关、自定义 API 增删改查与重载。
  - `node scripts/check-compaction.mjs`：验证 DSH `compaction-basic` 的 `agent/pre-step` 模型切换与上下文容量检查。
  - `node scripts/check-subscription.mjs`：验证 `deck-codex` 经订阅适配器的工具调用回环（离线 mock 响应）。
  - `npm test`：覆盖订阅接管、别名规范化、服务商级显示开关、额度冷却与重置恢复、客户端挂载与用量降级。
- 目录结构：[catalog.js](catalog.js) 维护 API 服务商预设，[ui](ui) 为客户端界面源码（模型库设置页与侧栏 **订阅** 页挂载），[host](host) 为配置校验、API 流式转换与订阅接入层，[vendor/subscriptions](vendor/subscriptions) 为内置的上游订阅包。

## 许可证与 MIT 署名

- Model Deck 本体采用 **MIT License**，详见 [LICENSE](LICENSE)（`Copyright (c) 2026 Model Deck contributors`）。
- 内置的五家订阅运行时与界面代码源自上游项目 [V1ki/dsh-plugin-subscriptions v0.10.0](https://github.com/V1ki/dsh-plugin-subscriptions)（`Copyright (c) 2026 V1ki`，**MIT License**）。为把服务商显示开关放进订阅卡片，客户端做了最小补丁；完整补丁清单、上游许可证 [vendor/subscriptions/LICENSE](vendor/subscriptions/LICENSE) 与来源/SHA-256 记录见 [vendor/subscriptions/UPSTREAM.md](vendor/subscriptions/UPSTREAM.md)。
- 本项目为独立社区集成插件，未经上游作者或任何模型/订阅服务商认可或背书。
