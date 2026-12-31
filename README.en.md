# Model Deck

[简体中文](README.md) · English

Use custom APIs, subscriptions, or the local Antigravity CLI independently in DeepSeek Harness Web, with a stable core, optional adapters, and experimental features clearly separated.

| What you want to do | Where to go |
| --- | --- |
| Check usage and quota | **Sidebar → Subscriptions → Usage dashboard** (default) |
| Sign in, choose visible models, or adjust preferences | **Sidebar → Subscriptions → Account management** |
| Add an OpenAI-compatible API or a local model | **Sidebar → Subscriptions → Account management** (collapsible **Custom API** at bottom) |
| Lock a session account or toggle Local Codex native chat (read-only) | **Main chat current model menu → Session source** (bottom row) |

## Compatibility and verification scope

- **Core**: Custom APIs, subscription pools and usage in DSH Web require no external model CLI.
- **Optional adapter**: Install and sign in to `agy` separately; start it on demand for discovery or chat. It bypasses the subscription pool.
- **Experimental**: Explicit delegation and read-only Codex native chat. The latter requires Windows x64, official npm CLI `0.179.0` and a ready elevated sandbox, with no unsandboxed fallback.

**Conflict mode**: Occupied subscription routes disable the bundled subscription runtime without replacing routes or deleting API settings. Disable the conflicting plugin and reload.

From source, `npm run compatibility` checks PATH, platform and `undici` resolution without executing CLIs or making network requests. JSON `unavailable` identifies unmet prerequisites (exit 0); `detected` does not verify login, version, sandbox or quota. No CI workflow is deployed. Mock tests do not establish real inference, browser behavior or compatibility on untested platforms.

## Install

Prefer a [release package](https://github.com/3shisan3/dsh-plugin-model-deck/releases/latest) in the DSH Web plugin manager. This source tree is version `0.9.0`; if the latest release does not include it yet, load the source directory as described below. Keep version checks enabled. Declared DSH range: `>=0.2.3-alpha.4 <0.4.0`. Check activation and restart only if requested.

- To coexist, set `config: { subscriptionsMode: external }` on the `model-deck` row. The external plugin manages subscriptions. Default `auto` loads bundled subscriptions on free routes; `embedded` cannot override occupied routes either. For manual takeover, disable the external plugin, select `auto` or `embedded`, then reload Model Deck.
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

## 0.9.0 · Antigravity subagents (optional)

On the **Subscriptions → Account management → Antigravity CLI** card, choose a model and effort in the **Subagent model** row and save. Only the host owner can save; the save uses the DSH configuration editor to update `model` on the current DSH config's Antigravity OAR subagent provider (storing the exact chosen model ID and removing the separate `effort` field), affecting new OAR subagent tasks only, not the main session. Model Deck does not install or enable OAR; when unavailable, expand **OAR unavailable. How to enable?** and retry after configuration. Model and effort support, charges and quota depend on agy.

Models checked in **Manage** are offered to subagents; deselecting one does not overwrite saved subagent settings. Whether these models also appear in main chat is controlled independently by the **Main chat access** switch on the Antigravity CLI card itself—not by the checkboxes in Manage—and affects main chat only.

## 0.8.0 · CodeBuddy (optional, Windows)

Shown on Windows only in **Sidebar → Subscriptions → Account management**; it does not connect to the main session. Create `~/.model-deck/codebuddy.json` in the OS account home (not `USERPROFILE`); either region may be omitted:

```json
{
  "cn": { "file": "C:/tools/codebuddy/codebuddy.cmd", "sha256": "<64-char hex>" },
  "intl": { "file": "C:/tools/codebuddy/codebuddy-intl.cmd", "sha256": "<64-char hex>" }
}
```

- `file` must be a trusted absolute path with no spaces and no symlinks (use forward slashes), named `codebuddy.cmd` for `cn` or `codebuddy-intl.cmd` for `intl`. Compute `sha256` with PowerShell `Get-FileHash "<path>" -Algorithm SHA256` (or `certutil -hashfile "<path>" SHA256`); after updating the CLI, review the script and update the hash. Missing or mismatched entries count as unconfigured.
- Region state maps to its own directory: `cn` uses `~/.codebuddy` with the default login record at `%LOCALAPPDATA%/CodeBuddyExtension/Data/Public/auth/Tencent-Cloud.coding-copilot.info`; `intl` uses `~/.codebuddy-intl` with `auth.info`. Only the configured region is shown.
- When missing, unconfigured, or failing verification, the card is hidden and no credits are queried. Official credits are requested only when you open Account management or click **Refresh**, using the local login credential; account names are masked while collapsed. Expanding a row reads the full local nickname (or user ID if unavailable). Expired credentials are not renewed automatically; sign in again.
- **Open login terminal** launches that region's CLI console; run `/login` or follow its prompts, then refresh here.
- Saving a default model requires an existing, writable `settings.json` and a model supported by the current CLI; it rewrites `settings.json` in that region's directory and affects newly started CLI sessions and subagents (ACP), without changing the current main session. Access and fees are governed by CodeBuddy.

## 0.7.0 · Local Antigravity CLI (`deck-agy`)

**Discovery and probes**

1. `测试下你能调哪些子智能体` checks only the current DSH configuration. It calls no sub-agents.
2. `试试外部cli` lists available channels without starting an external CLI.
3. Reply `Codex` on the very next turn in the same session to request a fixed `OK` probe. It requires full access and sends no chat history, but may create an external session, consume quota or incur charges.

The model can suggest delegation but cannot execute it. Check the DSH tool receipt to see whether the call ran and succeeded. For ACP failures, check process startup, the initialization handshake, session creation and the prompt response in order. `unsupported` alone does not establish a CLI version mismatch.

Main chat treats short messages as text and stops on tool requests without granting approval. An incomplete refresh flags potentially stale data. Signing out or switching accounts clears the previous account’s quota.

**Check quota:** Open **Subscriptions → Account management → Antigravity CLI** for remaining quota and reset times by model group. Providers are stacked vertically. Drag a card title or focus it and use ↑ / ↓ to reorder cards in this browser. Expand the Antigravity account row for details; missing values are unknown.

1. Sign in to `agy` on the DSH host before starting DSH. This independent channel uses the CLI’s default login, not the subscription pool or Google AI Ultra.
2. Open the separate **Model Deck** management entry in the chat bar. Under Account management, manually refresh Antigravity CLI first, then click **Manage** at the top right of the Antigravity CLI card to search and choose which models to show. Each model appears once in the main chat picker; use the reasoning effort menu to select a supported level. Status uses cached discovery results. Refresh to discover models again after changing the CLI or login.
3. Continue with the same DSH session and model. To start fresh, stop the current request and reset that pair’s binding. Reset does not erase CLI or provider history.

**Before sending:** A listed model proves neither paid access nor availability. The CLI may send your input to an external service and consume quota or incur charges. Token and cost savings are not guaranteed. Send only authorized content. Only direct plain text from the main chat is supported. DSH history is not imported. Workspace tool requests follow session policy. Check the chat status bar for progress and tool counts.

**Explicit delegation with full file access:** `Test Codex and CodeBuddy` sends a fixed OK check to each provider in separate temporary directories, without chat history. CodeBuddy defaults to the international provider. `调用 Codex：task` requires interactive one-time approval and the child can access the workspace. Both may consume external quota. Results go to DSH, not the agy thread. No automatic retries.

`测试调用子智能体协作看看` runs a fixed OK probe using the configured DSH child model, with no chat history. It requires full access and a non-agy child model, and may use quota. `再尝试看看` retries on the next turn. `让子智能体：task` requires one-time confirmation.

Delegations use a DSH tool step. In the same session, model and directory, the immediate next turn within 15 minutes supports `try again`, `retry failed` or `retry Codex`. A custom task needs fresh confirmation each time. Other follow-ups carry only the previous channel names and status codes, not task or reply text. Resetting the thread or reloading clears this state. Use `Check delegation status` for local capability diagnostics without invoking an external model.

## 0.4.4 Changes & Migration

- **Session source moved into the model menu (0.4.4)**: Account locking and the **Local Codex native chat (read-only)** option are no longer on the Subscriptions page; both now live under the **Session source** row at the bottom of the main chat's current model menu. The status bar below the main chat input is now a read-only indicator and no longer links back to Subscriptions.
- **Simplified Subscriptions page & routing (0.4.4)**: **Subscriptions** keeps only **Usage dashboard** and **Account management** (with collapsible **Custom API**, sign-in, quotas, and preferences); session-account, native toggle, and provider-filter routing controls have been removed. Workspace- and task-level account pinning are no longer active—0.4.4 supports session-level locking only, and any legacy rule data left on disk will not override **Account pool (auto)**.
- **Migration from 0.4.2 / 0.4.0**: **Custom API** is collapsed at the bottom of **Account management** and **Settings** keeps no extra entry points. There is no separate native chat page; native mode reuses the main chat composer.

## Session source and native chat

Open the current model menu in the main chat and click the bottom **Session source** row (shown when the current model has an eligible account pool, is a Codex or `deck-agy` model, or already has a session lock or native setting). Choose one execution source for the current session:

- **Account pool (auto)** (default): Schedules automatically from the account pool by quota and stickiness without locking an account, and never combines plans. Two or more pooled accounts allow fallback, without guaranteeing immediate availability. Legacy workspace/task rules do not override this option. Only use accounts permitted by your provider.
- **Specific pooled account**: Pick one account from the current model's provider pool that supports the model, locking it for this session only. Locking applies to subscription chat models—not standalone tools such as image generation or local Codex native chat. If a locked account becomes unavailable or no longer applies to the model, Model Deck will not silently borrow another account; pick another account or switch back to **Account pool (auto)**.
- **Local Codex native chat (read-only)**: Shown only when the current model is Codex (the legacy `deck-codex` alias will not take over).

Settings are **per session**. Changing the source never changes the selected model, and other providers or sessions are unaffected. Missing quota or reset data does not mean zero; cache share reflects reported cache reads relative to input rather than billing or remaining quota.

### Local Codex native chat (read-only)

Experimental feature using the locally signed-in Codex CLI default account and a persistent thread. It is **read-only**, bypasses the account pool, sends only the current turn's directly typed plain text, does not import old DSH chats, has no DSH tools or scheduled tasks, and does not backfill messages sent while turned off—Codex manages its own thread context and compaction. The design motivation is to try reducing repeated per-turn context repacking by DSH, **not benchmarked, and actual token savings are not guaranteed**.

Currently requires **Windows x64**, the official npm Codex CLI `0.179.0`, a locally signed-in CLI account, and a ready `elevated` read-only native Windows sandbox (`sandbox=elevated` is the sandbox service mode, not admin privileges for commands); it never falls back to unsandboxed execution. Thread IDs are stored and resumed per DSH session; turning it off keeps the binding for later resume. Stop unfinished requests before switching sources. Both modes may consume quota or incur cost, and native inputs and tool results may be sent to the Codex service.

### Main-chat status bar & unified in-memory receipt

The status bar below the main chat input is now a **read-only indicator** (no longer clickable to jump to Subscriptions). When relevant, it shows native running/success/error/canceled/standby or DSH fallback states, a session-locked account (including stale warnings), or the last native receipt after native mode is turned off. To change the source, use **Model menu → Session source**. Native and regular DSH calls share a session-level in-memory receipt (recording only kind, provider, model, outcome, timestamp, and short error code/reason—never prompts—and cleared on restart).

## Security & Scope

- Trusted, single-user DSH Host only; model mode requires no local Codex CLI.
- Calls send context and tool schemas to the chosen provider and may incur cost or consume quota; no accounts, keys, or entitlements are bundled.
- API keys never echo and clear on base URL change; no agent write tools; Model Deck does not take over external sub-agent execution (0.9.0 only saves the Antigravity OAR subagent model via the DSH configuration editor).

## FAQ, Details & Development

<details>
<summary>FAQ, Compatibility & Behavior</summary>

- Conflicts & scope: Startup checks the five subscription routes on `ctx.llm`; if occupied, skips the bundled runtime without modifying the other plugin and does not register duplicate panels. Disable `dsh-plugin-subscriptions` and reload to restore bundled management. Existing API settings are retained. `deck-codex` stays as a hidden legacy alias bound to `codex`. Model Deck does not take over external sub-agent execution (Codex App-server, OAR, Antigravity OAR, CodeBuddy ACP) and only saves Antigravity OAR model configuration as described in 0.9.0.
- Custom APIs: Streaming, same-provider/model `reasoning`/`reasoning_content`, `tool_calls`. Up to 100 providers, 1–256 models each; optional context `1024`–`100000000` (default `131072` estimate; watch DSH's `65536` compaction reserve). Loopback = `localhost`/`127.0.0.1`/`[::1]` on the DSH Host. Hidden items restore via Hidden; delete removes local records only, uninstall keeps credentials—switch active sessions first.
- Subscriptions: `codex` (OAuth, reasoning/`/fast`, 5h/weekly quota & credits, `web_search`/`image_generate`); `claude` (Claude Code import or OAuth, `5m`/`1h` cache, 5h/weekly quota); `grok` (OAuth, reasoning/context tiers, weekly quota, `x_search`/`image_generate`/`video_generate`); `copilot` (device code, no quota); `google-ai-ultra` (OAuth via your Desktop client in card/config or `GOOGLE_AI_ULTRA_CLIENT_ID`/`GOOGLE_AI_ULTRA_CLIENT_SECRET`, fixed Gemini catalog, no quota).
- Visibility & Codex workspaces: Show in model selector hides models only (`model-deck/provider-visibility`), keeping accounts, quota, and sidebar entry intact; quota pill degrades gracefully. Same-email Codex workspaces save separately and group by email (display-only hash; known workspaces are informational). Set as default sets priority, not a lock; pooled models fall back on retryable quota/429 before output starts (not mid-stream or context-length; independent entries never fallback); Add another workspace opens official OAuth; quotas/diagnostics retry per account.

</details>

<details>
<summary>Privacy, Endpoint Auth & Storage</summary>

- `/api/model-deck/manage` mounts on host `connection` only (session auth + same-origin), requiring `POST`, `application/json`, `x-model-deck: 1`, rejecting `sec-fetch-site: cross-site`, max `131072`B.
- APIs live in DSH `credentials` (`model-deck/providers`, `model-deck/provider-visibility`, etc.). Never put secrets in URLs or model names.
- Session account lock rules and counters live in `~/.dsh/plugins/subscriptions/model-deck-routing.json` without prompts (legacy workspace/task rules are inactive and never override automatic pool routing). Native bindings are separate in host credentials; the unified in-memory receipt used by the main-chat status bar stays in host memory only (no prompts) and clears on restart; local Codex may retain its own history.
- Subscription tokens, proxy creds, and usage live in `~/.dsh/plugins/subscriptions/` (`0600`), never returning plaintext. Usage stores aggregated counts and cycle metadata only (no prompts/request logs); clearing history keeps accounts and live quotas. CodeBuddy credits and Antigravity quota are fetched on demand and are not added to subscription usage history.
- Antigravity main-chat access and visibility live in DSH `credentials` (`model-deck/agy-visibility`); OAR saves are written into the current config through the DSH configuration editor.
- CodeBuddy reads only the configured CLI scripts, the region's `settings.json`, and its local login record on this machine; opening Account management or clicking **Refresh** requests official CodeBuddy credits with the local login credential without returning tokens to the UI; saving a default model rewrites only `model` in that region's `settings.json`.

</details>

<details>
<summary>Development & Offline Verification (Node 24)</summary>

```bash
npm install --legacy-peer-deps && npm run build && npm pack --ignore-scripts
DSH_ROOT=/path/to/dsh npm test  # offline tests under DSH_ROOT
DSH_ROOT=/path/to/dsh npm run integration
DSH_ROOT=/path/to/dsh node scripts/check-compaction.mjs
DSH_ROOT=/path/to/dsh node scripts/check-subscription.mjs
```

Offline tests and integration checks use in-memory credentials and mock transports (no real network/inference). Layout: [catalog.js](catalog.js), [ui](ui), [host](host), [vendor/subscriptions](vendor/subscriptions).

</details>

## License & Attribution

Original additions from 0.4.0 use a custom **MIT-NC** license (noncommercial only, not OSI-approved). Previous MIT releases and third-party grants are unchanged ([LICENSE](LICENSE), `Copyright (c) 2026 Model Deck contributors`). Bundled subscriptions derive from [V1ki/dsh-plugin-subscriptions v0.10.0](https://github.com/V1ki/dsh-plugin-subscriptions) (`Copyright (c) 2026 V1ki`, [upstream LICENSE](vendor/subscriptions/LICENSE)) with local changes and bundled Google OAuth credentials removed; see [UPSTREAM.md](vendor/subscriptions/UPSTREAM.md). Independent community plugin, not affiliated with or endorsed by upstream or any provider.
