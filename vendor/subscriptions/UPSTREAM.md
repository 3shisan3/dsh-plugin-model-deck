# Upstream Provenance: `dsh-plugin-subscriptions`

- **Package**: `dsh-plugin-subscriptions`
- **Version**: `0.10.0` (npm)
- **Repository**: `git+https://github.com/V1ki/dsh-plugin-subscriptions.git`
- **npm Integrity**: `sha512-1d6jwGXeOn658i1dRxG/lShGVK6EszYOjj/QCCHP7WtGA6S3PpgB5dtLmWB1Vn4oPe87CDCSd8k8vzXVQrlLSg==`
- **License**: MIT — `Copyright (c) 2026 V1ki` (verbatim upstream `LICENSE` included in this directory)

## License Boundary

The vendored runtime in this directory remains under the upstream MIT License
in `vendor/subscriptions/LICENSE` (`Copyright (c) 2026 V1ki`). Model Deck
0.4.0's custom MIT-NC license in the repository-root `LICENSE` applies only to
Model Deck's original work and does not relicense, replace, or restrict the
upstream MIT rights. Redistributors must retain this directory's upstream
copyright and permission notice.

## Vendored Contents

Runtime subset with local patches (see below):

- `lib/index.js` — Host ESM bundle entry (`exports["."]`)
- `lib/client.js` — Web client `__ModuleLoader__` bundle entry (`exports["./client"]`)
- `lib/*.js`, `lib/{auth,client,providers,tools,translate,usage}/*.js` — Full modular ESM host runtime & client frontend (108 `.js` files including the added switch, workspace and display preference helpers)
- `package.json`, `cordis.patch.yml`, `LICENSE`

Excluded non-runtime files: `node_modules/`, `lib/**/*.d.ts`, `lib/client.js.map`, `README.md`, `README.zh.md`.

## Key File SHA-256 Digests

- `package.json`: `d8bfd0c08c0ba34888234d8bb8a3c46ce192227e5b5abb4b1375a8ba364b9483`
- `LICENSE`: `1fcf4016009aa6dd0bd490f6fdaf0552424a1052ca8d2c59a09da3eb7e2cd722`
- `cordis.patch.yml`: `df616106e59021c90a96ba61037e904ceb8dc62b20ea9b27062f9abb6a21ec8f`
- `lib/index.js`: `3fa6f834712c58dfd9242d8794703dfbbb015400a0346cf09dc51b07bdbb38b4` (patched; recorded upstream `8608e1983a2952226b9817e25642a81b0729421b35b467106c36571b7b7742c4`)

Google AI Ultra requires a user-supplied OAuth desktop client. Bundled client credentials were removed from both the host entry and the modular provider.
- `lib/client.js`: `668a6ecc4295e3bd3052d0cc90ce961e9ab68a1d5cbbea9fb5571d07f45f305f`

## Entries & Dependencies

- **Host entry**: `./lib/index.js` (exports `apply`, `inject`, `name`, `Config`, `SubscriptionsAuthController`, etc.)
- **Client entry**: `./lib/client.js` (bundled) and `./lib/client/index.js` (modular ESM; exports `apply`, `inject`, `SubscriptionsPage`, `UsageDashboard`, `UsageDashboardView`)
- **Runtime dependency**: `undici` (`^7.0.0`)
- **Host peerDependencies**: `@deepseek-ai/cordis`, `@deepseek-ai/dsh-attachment`, `@deepseek-ai/dsh-home-paths`, `@deepseek-ai/dsh-llm`, `@deepseek-ai/dsh-tools`, `@deepseek-ai/dsh-web`, `@deepseek-ai/schemastery`
- **Client host/external modules**: `react`, `react/jsx-runtime`, `react-dom`, `@deepseek-ai/dsh-client-ui-primitives` (and `dsh.client.inject`: `@deepseek-ai/dsh-client-ui-renderer`, `@deepseek-ai/dsh-client-ui-settings`, `@deepseek-ai/dsh-client-locale`)
- **Node built-ins**: `node:child_process`, `node:crypto`, `node:fs`, `node:fs/promises`, `node:http`, `node:net`, `node:os`, `node:path`, `node:timers/promises`

## Local Patches — Model Deck

This plugin ships the upstream subscriptions client with client-side patches.
The patched files are the modular client sources under `lib/client/`; the
prebuilt upstream bundle `lib/client.js` stays byte-for-byte upstream (its
SHA-256 digest above still holds). It is not loaded by Model Deck.

### Patched files

- Model Deck 0.4.0: the bundled host delegates routing rules and usage receipts to the new local `lib/routing.js` module and registers the `model-deck/routing`, `model-deck/set-route` and `model-deck/set-task` routes. Provider transports retain their upstream notices. See `test/routing.test.js`.
- Model Deck 0.4.2: `lib/client/SubscriptionsPage.js` embeds the per-session controls in the original usage tab; `lib/client/SubscriptionsSection.js` places the optional custom API editor below account management. Both tabs retain the upstream navigation and lifecycle.
- `lib/index.js` and `lib/providers/` — local host integration and Codex quota cooldown changes; see `test/codex-quota-cooldown.test.js`. `lib/index.js` also adds per-account Codex `workspaceHint` (SHA-256 prefix of `accountId`, display only), a locally derived `diagnostic.code`, and `workspaces[]` (organization title, role and isDefault with hashed ids) to the account status payload — no network calls, no raw IDs in the added fields (the existing routing key is unchanged), and no claim about which organization the session is bound to. Account labels fall back to a short hint when email is unavailable; the plan display and diagnosis share the same fallback.
- `lib/client/index.js` — removes `settings.section` / `settings.section.icon` registrations and the settings-dialog padding style so subscription management lives solely on the left-sidebar **Subscriptions** main page; registers `sidebar.panellist` unconditionally (ignoring legacy `dsh.subscriptions.sidebarEntry = 'hidden'`); passes `modelDeck: ctx.get('modelDeck')` into `SubscriptionsPage` and `openSubscriptions` (`layout.selectPanel('subscriptions')`) into `SubscriptionUsageBadge`.
- `lib/client/SubscriptionsPage.js` — keyboard-accessible Usage / Accounts tabs; keep panels mounted during OAuth and leave preferences reachable. `SubscriptionsSection.js` folds rows and groups Codex grants by normalized email for display only, retaining grant-specific action keys.
- `lib/client/provider-display-preferences.js` — browser-local unbound card preferences, separate from model visibility. SubscriptionsSection keeps connected, pending and error cards visible; provider visibility help, workspace details and diagnostics use progressive disclosure.
- `lib/client/SubscriptionsSection.js` — renders all five provider cards directly in a responsive grid (login/logout, account & model management, per-provider model visibility switch, live quota, Codex resets, Google OAuth override, device code/manual callback) and renders the inline preferences panel (status-bar quota display, quota percentage display, proxy settings + dialog) when expanded; it also renders per-account Codex workspace hints, diagnostics, per-account quota diagnosis with retry, the known-workspaces list, and the explicit "add another workspace" action that reuses the official OAuth login.
- `lib/client/UsageBadgeDisplaySetting.js` — removes the left-sidebar visibility toggle and dashboard jump button, keeping only status-bar quota display and quota percentage mode.
- `lib/client/usage-badge-preferences.js` — keeps legacy `dsh.subscriptions.sidebarEntry` ignored (`readSidebarEntry` / `useSidebarEntry` always return `'shown'`) so previously hidden users can always see and enter the sidebar Subscriptions page.
- `lib/client/SubscriptionUsageBadge.js` — adds an optional button in the expanded quota dialog header to jump directly to the main Subscriptions page (`openSubscriptions`) and shows the account workspace hint.
- `lib/client/usage-dashboard-styles.js` — adds layout styles for the top-right preferences gear toggle, inline preferences drawer, and responsive provider card grid.
- `lib/client/provider-visibility.js` — **new file**: the switch component
  plus the per-mount store that reads the provider list, applies a toggle and
  keeps a failed read or write retryable. It never calls `fetch` itself.
- `lib/client/locales.js` — adds dictionary keys in `en` and `zh`
  (`modelSelectorVisibility*`, `preferences*`, `openSubscriptionsPage`, `codex*` workspace, diagnostic and quota keys) and
  updates hints from Settings → Subscriptions to the main Subscriptions page.
- `lib/client/codex-workspace.js` — **new file**: Codex workspace helpers — workspace-hint sanitizing, plan and diagnostic copy, quota-error classification with credential redaction, and `normalizeCodexWorkspaces`, which drops raw organization ids and tolerates a missing field.
- `lib/client/ProviderAccountManager.js` — fetches `providerSettings` once in the parent dialog and passes it down (no duplicate request per child), keeps catalog failures isolated per account with an inline retry, and renders the per-account known-workspaces list.
- `lib/client/ProviderModelEditor.js` — receives settings from the parent dialog instead of issuing its own `providerSettings` request.
- `lib/client/provider-settings-styles.js` — adds layout styles for the workspace rows and known-workspaces list, wrapping cleanly on narrow screens.

### Bridge contract

The Model Deck plugin injects the bridge into the upstream client through the
subscription context (`ui/quota-ui.js` → `ctx.get('modelDeck')`):

- `listProviderVisibility()` → `POST /api/model-deck/manage` with
  `action: 'subscription-provider-list'` → `[{ provider, hidden }]`
- `setProviderVisibility(provider, hidden)` → `POST /api/model-deck/manage`
  with `action: 'subscription-provider-visibility'` → `{ provider, hidden }`

### Model Deck 0.8.0 local UI changes

SubscriptionsPage and SubscriptionsSection pass through the optional CodeBuddy
card, use card titles for pointer and keyboard sorting, and show the local
Antigravity connection state. The upstream revision is unchanged.

### Build

`scripts/build.mjs` bundles `vendor/subscriptions/lib/client/index.js` with
esbuild (externals: `react`, `react-dom`, `react/jsx-runtime`,
`@deepseek-ai/dsh-client-ui-primitives`) and embeds that factory into
`client.js`. The modular client is required for the visibility switches.
