# Model Deck · DSH 模型库

独立的 DSH Web 社区插件。管理 OpenAI Chat Completions 兼容服务和本机 Codex 模型，不依赖第三方订阅插件。启动时会尝试通过官方 Codex CLI 查询登录类型和模型目录，不触发模型推理。

**Model Deck** is a community plugin for DeepSeek Harness Web `0.2.3-alpha.4`. Manage OpenAI-compatible providers and local Codex models under Settings → 模型库. Requires a trusted, single-user host. The optional Codex integration probes the locally installed CLI on startup. Using a model sends conversation context to the selected provider and may incur charges.

## 安装 / Install

在插件管理器中添加以下 Git 地址，或从 [GitHub Release](https://github.com/3shisan3/dsh-plugin-model-deck/releases/tag/v0.2.0) 获取预构建包。无需执行安装脚本。仅在对应版本的 DSH 上安装，不要跳过版本检查。

```text
git+https://github.com/3shisan3/dsh-plugin-model-deck.git#v0.2.0
```

## 开始使用

1. 在 DSH Web 0.2.3-alpha.4 的插件管理器中从本地安装本仓库目录。预构建的客户端随源码提供；安装无需运行构建脚本。刷新页面。
2. 打开 **设置 → 模型库 → 添加服务商**，按名称搜索或按类别浏览。目录仅提供配置建议，不会自动创建账号或发起请求。
3. 填写实例名、API 根地址（包含版本路径，不带 `/chat/completions`）和 Key。只选择用得上的模型，或手动添加厂商提供的模型 ID。保存后在主对话中选择新模型。
4. 试用本地服务时可以选 Ollama，地址如 `http://127.0.0.1:11434/v1`；填入已安装的模型名。这里的本机指运行 DSH Host 的机器。

隐藏不清除配置，可在已隐藏列表恢复。删除服务商只删除本插件保存的实例及密钥，不删除厂商账号、不撤销远端密钥。隐藏或删除正在使用的模型前请先切换到其他模型。卸载插件不会自动清除凭据，如需移除配置请先逐项删除。

## 本机 Codex（0.2）

使用官方 Codex CLI 的 [App Server](https://developers.openai.com/codex/app-server/)；无需安装其他订阅插件。使用 ChatGPT 登录官方 CLI 后，在设置 → 模型库刷新本机 Codex，选择要显示的模型。新对话选择「Codex · 本机」下的模型。之前由其他提供商保存的会话、默认模型和定时任务不会自动迁移。

Host 通过 stdio 访问当前机器已登录的 CLI，启动和刷新时读取账号类型及模型目录，不导出登录凭据。每次推理使用临时线程和单独工作目录；模型会收到当前对话上下文，消耗该 CLI 账号额度。建议仅供本机单用户使用。与直接 API 路由不同，CLI 模式不保证所有工具、附件、推理等级或使用量统计等价。
仅测试发现：设置环境变量 DECK_TEST_CODEX=1 并执行 npm run integration，用内存凭据和真实 CLI 检查模型注册、隐藏及恢复，不提交推理。

## 上下文与功能归属

- Model Deck 独立提供主会话 API 模型与本机 Codex。没有接管第三方订阅账号、额度、历史或外部 Agent 派发。
- Codex 仅按已发现的模型 ID 匹配 CLI 本机模型目录，采用默认窗口及有效百分比，不假定已启用扩展窗口。未知时按 131072 tokens 估算。
- 自定义模型请在编辑时填写服务商实际上下文容量。留空按 131072 估算，并非真实上限；小窗口请核对 DSH 压缩预留（默认 65536），不要虚增模型容量。
- 设置 DSH_ROOT 后执行 `node scripts/check-compaction.mjs` 验证模型切换检查；设 DECK_TEST_CODEX=1 时使用本机 Codex 目录。

## 范围和安全

- 这是 API 连接管理器，不是订阅权益转换器。只处理兼容的流式文本对话和函数工具调用，不负责 CLI 认证、OAuth、额度或账单。预设不是厂商背书，区域、权限和模型 ID 请以厂商最新文档为准。
- 配置以插件专用记录写入 DSH 凭据服务，管理接口只向所有者开放。密钥不会从接口回显；替换请求地址时不会沿用旧 Key。请勿在 URL 或模型名中放密钥。
- 只使用可信服务商。实际调用会把对话、上下文和工具描述发往选定服务器，可能产生费用。远程只允许 HTTPS，环回地址支持 HTTP。

## 开发

Node 24。安装开发依赖 `npm install --legacy-peer-deps`，然后 `npm run build`、`npm test`。运行 `npm pack --ignore-scripts` 制作安装包。宿主提供 React 和 DSH LLM 接口。
联测前把环境变量 `DSH_ROOT` 指向已构建的 DSH 源码目录，运行 `npm run integration`。测试使用临时内存凭据和宿主真实 LLM 服务，不需要登录。
预设维护在 [catalog.js](catalog.js)，增加模板无需改动模型路由；[ui](ui) 为设置界面，[host](host) 为校验、注册和流式转换。

MIT · [License](LICENSE)
