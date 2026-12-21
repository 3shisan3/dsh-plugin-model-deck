# Model Deck

[简体中文](README.md) · English

Connect an API or sign in with an existing subscription in DeepSeek Harness Web. You can use either option on its own.

| What you want to do | Where to go |
| --- | --- |
| Add an OpenAI-compatible API or a local model | **Settings → Custom API** |
| Sign in, choose which models appear, or check quota | **Sidebar → Subscriptions** |

## Install

Add a [release package](https://github.com/3shisan3/dsh-plugin-model-deck/releases), repository URL, or local directory in the DSH Web plugin manager. Keep version checks enabled. Model Deck supports `>=0.2.3-alpha.4 <0.4.0`. Refresh the page after installation. Restart `dsh web` if host code changed.

- Already using `dsh-plugin-subscriptions`? Disable it before reloading Model Deck, which includes the subscription runtime.
- Linking a source directory with `link:`? Run `npm install --omit=dev` there first to install `undici`. The repository includes a prebuilt [client.js](client.js).

## Connect an API

In **Settings → Custom API**, click **Add Provider** and choose a [preset](catalog.js) or a custom compatible service. Enter the base URL, API key, and model ID. Save, then select the model in chat.

| Service | Base URL | Example model ID |
| --- | --- | --- |
| DeepSeek | `https://api.deepseek.com/v1` | `deepseek-chat` |
| OpenRouter | `https://openrouter.ai/api/v1` | `openai/gpt-4o-mini` |
| Ollama | `http://127.0.0.1:11434/v1` | `qwen2.5:7b` |

Use an OpenAI Chat Completions endpoint. Omit `/chat/completions` from the base URL. Remote services require HTTPS and a key. Loopback addresses allow HTTP without a key.

## Use a subscription

Supported providers: Codex, Claude, Grok, GitHub Copilot, and Google AI Ultra.

1. Open **Subscriptions → Accounts & usage → Account management** in the sidebar. Sign in on the provider card using OAuth or a device code. Google AI Ultra requires your own desktop OAuth client.
2. Turn on **Show in model selector**, then choose the model in chat.
3. Check your quota on the usage dashboard or beside the chat input. Use the gear in the upper right to change preferences.

## Account routing and native threads

Open **Sidebar → Subscriptions**. In the default **Model mode**, DSH owns the chat history, tools and scheduled tasks. Use the built-in Models page for normal setup and Custom API only for extra compatible endpoints.

- **Account routing** shows pool membership by provider and model. Two or more members allow a switch; this does not guarantee immediate availability. Automatic routing considers quota and session affinity. It never combines plans. Only use accounts and routing permitted by your provider.
- **Pinning** applies to subscription chat models, not standalone tools such as image generation or native Codex. Rules take precedence by session, then workspace, then task. Use a named subagent or assign a task label to a regular session. If pinned capacity is unavailable, change or clear the rule instead of silently using another account. Clearing one scope can expose a lower-priority rule.
- The **actual account** is the last successful request in this session, not a prediction. After a restart, wait for a new receipt. Missing quota or reset data is not zero. Cache share measures reported cache reads relative to input, not billing or quota.
- **Native Codex** uses a separate composer and your local Codex login. Sending starts App Server on demand. Resume the same thread per DSH session, follow streaming results, interrupt, or unlink. Read-only sandbox: no write or elevation approvals. Unlinking does not delete Codex history.

Experimental native mode currently requires Windows, the official npm Codex CLI `0.179.0`, a local login and a ready native Windows sandbox (`sandbox=elevated`, the sandbox service, not approval to elevate commands). It does not fall back to unsandboxed execution. A restart restores the thread binding, not the panel transcript.

The main composer stays with DSH. Native mode does not import the chat or use pooled credentials. Codex manages context and compaction. Stop unfinished work before switching. Both modes can consume quota. Native input and tool results may be sent to the Codex service.

## Security & Scope

- Trusted, single-user DSH Host only; model mode requires no local Codex CLI.
- Calls send context and tool schemas to the chosen provider and may incur cost or consume quota; no accounts, keys, or entitlements are bundled.
- API keys never echo and clear on base URL change; no agent write tools; manages main conversation models only and never touches external sub-agents.

## FAQ, Details & Development

<details>
<summary>FAQ, Compatibility & Behavior</summary>

- Conflicts & scope: Startup checks the five subscription routes on `ctx.llm`; if occupied, skips the bundled runtime without modifying the other plugin and prompts in Settings → Custom API to disable `dsh-plugin-subscriptions` and reload. `deck-codex` stays as a hidden legacy alias bound to `codex`. External sub-agents (Codex App-server, OAR, Antigravity OAR, CodeBuddy ACP) are untouched.
- Custom APIs: Streaming, same-provider/model `reasoning`/`reasoning_content`, `tool_calls`. Up to 100 providers, 1–256 models each; optional context `1024`–`100000000` (default `131072` estimate; watch DSH's `65536` compaction reserve). Loopback = `localhost`/`127.0.0.1`/`[::1]` on the DSH Host. Hidden items restore via Hidden; delete removes local records only, uninstall keeps credentials—switch active sessions first.
- Subscriptions: `codex` (OAuth, reasoning/`/fast`, 5h/weekly quota & credits, `web_search`/`image_generate`); `claude` (Claude Code import or OAuth, `5m`/`1h` cache, 5h/weekly quota); `grok` (OAuth, reasoning/context tiers, weekly quota, `x_search`/`image_generate`/`video_generate`); `copilot` (device code, no quota); `google-ai-ultra` (OAuth via your Desktop client in card/config or `GOOGLE_AI_ULTRA_CLIENT_ID`/`GOOGLE_AI_ULTRA_CLIENT_SECRET`, fixed Gemini catalog, no quota).
- Visibility & Codex workspaces: Show in model selector hides models only (`model-deck/provider-visibility`), keeping accounts, quota, and sidebar entry intact; quota pill degrades gracefully. Same-email Codex workspaces save separately and group by email (display-only hash; known workspaces are informational). Set as default sets priority, not a lock; pooled models fall back on retryable quota/429 before output starts (not mid-stream or context-length; independent entries never fallback); Add another workspace opens official OAuth; quotas/diagnostics retry per account.

</details>

<details>
<summary>Privacy, Endpoint Auth & Storage</summary>

- `/api/model-deck/manage` mounts on host `connection` only (session auth + same-origin), requiring `POST`, `application/json`, `x-model-deck: 1`, rejecting `sec-fetch-site: cross-site`, max `131072`B.
- APIs live in DSH `credentials` (`model-deck/providers`, `model-deck/provider-visibility`, etc.). Never put secrets in URLs or model names.
- Routing rules, task labels, workspace paths and counters live in `~/.dsh/plugins/subscriptions/model-deck-routing.json`, without prompts. Native bindings are separate in host credentials; local Codex may retain its own history.
- Subscription tokens, proxy creds, and usage live in `~/.dsh/plugins/subscriptions/` (`0600`), never returning plaintext. Usage stores aggregated counts and cycle metadata only (no prompts/request logs); clearing history keeps accounts and live quotas.

</details>

<details>
<summary>Development & Offline Verification (Node 24)</summary>

```bash
npm install --legacy-peer-deps && npm run build && npm test && npm pack --ignore-scripts
DSH_ROOT=/path/to/dsh npm run integration
DSH_ROOT=/path/to/dsh node scripts/check-compaction.mjs
DSH_ROOT=/path/to/dsh node scripts/check-subscription.mjs
```

Integration checks use in-memory credentials and mock transports (no real network/inference). Layout: [catalog.js](catalog.js), [ui](ui), [host](host), [vendor/subscriptions](vendor/subscriptions).

</details>

## License & Attribution

Original additions from 0.4.0 use a custom **MIT-NC** license (noncommercial only, not OSI-approved). Previous MIT releases and third-party grants are unchanged ([LICENSE](LICENSE), `Copyright (c) 2026 Model Deck contributors`). Bundled subscriptions derive from [V1ki/dsh-plugin-subscriptions v0.10.0](https://github.com/V1ki/dsh-plugin-subscriptions) (`Copyright (c) 2026 V1ki`, [upstream LICENSE](vendor/subscriptions/LICENSE)) with local changes and bundled Google OAuth credentials removed; see [UPSTREAM.md](vendor/subscriptions/UPSTREAM.md). Independent community plugin, not affiliated with or endorsed by upstream or any provider.
