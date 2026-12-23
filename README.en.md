# Model Deck

[简体中文](README.md) · English

Connect an API or sign in with an existing subscription in DeepSeek Harness Web. You can use either option on its own.

| What you want to do | Where to go |
| --- | --- |
| Check quota, route accounts, or toggle Native Codex chat (read-only) | **Sidebar → Subscriptions → Usage dashboard** (default) |
| Sign in or choose which models appear | **Sidebar → Subscriptions → Account management** |
| Add an OpenAI-compatible API or a local model | **Sidebar → Subscriptions → Account management** (collapsible **Custom API** at bottom) |

## Install

Add a [release package](https://github.com/3shisan3/dsh-plugin-model-deck/releases), repository URL, or local directory in the DSH Web plugin manager. Keep version checks enabled. Model Deck supports `>=0.2.3-alpha.4 <0.4.0`. Refresh the page after installation. Restart `dsh web` if host code changed.

- Already using `dsh-plugin-subscriptions`? Disable it before reloading Model Deck, which includes the subscription runtime.
- Linking a source directory with `link:`? Run `npm install --omit=dev` there first to install `undici`. The repository includes a prebuilt [client.js](client.js).

## Connect an API

Expand **Custom API** at the bottom of **Sidebar → Subscriptions → Account management** (**Settings** no longer keeps extra entry points), click **Add Provider**, and choose a [preset](catalog.js) or a custom compatible service. Enter the base URL, API key, and model ID. Save, then select the model in chat.

| Service | Base URL | Example model ID |
| --- | --- | --- |
| DeepSeek | `https://api.deepseek.com/v1` | `deepseek-chat` |
| OpenRouter | `https://openrouter.ai/api/v1` | `openai/gpt-4o-mini` |
| Ollama | `http://127.0.0.1:11434/v1` | `qwen2.5:7b` |

Use an OpenAI Chat Completions endpoint. Omit `/chat/completions` from the base URL. Remote services require HTTPS and a key. Loopback addresses allow HTTP without a key.

## Use a subscription

Supported providers: Codex, Claude, Grok, GitHub Copilot, and Google AI Ultra.

1. Open **Subscriptions → Account management** in the sidebar. Sign in on the provider card using OAuth or a device code. Google AI Ultra requires your own desktop OAuth client.
2. Turn on **Show in model selector**, then choose the model in chat.
3. Check your quota on the usage dashboard or beside the chat input. Use the gear in the upper right to change preferences.

## 0.4.3 / 0.4.2 Changes & Migration from 0.4.0

- **Main-chat source status bar & clearer labels (0.4.3)**: Keeps the **Native Codex chat (read-only)** switch on the **Codex** row under **Subscriptions → Usage dashboard**; adds a compact clickable source status bar in the main chat composer (clicking returns to **Subscriptions**) backed by a session-level in-memory receipt shared across native and regular DSH calls; clarifies that **Manage provider** at the top of the dashboard only filters accounts and the switch without changing the main chat model.
- **Streamlined navigation (0.4.2)**: **Sidebar → Subscriptions** now keeps only **Usage dashboard** (default) and **Account management**. **Custom API** is collapsed at the bottom of **Account management**, and **Settings** no longer keeps extra entry points.
- **In-chat native mode (0.4.2)**: There is no longer a separate native chat view. The switch appears only when **Codex** is selected in the dashboard, and reuses the main chat composer.

## Account routing and native threads

Open **Sidebar → Subscriptions** to land on the **Usage dashboard** by default. Choose **Manage provider** (only filters accounts and the switch; does not change the main chat model) and **Session account** at the top, or click **More** for workspace/task rules, task categories, model pools, **Last subscription success**, and native thread controls. In the default **Model mode**, DSH owns chat history, tools, and scheduled tasks. Use the built-in Models page for normal setup and Custom API only for extra compatible endpoints.

- **Account routing** shows pool membership by provider and model. Two or more members allow a switch; this does not guarantee immediate availability. Automatic routing considers quota and session affinity. It never combines plans. Only use accounts and routing permitted by your provider.
- **Pinning** applies to subscription chat models, not standalone tools such as image generation or **Native Codex chat (read-only)**. Rules take precedence by session, then workspace, then task. Use a named subagent or assign a task label to a regular session. If pinned capacity is unavailable, change or clear the rule instead of silently using another account. Clearing one scope can expose a lower-priority rule.
- **Last subscription success** refers only to the latest recorded successful subscription request in this session—not a prediction and not a native-turn source. After a restart, wait for a new receipt. Missing quota or reset data is not zero. Cache share measures reported cache reads relative to input, not billing or quota.
- **Native Codex chat (read-only)**: The switch remains on the **Codex** row under **Subscriptions → Usage dashboard**. It is intended to let a persistent local Codex thread avoid repacking full DSH context on every turn (actual usage depends on the session and provider; no token savings are guaranteed). Select a DSH session, pick **Codex** in the dashboard, turn on **Native Codex chat (read-only)**, then select a Codex model and send from the main chat. Turning it off restores normal subscription routing and saved account rules. Other providers are unaffected.
- **Main-chat source status bar & in-memory receipt**: Shown in the main chat input area only when **Native Codex chat (read-only)** is enabled for this session or the last turn was actually handled by local Codex. Click it to return to **Subscriptions**. It distinguishes standing by, last turn answered by local Codex, current model will not take over (including no model selected or the legacy `deck-codex` alias), running, failed, canceled, turned off, and source unknown after restart. Native and regular DSH calls share a session-level in-memory **last receipt** recording only kind, provider, model, outcome, timestamp, and short error code/reason—never prompts. Restarting clears the receipt so a stale subscription-pool account is never presented as the current turn's source.

Experimental native mode currently requires **Windows x64**, the official npm Codex CLI `0.179.0`, a locally signed-in CLI account, and a ready `elevated` read-only native Windows sandbox (`sandbox=elevated` is the sandbox service mode, not admin privileges for commands). It never falls back to unsandboxed execution. Thread IDs are stored and resumed per DSH session; turning the toggle off preserves the binding for later resume. Unlink under **More** before changing workspaces (unlinking does not delete Codex local history). A selectable Codex subscription model is still required in the main chat. Native mode handles only direct plain-text messages submitted by the user in the active session—not DSH tools, scheduled tasks, or other providers.

Both modes share the main composer. **Native Codex chat (read-only)** uses the locally signed-in Codex CLI and sends only the current plain-text turn to continue the thread—no DSH tools, read-only, bypassing the account pool, without importing old chats, and messages sent while off are not backfilled—while Codex manages its own thread context and compaction. Stop unfinished requests before switching modes. Both modes may consume quota or incur cost, and native inputs and tool results may be sent to the Codex service.

## Security & Scope

- Trusted, single-user DSH Host only; model mode requires no local Codex CLI.
- Calls send context and tool schemas to the chosen provider and may incur cost or consume quota; no accounts, keys, or entitlements are bundled.
- API keys never echo and clear on base URL change; no agent write tools; manages main conversation models only and never touches external sub-agents.

## FAQ, Details & Development

<details>
<summary>FAQ, Compatibility & Behavior</summary>

- Conflicts & scope: Startup checks the five subscription routes on `ctx.llm`; if occupied, skips the bundled runtime without modifying the other plugin and does not register duplicate panels. Disable `dsh-plugin-subscriptions` and reload to restore bundled management. Existing API settings are retained. `deck-codex` stays as a hidden legacy alias bound to `codex`. External sub-agents (Codex App-server, OAR, Antigravity OAR, CodeBuddy ACP) are untouched.
- Custom APIs: Streaming, same-provider/model `reasoning`/`reasoning_content`, `tool_calls`. Up to 100 providers, 1–256 models each; optional context `1024`–`100000000` (default `131072` estimate; watch DSH's `65536` compaction reserve). Loopback = `localhost`/`127.0.0.1`/`[::1]` on the DSH Host. Hidden items restore via Hidden; delete removes local records only, uninstall keeps credentials—switch active sessions first.
- Subscriptions: `codex` (OAuth, reasoning/`/fast`, 5h/weekly quota & credits, `web_search`/`image_generate`); `claude` (Claude Code import or OAuth, `5m`/`1h` cache, 5h/weekly quota); `grok` (OAuth, reasoning/context tiers, weekly quota, `x_search`/`image_generate`/`video_generate`); `copilot` (device code, no quota); `google-ai-ultra` (OAuth via your Desktop client in card/config or `GOOGLE_AI_ULTRA_CLIENT_ID`/`GOOGLE_AI_ULTRA_CLIENT_SECRET`, fixed Gemini catalog, no quota).
- Visibility & Codex workspaces: Show in model selector hides models only (`model-deck/provider-visibility`), keeping accounts, quota, and sidebar entry intact; quota pill degrades gracefully. Same-email Codex workspaces save separately and group by email (display-only hash; known workspaces are informational). Set as default sets priority, not a lock; pooled models fall back on retryable quota/429 before output starts (not mid-stream or context-length; independent entries never fallback); Add another workspace opens official OAuth; quotas/diagnostics retry per account.

</details>

<details>
<summary>Privacy, Endpoint Auth & Storage</summary>

- `/api/model-deck/manage` mounts on host `connection` only (session auth + same-origin), requiring `POST`, `application/json`, `x-model-deck: 1`, rejecting `sec-fetch-site: cross-site`, max `131072`B.
- APIs live in DSH `credentials` (`model-deck/providers`, `model-deck/provider-visibility`, etc.). Never put secrets in URLs or model names.
- Routing rules, task labels, workspace paths and counters live in `~/.dsh/plugins/subscriptions/model-deck-routing.json`, without prompts. Native bindings are separate in host credentials; the session-level last receipt used by the main-chat status bar stays in host memory only (kind, provider, model, outcome, timestamp, short error code/reason; no prompts) and clears on restart; local Codex may retain its own history.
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
