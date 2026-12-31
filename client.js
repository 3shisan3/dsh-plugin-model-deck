// Built from ui/main.jsx · Model Deck 0.7.0 MIT-NC (custom non-commercial; bundled subscriptions remain MIT)
window.__ModuleLoader__.load({id: "dsh-plugin-model-deck", factory(require) {
const loadSubscriptions = () => { const module = {exports:{}}; const exports = module.exports;
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// vendor/subscriptions/lib/client/index.js
var index_exports = {};
__export(index_exports, {
  SubscriptionsPage: () => SubscriptionsPage,
  UsageDashboard: () => UsageDashboard,
  UsageDashboardView: () => UsageDashboardView,
  apply: () => apply,
  inject: () => inject
});
module.exports = __toCommonJS(index_exports);

// vendor/subscriptions/lib/client/ImageGenerateToolview.js
var import_jsx_runtime2 = require("react/jsx-runtime");

// ui/primitives.jsx
var primitives_exports = {};
__export(primitives_exports, {
  IconDataOutlineRegular: () => IconDataOutlineRegular,
  IconSparkleRegular: () => IconSparkleRegular,
  Tooltip: () => Tooltip,
  useDismissOnOutsidePointer: () => useDismissOnOutsidePointer
});
var import_react = __toESM(require("react"), 1);
var import_react_dom = require("react-dom");
function useDismissOnOutsidePointer(anchor, open, setOpen, panel) {
  import_react.default.useEffect(() => {
    if (!open) return;
    function outside(event) {
      if (!anchor.current?.contains(event.target) && !panel?.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener("pointerdown", outside, true);
    return () => document.removeEventListener("pointerdown", outside, true);
  }, [anchor, open, setOpen, panel]);
}
function Tooltip({ label, children, maxWidth = 340, portal = true }) {
  const id = import_react.default.useId();
  const anchor = import_react.default.useRef(null);
  const tip = import_react.default.useRef(null);
  const [open, setOpen] = import_react.default.useState(false);
  useDismissOnOutsidePointer(anchor, open, setOpen, tip);
  import_react.default.useLayoutEffect(() => {
    if (!open) return;
    function position() {
      const box = anchor.current.getBoundingClientRect();
      const { width, height } = tip.current.getBoundingClientRect();
      const x = Math.max(8, Math.min(box.left + (box.width - width) / 2, window.innerWidth - width - 8));
      const y = box.bottom + 6 + height > window.innerHeight ? box.top - height - 6 : box.bottom + 6;
      tip.current.style.left = `${x}px`;
      tip.current.style.top = `${Math.max(8, y)}px`;
    }
    function escape(e) {
      if (e.key === "Escape") setOpen(false);
    }
    position();
    window.addEventListener("resize", position);
    window.addEventListener("scroll", position, true);
    document.addEventListener("keydown", escape);
    return () => {
      window.removeEventListener("resize", position);
      window.removeEventListener("scroll", position, true);
      document.removeEventListener("keydown", escape);
    };
  }, [open, label]);
  const help = open && /* @__PURE__ */ import_react.default.createElement("span", { ref: tip, id, role: "tooltip", style: {
    position: "fixed",
    zIndex: 1e4,
    maxWidth: `min(${maxWidth}px, 100vw - 16px)`,
    boxSizing: "border-box",
    padding: "8px 12px",
    fontSize: 13,
    lineHeight: 1.5,
    overflowWrap: "anywhere",
    pointerEvents: "none",
    background: "var(--dsw-alias-bg-base)",
    color: "var(--dsw-alias-label-primary)",
    border: "1px solid var(--dsw-alias-border-l2)",
    borderRadius: 8
  } }, label);
  return /* @__PURE__ */ import_react.default.createElement(import_react.default.Fragment, null, import_react.default.cloneElement(children, {
    ref: anchor,
    "aria-describedby": open ? id : void 0,
    onFocus: () => setOpen(true),
    onBlur: () => setOpen(false),
    onMouseEnter: () => setOpen(true),
    onMouseLeave: () => setOpen(false),
    onClick: () => setOpen(true)
  }), portal && open ? (0, import_react_dom.createPortal)(help, document.body) : help);
}
function IconSparkleRegular(props) {
  return /* @__PURE__ */ import_react.default.createElement("svg", { width: "16", height: "16", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", "aria-hidden": "true", ...props }, /* @__PURE__ */ import_react.default.createElement("path", { d: "M7 2 9 7 14 9 9 11 7 15 5 11 1 9 5 7Z M13 1v5m-2.5-2.5h5" }));
}
function IconDataOutlineRegular(props) {
  return /* @__PURE__ */ import_react.default.createElement("svg", { width: "16", height: "16", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", "aria-hidden": "true", ...props }, /* @__PURE__ */ import_react.default.createElement("path", { d: "M2 9h2v5H2z M7 5h2v9H7z M12 2h2v12h-2z" }));
}

// vendor/subscriptions/lib/client/ImageGallery.js
var import_jsx_runtime = require("react/jsx-runtime");
var import_react2 = require("react");
function singleFit(attachment) {
  const natural = attachment.width / attachment.height;
  const ratio = Math.min(4, Math.max(0.25, natural));
  const box = ratio >= 1 ? { width: 240, height: 240 / ratio } : { width: 240 * ratio, height: 240 };
  const scale = Math.min(1, attachment.width / box.width, attachment.height / box.height);
  return {
    width: Math.max(1, Math.round(box.width * scale)),
    height: Math.max(1, Math.round(box.height * scale)),
    objectPosition: natural < 0.25 ? "center top" : natural > 4 ? "left center" : "center"
  };
}
var styles = {
  gallery: { display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "flex-start" },
  frame: {
    display: "grid",
    placeItems: "center",
    overflow: "hidden",
    padding: 0,
    border: "1px solid var(--dsw-alias-border-l2-darkmode-thin)",
    borderRadius: 8,
    background: "var(--dsw-alias-interactive-bg-hover-solid)",
    cursor: "zoom-in"
  },
  tile: { width: 64, height: 64 },
  img: { width: "100%", height: "100%", objectFit: "cover", display: "block" },
  loading: { fontSize: 12, color: "var(--dsw-alias-label-tertiary)", padding: "0 8px" },
  error: {
    fontSize: 12,
    color: "var(--dsw-alias-state-error-primary)",
    cursor: "pointer",
    border: "1px solid var(--dsw-alias-border-l2-darkmode-thin)",
    borderRadius: 8,
    background: "transparent",
    padding: "6px 10px"
  },
  overlay: {
    position: "fixed",
    inset: 0,
    zIndex: 1e3,
    display: "grid",
    placeItems: "center",
    background: "rgba(0, 0, 0, 0.72)",
    padding: 24
  },
  overlayImg: { maxWidth: "92vw", maxHeight: "92vh", objectFit: "contain", borderRadius: 4 },
  close: {
    position: "absolute",
    top: 12,
    right: 12,
    width: 32,
    height: 32,
    display: "grid",
    placeItems: "center",
    border: "none",
    borderRadius: "50%",
    cursor: "pointer",
    background: "rgba(255, 255, 255, 0.16)",
    color: "#fff",
    fontSize: 16,
    lineHeight: 1
  }
};
function ImageLightbox({ src, alt, labels, onClose }) {
  (0, import_react2.useEffect)(() => {
    const onKey = (event) => {
      if (event.key === "Escape")
        onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);
  return (0, import_jsx_runtime.jsxs)("div", { role: "dialog", "aria-label": labels.dialog, style: styles.overlay, onClick: onClose, children: [(0, import_jsx_runtime.jsx)("img", { src, alt, style: styles.overlayImg, onClick: (event) => {
    event.stopPropagation();
  } }), (0, import_jsx_runtime.jsx)("button", { type: "button", "aria-label": labels.close, style: styles.close, onClick: onClose, children: "×" })] });
}
function MessageImage({ attachment, load, variant, labels }) {
  const [src, setSrc] = (0, import_react2.useState)(null);
  const [error, setError] = (0, import_react2.useState)(false);
  const [open, setOpen] = (0, import_react2.useState)(false);
  const [attempt, setAttempt] = (0, import_react2.useState)(0);
  const retry = (0, import_react2.useCallback)(() => {
    setAttempt((a) => a + 1);
  }, []);
  const close = (0, import_react2.useCallback)(() => {
    setOpen(false);
  }, []);
  const fit = (0, import_react2.useMemo)(() => variant === "single" ? singleFit(attachment) : void 0, [attachment, variant]);
  (0, import_react2.useEffect)(() => {
    let live = true;
    setError(false);
    setSrc(null);
    void load(attachment).then((url) => {
      if (live)
        setSrc(url);
    }).catch(() => {
      if (live)
        setError(true);
    });
    return () => {
      live = false;
    };
  }, [attachment, load, attempt]);
  const label = attachment.name ?? labels.image;
  if (error) {
    return (0, import_jsx_runtime.jsx)("button", { type: "button", style: styles.error, onClick: retry, children: labels.loadFailed });
  }
  const box = fit === void 0 ? styles.tile : { width: fit.width, height: fit.height };
  return (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [(0, import_jsx_runtime.jsx)("button", { type: "button", style: { ...styles.frame, ...box }, title: labels.open, "aria-label": labels.openNamed(label), onClick: () => {
    if (src !== null)
      setOpen(true);
  }, children: src === null ? (0, import_jsx_runtime.jsx)("span", { style: styles.loading, children: labels.loading }) : (0, import_jsx_runtime.jsx)("img", { src, alt: label, style: { ...styles.img, objectPosition: fit?.objectPosition } }) }), open && src !== null && (0, import_jsx_runtime.jsx)(ImageLightbox, { src, alt: label, labels: labels.lightbox, onClose: close })] });
}
function ImageGallery({ images, load, labels }) {
  if (images.length === 0)
    return null;
  const variant = images.length === 1 ? "single" : "tile";
  return (0, import_jsx_runtime.jsx)("div", { style: styles.gallery, children: images.map((image, index) => (0, import_jsx_runtime.jsx)(MessageImage, { attachment: image.attachment, load, variant, labels }, `${image.attachment.attachmentId}:${index}`)) });
}

// vendor/subscriptions/lib/client/host-icons.js
var NoIcon = () => null;
function hostIcon(icons, name) {
  const exports = icons;
  return exports[`Icon${name}Regular`] ?? exports[`Icon${name}16`] ?? NoIcon;
}

// vendor/subscriptions/lib/client/media-arguments.js
var PROMPT_MAX_LENGTH = 60;
function mediaArguments(block) {
  const args = block.args;
  const raw = "kind" in block ? block.call?.argsRaw : "argsRaw" in block ? block.argsRaw : void 0;
  let prompt;
  let references;
  if (args !== void 0) {
    prompt = args.textPrefix("prompt", PROMPT_MAX_LENGTH + 1);
    if (!prompt) {
      for (const key of args.keys()) {
        const candidate = args.textPrefix(key, PROMPT_MAX_LENGTH + 1);
        if (candidate) {
          prompt = candidate;
          break;
        }
      }
    }
    references = args.value("referenceImages");
  } else if (raw !== void 0) {
    try {
      const parsed = JSON.parse(raw);
      if (typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)) {
        const fields = parsed;
        if (typeof fields.prompt === "string" && fields.prompt !== "")
          prompt = fields.prompt;
        else
          prompt = Object.values(fields).find((value) => typeof value === "string" && value !== "");
        references = fields.referenceImages;
      }
    } catch {
    }
  }
  const line = (prompt ?? raw ?? "").split("\n", 1)[0] ?? "";
  return {
    prompt: line.length > PROMPT_MAX_LENGTH ? line.slice(0, PROMPT_MAX_LENGTH) + "…" : line,
    references: Array.isArray(references) ? references.length : 0
  };
}

// vendor/subscriptions/lib/client/usage-cache.js
var caches = /* @__PURE__ */ new WeakMap();
function cache(rpc) {
  let value = caches.get(rpc);
  if (!value) {
    value = { values: /* @__PURE__ */ new Map(), listeners: /* @__PURE__ */ new Set() };
    caches.set(rpc, value);
  }
  return value;
}
function readUsageCache(rpc, key) {
  return cache(rpc).values.get(key);
}
function publishUsage(rpc, key, usage) {
  const state = cache(rpc);
  state.values.set(key, usage);
  for (const listener of state.listeners)
    listener(key, usage);
}
function failUsage(rpc, key) {
  const previous = readUsageCache(rpc, key);
  if (previous)
    publishUsage(rpc, key, { ...previous, stale: true, refreshFailed: true });
}
function subscribeUsage(rpc, listener) {
  cache(rpc).listeners.add(listener);
  return () => {
    cache(rpc).listeners.delete(listener);
  };
}
function retainUsageAccounts(rpc, live) {
  for (const key of cache(rpc).values.keys())
    if (!live.has(key))
      cache(rpc).values.delete(key);
}

// vendor/subscriptions/lib/client/subscriptions-rpc.js
var SUBSCRIPTIONS_AUTH_CHANNEL = "/api";
var SUBSCRIPTIONS_AUTH_PREFIX = "subscriptions-auth.";
var SubscriptionsAuthError = class extends Error {
};
async function callSubscriptionsAuth(rpc, endpoint, payload) {
  const request = payload;
  const usageKey = endpoint === "usage" && request?.provider && request.account ? `${request.provider}:${request.account}` : void 0;
  let result;
  try {
    result = await rpc.call(SUBSCRIPTIONS_AUTH_CHANNEL, `${SUBSCRIPTIONS_AUTH_PREFIX}${endpoint}`, payload);
  } catch (error) {
    if (usageKey)
      failUsage(rpc, usageKey);
    throw new SubscriptionsAuthError(error instanceof Error ? error.message : String(error));
  }
  if (!result.ok) {
    if (usageKey)
      failUsage(rpc, usageKey);
    throw new SubscriptionsAuthError(result.error.message);
  }
  let value = result.value;
  if (usageKey) {
    value = { ...value, receivedAt: Date.now() };
    publishUsage(rpc, usageKey, value);
  }
  if (endpoint === "status") {
    const status = result.value;
    retainUsageAccounts(rpc, new Set(Object.entries(status.providers).flatMap(([provider, state]) => state.accounts.map((account) => `${provider}:${account.key}`))));
  }
  return value;
}

// vendor/subscriptions/lib/client/locales.js
var en = {
  modelSelectorVisibility: "Show in model selector",
  modelSelectorVisibilityHint: "Hidden providers keep their accounts and quota; only their models leave the main model picker.",
  modelSelectorVisibilityOn: "Shown",
  modelSelectorVisibilityOff: "Hidden",
  modelSelectorVisibilityPending: "Saving…",
  modelSelectorVisibilityFailed: "Failed to load the visibility state.",
  modelSelectorVisibilityToggleFailed: "Failed to update the visibility state.",
  modelSelectorVisibilityRetry: "Retry",
  catalogUpdate: "Refresh models",
  catalogUpdating: "Refreshing…",
  catalogReady: "Catalog refreshed",
  catalogEmpty: "No visible models. Check model settings.",
  catalogError: "Catalog unavailable. Retry.",
  accountsManage: "Manage",
  accountsTitle: "Manage {provider}",
  subscriptionDisplayName: "Subscription display name",
  subscriptionDisplayNameHint: "Used in the quota bar and subscription headings. Leave blank for the default.",
  modelDisplayName: "Model display name",
  modelDisplayNameHint: "Leave blank for the original name. Reasoning effort stays separate.",
  displayNameReset: "Restore default",
  codexModelDefaults: "Model defaults",
  codexGlobalContext: "Global local context window (tokens)",
  codexGlobalContextHint: "Optional Codex-wide default for local history and compaction. Model-specific settings take precedence; the account’s reported maximum still applies. Leave blank to use existing model and provider defaults.",
  codexOutputReserve: "Global output reserve (tokens)",
  codexOutputReserveHint: "Optional Codex-wide default reservation for local context budgeting; model-specific settings take precedence. Leave blank for existing defaults. This is not an API response limit.",
  codexContextDefault: "Use model default",
  codexBudgetDefault: "Use existing default: {value}",
  codexBudgetInvalid: "Enter a positive whole number within the safe integer range, or leave blank.",
  claudePromptCacheTtl: "Prompt cache lifetime",
  claudePromptCacheTtlHint: "How long Anthropic keeps the conversation cache after its last use. Cache reads cost the same either way; a one-hour cache write costs 2× base input instead of 1.25×. Applies from the next turn.",
  claudePromptCacheTtlDefault: "Follow config ({ttl})",
  claudePromptCacheTtl5m: "5 minutes",
  claudePromptCacheTtl1h: "1 hour",
  accountsHint: "Choose which accounts serve pooled LLM requests. Pool exclusion applies only to LLM routing, not tools or session-wide isolation.",
  accountsTabs: "Connected accounts",
  scrollProvidersLeft: "Scroll providers left",
  scrollProvidersRight: "Scroll providers right",
  scrollAccountsLeft: "Scroll accounts left",
  scrollAccountsRight: "Scroll accounts right",
  accountsLoading: "Loading accounts…",
  accountsLoadFailed: "Could not load account settings: {message}",
  accountsSaveFailed: "Could not save changes: {message}",
  accountsEmpty: "No connected accounts. Add an account on the provider card first.",
  accountsAlias: "Alias (optional)",
  accountsPoolEnabled: "Include in the LLM account pool",
  accountsIndependent: "Show an independent entry in the model picker",
  accountsIndependentHint: "Independent LLM routes use only this account, with no fallback to another account. This does not isolate tools or the whole session.",
  accountsModels: "Pool model allowlist",
  accountsModelsAll: "All models",
  accountsModelsCount: "{count} selected",
  accountsModelsHint: "Applies only to pooled LLM routing, not independent entries. An empty selection allows no models. Turning off pool participation keeps this selection for later.",
  accountsModelsAutomatic: "Allow all models, including future models",
  accountsNoModels: "No models reported for this account.",
  accountsCatalogUnavailable: "Model discovery is currently unavailable. Saved model selections are preserved.",
  modelsPartialSave: "Some reasoning defaults were saved. Remaining changes are still in the draft; retry to finish.",
  modelsEdit: "Edit model list",
  modelsExpand: "Expand",
  modelsCollapse: "Collapse",
  modelsHint: "Configure model visibility, default reasoning effort, subagent speed, context and tools here; Save changes below submits them together with the account settings. Hidden models remain usable by existing sessions; tool changes apply to new sessions.",
  modelsAutomatic: "Automatically show all models, including new models",
  modelsSelectAll: "Select all",
  modelsSelectNone: "Clear selection",
  modelsContext: "Context (tokens)",
  modelsContextBounds: "Default {default} · Maximum {max}",
  modelsGlobalContextBounds: "Global default {default} · Maximum {max}",
  modelsContextHint: "Leave blank to inherit the global context window, or the model default when unset. The requested window is capped by the account’s advertised maximum; account pools use the smallest member window. This controls local history and compaction, not the API’s capacity.",
  modelsContextWindow: "Context window",
  modelsContextFollow: "Follow provider ({default})",
  modelsContextUnavailableOption: "{value} (not offered now)",
  modelsContextGrokHint: "Tiers come from the provider’s live model catalog and stay capped at the advertised maximum. A larger window raises the local history budget and delays compaction; the provider decides actual capacity and billing. New sessions pick it up right away; existing sessions update on the next message.",
  modelsContextInvalid: "Enter a positive whole number of tokens for {model}.",
  modelsSubagentSpeed: "Subagent default speed",
  modelsSubagentSpeedHint: "Applies to subsequent subagent requests using this model, regardless of the parent model. Main conversations keep their own Speed setting. Fast requires model support.",
  modelsTools: "Provider tools",
  modelsToolsHint: "Changes apply only to sessions created after saving. Existing sessions keep their tools. Shared tools remain available if any supporting provider is enabled.",
  modelsImage: "Image generation",
  modelsVideo: "Video generation",
  modelsSearch: "X search",
  modelsWebSearch: "Web search",
  modelsSave: "Save changes",
  modelsUnavailable: "Currently unavailable",
  nav: "Subscriptions",
  providerTabs: "Subscription providers",
  intro: "Log a subscription provider in or out. Login opens the provider’s authorization page in a new tab; headless setups can paste the callback URL or code instead.",
  unavailable: "Connection unavailable; subscription status cannot be loaded.",
  checking: "Checking…",
  loginInProgress: "Login in progress…",
  notLoggedIn: "Not logged in",
  loggedInCount: "{count} account(s) connected",
  googleOAuthTitle: "Google AI Ultra OAuth",
  googleOAuthNotice: "A built-in Desktop OAuth client is available for sign-in.",
  googleOAuthEdit: "Edit OAuth override",
  googleOAuthOverrideHelp: "Google AI Ultra requires your own approved Desktop OAuth client. Set both fields here, in configuration or in the environment.",
  googleOAuthClientId: "OAuth Client ID",
  googleOAuthClientSecret: "OAuth Client Secret",
  googleOAuthKeepSecret: "Leave blank to keep the saved secret",
  googleOAuthClear: "Clear Settings override",
  googleOAuthConfigured: "OAuth source: {source}",
  googleOAuthSourceSettings: "Settings override",
  googleOAuthSourceConfig: "plugin configuration",
  googleOAuthSourceEnv: "environment variables",
  googleOAuthSourceDefault: "built-in default",
  googlePlans: "Google AI Ultra plans",
  googleTerms: "Gemini API Unpaid Services Terms (18+)",
  googleDisconnect: "Disconnect",
  googleDisconnectConfirm: "Disconnect {account} from {provider}? This revokes access at Google and signs out locally.",
  googleDisconnectWarning: "Signed out locally. Google could not revoke the grant. Remove the connection in your Google Account.",
  googleOAuthSave: "Save credentials",
  googleCallbackHint: "Paste the full callback URL from your browser’s address bar.",
  clientVersion: "CLI {version} · {source}",
  clientVersionNpm: "latest on npm",
  clientVersionLocal: "local CLI",
  clientVersionFallback: "built-in",
  clientVersionConfig: "configured",
  clientVersionHint: "Requests present this CLI version, and newer models may require a recent one. It is the latest release on npm, or the local CLI / built-in version while npm is unreachable. Refreshing the model list checks again.",
  accountExpires: "expires {date}",
  defaultBadge: "Default",
  setDefault: "Set as default",
  addAccount: "Add account",
  addAccountOAuth: "Browser authorization",
  addAccountKeychain: "Import Claude Code",
  addAccountHint: "Browser authorization signs in whichever account the browser currently uses — switch accounts there first (or use an incognito window with the manual code below) to add a different one.",
  login: "Log in",
  cancel: "Cancel",
  logout: "Log out",
  logoutAccountConfirm: "Log out {account} of {provider}?",
  manualSummary: "Browser flow not working? Paste the callback URL or code",
  manualPlaceholder: "Paste the callback URL or code",
  submit: "Submit",
  loginMissingUrl: "login answered without an authorizeUrl",
  deviceCodePrompt: "Enter this code on the GitHub verification page:",
  deviceCodeCopy: "Copy code",
  deviceCodeCopied: "Copied",
  deviceCodeOpenPage: "Open GitHub verification page",
  usageOpen: "Usage",
  usageDialogTitle: "{provider} usage",
  usageAccount: "Account",
  usageAccountLoggedOut: "{account} · Logged out",
  usageKind: "Window",
  usageMonthly: "Monthly",
  usageNotObservedYet: "Not observed yet",
  usagePrevious: "Previous",
  usageNext: "Next",
  usageRange: "{start} – {end}",
  usageRangeOpen: "From {start}",
  usageCurrentWindow: "Current window",
  usageViewLoading: "Loading usage…",
  usageViewFailed: "Could not load usage: {message}",
  usageRetry: "Retry",
  usageTokens: "{count} tokens",
  usageTotalTokens: "Total: {count} tokens",
  usageTokenBuckets: "Input {input} · Output {output} · Cache read {read} · Cache write {write}",
  usageDailyUtc: "By day within this window (UTC)",
  usageReasoningTokens: "{count} reasoning tokens, included in output",
  usageMarkerWindow0TrackingStart: "Window 0: since tracking started, before the first observed quota window",
  usageMarkerWindow0Cleared: "Window 0: since history was cleared, before the first observed quota window",
  usageMarkerWindow0Pending: "Window 0: since tracking started — quota windows not observed yet",
  usageMarkerSinceFirstObserved: "Since the first observed quota window",
  usageMarkerSinceTracking: "Since per-account tracking started",
  usageMarkerSinceCleared: "Since history was cleared",
  usageMarkerEndedEarly: "Ended early",
  usageMarkerEndedEarlyLaterUsage: "May include up to one quota-refresh interval of later usage",
  usageMarkerResetNotReported: "Reset time not reported",
  usageMarkerBoundariesUnknown: "Boundaries not known yet",
  usageEmptyAccount: "No usage recorded for this account yet.",
  usageEmptyNoAccounts: "No usage recorded. Log in to start tracking.",
  usageEmptyCleared: "Usage history for {provider} was cleared on {date}. New usage will appear here.",
  usageEmptyNotObserved: "Quota windows not observed yet. Usage will show once the provider reports a known window.",
  usageNoWindow: "No stored window at this time.",
  usageTotalTitle: "All accounts — before per-account tracking",
  usageTotalNotComputed: "Earlier history not computed yet",
  usageTotalUnavailable: "Earlier history unavailable in this profile",
  usageDataErrors: "Some stored usage could not be read and was skipped: {list}",
  usageClear: "Clear {provider} usage history",
  usageClearTitle: "Clear {provider} usage history?",
  usageClearRemoved: "Removed",
  usageClearRemovedWindows: "Stored usage windows of {count} account(s), {from} – {to}",
  usageClearRemovedEarlier: "Earlier history (before per-account tracking)",
  usageClearNothingStored: "Nothing stored",
  usageClearKept: "Not touched",
  usageClearKeptList: "DSH sessions, accounts and logins, other providers and the live quota",
  usageClearIrreversible: "This cannot be undone.",
  usageClearConfirm: "Clear history",
  usageClearing: "Clearing…",
  usageClearFailed: "Could not clear usage history: {message}",
  usageClearPartial: "History was cleared, but some stored files could not be removed yet; they stay hidden and are removed later: {list}",
  usageNavigation: "Window navigation",
  usageNav: "Usage",
  usageTabSettings: "Settings",
  usageDashboardTitle: "Subscription Usage",
  usageDashboardSubtitle: "Token activity across connected subscription providers and accounts (UTC daily totals).",
  usageDashboardUnavailable: "Connection unavailable; usage dashboard cannot be loaded.",
  usageSettingsHint: "Detailed token trends, calendar heatmap, and active quota cycles live in the usage dashboard; open it with the button below.",
  usageProviderAll: "All",
  usageAccountAll: "All accounts",
  usageRange7d: "7D",
  usageRange30d: "30D",
  usageRange90d: "90D",
  usageRangeAll: "All",
  usageLastUpdated: "Updated {time}",
  usageKpiTotal: "Total tokens",
  usageKpiExact: "{count} exact tokens",
  usageKpiInputOutput: "Input / Output",
  usageKpiCache: "Cache read / write",
  usageKpiCacheHit: "{percent}% cache read share",
  usageKpiActivity: "Active scope",
  usageKpiModelsCount: "{count} models",
  usageKpiDaysCount: "{days} active days",
  usageKpiAccountsCount: "{accounts} accounts",
  usageKpiReasoning: "Incl. {count} reasoning",
  usageKpiInputShort: "In",
  usageKpiOutputShort: "Out",
  usageKpiCacheReadShort: "Read",
  usageKpiCacheWriteShort: "Write",
  usageHeatmapTitle: "Activity heatmap",
  usageHeatmapSubtitle: "Last 26 weeks (UTC) · Click a day to inspect breakdown",
  usageHeatmapLess: "Less",
  usageHeatmapMore: "More",
  usageHeatmapEmptyDay: "No tokens recorded",
  usageHeatmapSelectedDay: "{date} (UTC)",
  usageHeatmapClearDay: "Clear",
  usageHeatmapHint: "Hover or click any day cell to inspect its per-model and per-provider token breakdown.",
  usageHeatmapPeakDay: "Peak day",
  usageHeatmapAvgDay: "Avg / active day",
  usageHeatmapActiveDays: "Active days (26w)",
  usageTrendTitle: "Daily token trend",
  usageTrendSubtitle: "Stacked by token type (UTC)",
  usageTrendEmpty: "No token activity in this time range.",
  usageLegendInput: "Input",
  usageLegendOutput: "Output",
  usageLegendCacheRead: "Cache read",
  usageLegendCacheWrite: "Cache write",
  usageDistributionTitle: "Distribution",
  usageByModel: "By Model",
  usageByProvider: "By Provider",
  usageDistributionEmpty: "No model or provider usage in this range.",
  usageDistributionShowMore: "Show {count} more",
  usageDistributionShowLess: "Show less",
  usageActiveWindowsTitle: "Quota cycles",
  usageActiveWindowsNote: "Bars: cycle token usage (left axis) · Line: quota utilization % (right axis). Separate from deduplicated daily totals above.",
  usageActiveWindowsEmpty: "No quota cycles match this filter yet.",
  usageCyclesFilterCurrent: "Current ({count})",
  usageCyclesFilterHistory: "History ({count})",
  usageCyclesFilterAll: "All ({count})",
  usageCyclesKindAll: "All ({count})",
  usageCyclesKind5h: "5h ({count})",
  usageCyclesKindWeekly: "Weekly ({count})",
  usageCyclesLegendTokens: "Cycle tokens",
  usageCyclesLegendActive: "Active cycle",
  usageCyclesLegendQuota: "Quota used %",
  usageCyclesLegendNa: "Quota % n/a",
  usageCyclesAxisTokens: "Tokens",
  usageCyclesAxisQuota: "Quota %",
  usageCyclesActiveStripLabel: "Active now",
  usageCyclesInspectorHint: "Click any bar or active cycle pill above to pin its full token breakdown, quota bar, and model shares.",
  usageCyclesClearSelection: "Clear",
  usageCycleTokensLabel: "Cycle tokens",
  usageCycleQuotaLabel: "Quota used",
  usageCycleQuotaUsed: "{percent}% used",
  usageCycleQuotaPeak: "Peak {percent}%",
  usageCycleQuotaNa: "Quota % n/a",
  usageCycleResetsIn: "Resets in {time}",
  usageWindowStatusOpen: "Open",
  usageWindowStatusClosed: "Closed",
  usageWindowStatusEndedEarly: "Ended early",
  usageWindowResetAt: "Resets {date}",
  usageEmptyDashboard: "No subscription usage recorded yet.",
  usageEmptyDashboardHint: "Start chatting with a connected Codex, Claude, or Grok model and your token activity will appear here automatically.",
  usageEmptyDashboardCleared: "Usage history was cleared. New token activity will appear here as you use connected subscriptions.",
  usageEmptyFilter: "No usage recorded for this filter.",
  usageEmptyResetFilter: "Show all usage",
  usageClearOpen: "Clear history…",
  usageClearAllProviders: "All providers",
  usageClearScopeLabel: "Provider to clear",
  usageTitle: "Usage",
  usageWeeklyLimit: "Weekly limit",
  usageFiveHourLimit: "5h limit",
  usageRemaining: "{percent}% left",
  usageResetsIn: "Resets in {time}",
  usageRefresh: "Refresh",
  usageLoading: "Loading usage…",
  usageEmpty: "No usage windows reported.",
  usageNoWindows: "No quota windows available.",
  usageError: "Usage lookup failed: {message}",
  usageSession: "5-hour window",
  usageWeekly: "Weekly",
  usageWindow: "Window",
  usageResets: "resets {date}",
  usagePlan: "Plan: {plan}",
  creditsBalance: "Credits: {balance}",
  creditsUnlimited: "Credits: unlimited",
  creditsAvailableUnknown: "Credits available",
  creditsOverage: "Credit spending limit reached",
  resetCreditAvailable: "1 available reset",
  resetCreditsAvailable: "{count} available resets",
  resetCreditsError: "Usage limit resets unavailable: {message}",
  resetUseButton: "Use full reset…",
  resetUseChecking: "Checking…",
  resetUseGuard: "You can use this reset when weekly usage reaches at least 80%.",
  resetUseRestart: "Reset details are missing. Restart DSH, reload this page, then refresh usage.",
  resetUseRefresh: "Refresh usage to verify current limits and reset availability.",
  resetUseReady: "Use this reset — the earliest-expiring credit. Confirmation required.",
  resetUseConfirmTitle: "Confirm full reset",
  resetUseWarning: "This consumes one credit and resets weekly + 5-hour limits. This interface cannot undo it. Confirmation expires in 60 seconds.",
  resetUseAcknowledge: "I understand that one credit will be consumed.",
  resetUseConfirm: "Consume 1 reset",
  resetUseSuccess: "Reset confirmed. Usage refreshed.",
  resetCreditExpires: "Expires {date}",
  resetCreditExpiryUnknown: "Expiry date unavailable",
  modelDefaultsTitle: "Default reasoning effort",
  modelDefaultsHint: "The model picker preselects this level when you switch to the model; models without levels always follow the provider.",
  modelDefaultsFollowProvider: "Follow provider",
  modelDefaultsNoLevels: "{count} model(s) advertise no reasoning levels and always follow the provider.",
  modelDefaultsLoading: "Loading models…",
  modelDefaultsLoadFailed: "Failed to load models: {message}",
  modelDefaultsRetry: "Retry",
  modelDefaultsRefresh: "Refresh model lists (all subscriptions)",
  modelDefaultsSaving: "Saving…",
  modelDefaultsSaveFailedNamed: "Save failed for {model}: {message}",
  modelDefaultsSummary: "{total} model(s) · {configured} overridden",
  modelDefaultsSummaryNone: "{total} model(s) · following the provider",
  modelDefaultsSummaryEmpty: "No model advertises reasoning levels",
  modelDefaultsFilterPlaceholder: "Filter models",
  modelDefaultsFilterEmpty: "No model matches “{query}”.",
  modelDefaultsNoModels: "This provider reports no models.",
  modelDefaultsNoAccount: "No connected accounts. Connect one on the provider card first.",
  modelDefaultsDiscoveryFailed: "Model discovery failed or timed out. Use Refresh to try again.",
  generating: "Generating image…",
  image: "image",
  viewImage: "View image",
  viewImageNamed: "View {name}",
  imageLoading: "Loading…",
  imageLoadFailed: "Retry",
  imagePreview: "Image preview",
  imageClose: "Close",
  generatingVideo: "Generating video…",
  videoLoading: "Loading video…",
  videoLoadFailed: "Video failed to load: {message}",
  quotaDisplay: "Quota percentages",
  quotaUsed: "Used (default)",
  quotaRemaining: "Remaining",
  settingsHelpLabel: "About {setting}",
  quotaDisplayHint: "Applies to the Subscriptions page and the status bar, independently of hiding. Warning colors always indicate high usage.",
  quotaUsedPercent: "{percent}% used",
  quotaRemainingPercent: "{percent}% remaining",
  quotaUnknown: "Unknown quota",
  quotaStale: "Last known usage (stale)",
  quotaRefreshFailed: "Last known usage; refresh unavailable",
  quotaUnsupported: "Quota queries are not supported for this provider.",
  quotaFailedNoData: "Quota refresh failed; no previous quota data is available.",
  quotaReceivedAt: "Response received: {date}; quota update time was not provided. Receiving a response does not confirm fresh quota.",
  quotaUpdateTimeMissing: "Quota update time was not provided.",
  quotaFetchedAt: "Fetched: {date}",
  quotaRetryAt: "Retry allowed after: {date}",
  quotaSignedIn: "{count} signed-in accounts",
  quotaDefaultAccount: "Default account",
  quotaAccountsHint: "Signed-in accounts are not necessarily members of the current model pool. Default does not identify the account serving this session.",
  quotaExpiredWindow: "Reset time passed; awaiting refresh",
  usageBadgeTitle: "Subscription usage",
  usageBadgeDisplay: "Status-bar quota display",
  usageBadgeDisplayRecent: "Current subscription only",
  usageBadgeDisplayHidden: "Hidden",
  usageBadgeDisplayHint: "Saved automatically in this browser. At most one subscription is shown, and only while the session uses a subscription model; a non-subscription model shows nothing instead of the last subscription used here. Hiding does not affect usage details here.",
  usageBadgeDisplaySaveFailed: "Could not save the display preference. Check browser storage permissions.",
  sidebarEntry: "Left sidebar entry",
  sidebarEntryShown: "Shown (default)",
  sidebarEntryHidden: "Hidden",
  sidebarEntryHint: "Saved automatically in this browser. Hiding removes only the sidebar row; Settings → Subscriptions stays available and can still open the dashboard.",
  openUsageDashboard: "Open usage dashboard",
  preferencesToggle: "Preferences",
  preferencesTitle: "Preferences",
  preferencesClose: "Close",
  openSubscriptionsPage: "Open Subscriptions",
  usageBadgeAllCodexExhausted: "All displayed Codex accounts last reported an exhausted subscription window and no remaining credits. The model pool skips those accounts and stops if no candidate remains. Based on cached usage; refresh on the Subscriptions page after adding credits or using a reset card. A failed lookup may delay updates.",
  usageBadgeCodexCreditsFallback: "All displayed Codex accounts have used 100% of an included window. Accounts with remaining credits stay available, and requests spend those credits. Based on cached usage; refresh on the Subscriptions page if this looks stale.",
  usageBadgeCurrent: "current",
  usageBadgeMoreWindows: "More quota windows ({count})",
  speed: "Speed",
  speedStandard: "Standard",
  speedStandardDescription: "Default speed",
  speedFast: "Fast",
  speedFastDescription: "1.5x speed, more usage",
  commandFast: "Switch the Codex speed tier (Standard/Fast)",
  commandFastUnavailable: "The current model has no fast tier; /fast only works on Codex models whose catalog advertises one",
  proxyTitle: "Proxy",
  proxyStatusNone: "Plugin proxy disabled — using DSH network settings.",
  proxyStatusEnabled: "Enabled · {url}",
  proxyStatusError: "Config error: {message}",
  proxyConfigure: "Configure…",
  proxyDialogTitle: "Proxy settings",
  proxyDialogClose: "Close",
  proxyEnabled: "Route subscription requests through a proxy",
  proxyUrl: "Proxy URL",
  proxyUrlPlaceholder: "http://localhost:7890",
  proxyUrlHint: "HTTP or HTTPS proxy only (Clash/mihomo, v2rayN…); socks is not supported.",
  proxyUsername: "Username (optional)",
  proxyUsernamePlaceholder: "Proxy username",
  proxyPassword: "Password",
  proxyPasswordPlaceholder: "Leave blank to keep the saved password",
  proxyClearPassword: "Clear the saved password",
  proxyBypass: "Bypass hosts",
  proxyBypassPlaceholder: "127.0.0.1, localhost, *.example.com",
  proxyBypassHint: "Comma-separated hostnames that skip this plugin proxy and use DSH network settings.",
  proxyTest: "Test",
  proxyTesting: "Testing…",
  proxyTestOk: "OK · HTTP {status} · {ms} ms",
  proxyTestOkDirect: "OK (DSH network settings) · HTTP {status} · {ms} ms",
  proxyTestFail: "Failed: {message}",
  proxySave: "Save",
  proxyCancel: "Cancel",
  proxySaving: "Saving…",
  proxyLoading: "Loading proxy settings…",
  proxyLoadFailed: "Failed to load proxy settings: {message}",
  proxySaved: "Saved — new requests use the updated network settings.",
  proxySaveFailed: "Save failed: {message}",
  proxyNote: "On DSH v0.1.3-alpha.1, prefer the host HTTP_PROXY / HTTPS_PROXY / ALL_PROXY / NO_PROXY settings and leave this plugin proxy disabled. This optional override is retained for older hosts and subscription-only routing. Disabled or bypassed requests use DSH network settings; they are not necessarily direct. Applies to token exchange, model APIs, usage and tools. Browser OAuth follows the browser/system proxy.",
  codexAddWorkspace: "Add another workspace",
  codexAddWorkspaceHint: "Workspaces are selected on the official authorization page; this plugin cannot list workspaces that have not been authorized.",
  codexWorkspaceGuidanceBody: "Workspaces are selected on the official authorization page; this plugin cannot list workspaces that have not been authorized.",
  codexWorkspaceLoginBusyHint: "Complete sign-in on the opened official authorization page. Workspaces are selected on the official authorization page; this plugin cannot list workspaces that have not been authorized.",
  codexSameEmailNotice: "{count} authorized workspaces share an email. Distinguished below by email, plan, workspace hint (when provided), and default status.",
  codexAccountEmail: "Email: {email}",
  codexAccountEmailMissing: "Email: Not provided",
  codexAccountPlan: "Plan: {plan}",
  codexAccountPlanUnknown: "Plan: Not reported",
  codexAccountDefault: "Default account",
  codexAccountNonDefault: "Non-default",
  codexWorkspaceTag: "WS #{hint}",
  codexWorkspaceTagAria: "Workspace short ID {hint} (display only)",
  codexPlanTag: "Plan: {plan}",
  codexDiagnosticReady: "Ready: this is the default account with a locally valid authorization.",
  codexDiagnosticNotDefault: "Not the default account. Click “Set as default” to prioritize it (not exclusive).",
  codexDiagnosticPlanFree: "The provider reports this account’s current plan as {plan}; to use another workspace, authorize that workspace separately.",
  codexDiagnosticAuthExpired: "Local records show this account’s authorization has expired. Sign in again to restore it; other accounts are unaffected.",
  codexDiagnosticUnknownState: "Not enough local information to determine this account’s status; other accounts are unaffected.",
  codexDiagnosticReadFailed: "Failed to read this account’s status. Other accounts are unaffected; click Retry to try again.",
  codexDiagnosticReadFailedDetail: "Failed to read this account’s status ({detail}). Other accounts are unaffected; click Retry to try again.",
  codexDiagnosticUsageFailed: "Failed to read usage for this account. Other accounts are unaffected; click Retry to try again.",
  codexDiagnosticCatalogUnavailable: "Model discovery failed for this account. Other accounts are unaffected; click Retry to try again.",
  codexDiagnosticOther: "Status note: {code}",
  codexDiagnosticOtherDetail: "Status note ({code}): {detail}",
  codexSetDefaultFailed: "Could not set default account: {message}",
  codexStatusRetry: "Retry",
  codexDiagToggle: "Quota diagnostics",
  codexDiagRefresh: "Refresh diagnostics",
  codexDiagRefreshing: "Checking…",
  codexDiagStatusLabel: "Category",
  codexDiagCategoryAuth: "Auth",
  codexDiagCategoryPermission: "Permission",
  codexDiagCategoryQuota: "Quota",
  codexDiagCategoryUnknown: "Unknown",
  codexDiagCategoryOk: "Quota read",
  codexDiagCategoryLoading: "Checking",
  codexDiagSummaryAuth: "Authorization expired, revoked, or invalid. Re-authorize this workspace via official OAuth.",
  codexDiagSummaryPermission: "This lookup returned a permission error from the provider. Verify the authorized workspace on the official page.",
  codexDiagSummaryQuotaError: "Rate limit or quota restriction reported during lookup. Wait for reset or refresh later.",
  codexDiagSummaryQuotaExhausted: "An included quota window is at 100% with no spendable credits reported.",
  codexDiagSummaryQuotaCredits: "An included quota window is at 100%; spendable credits are reported for fallback.",
  codexDiagSummaryUnknown: "Unable to determine the cause from quota lookup alone (network, service error, or incomplete response). Refresh later to re-check.",
  codexDiagSummaryUnknownEmpty: "Quota endpoint returned no windows; cannot determine quota or inference availability.",
  codexDiagSummaryOk: "Quota snapshot fetched for this account.",
  codexDiagSummaryLoading: "Checking quota snapshot for this account…",
  codexDiagInferenceDisclaimer: "A successful quota lookup does not guarantee model inference availability; the provider decides at request time.",
  codexDiagDetailLabel: "Detail (redacted)",
  codexDiagNotChecked: "Not refreshed in this dialog yet. Click Refresh diagnostics to inspect this account.",
  codexManagerWorkspaceMeta: "Account & workspace info",
  codexManagerWorkspaceDisplayOnly: "Workspace hint is display-only; routing keeps the original account key.",
  codexKnownWorkspacesTitle: "Known workspaces",
  codexKnownWorkspacesNote: "Display only; cannot determine which workspace this session is bound to.",
  codexKnownWorkspaceUntitled: "Unnamed workspace",
  codexKnownWorkspaceRole: "Role: {role}",
  codexKnownWorkspaceDefault: "Default",
  codexKnownWorkspaceNonDefault: "Non-default",
  codexKnownWorkspacesCount: "Known workspaces ({count})",
  codexWorkspaceGuideSummary: "Workspace & authorization note",
  codexSameEmailSummary: "{count} workspaces share an email",
  codexDefaultPriorityNote: "Setting a default account sets routing priority, not exclusive binding; other enabled pooled accounts remain available.",
  googleOAuthDetailsSummary: "OAuth client & override",
  displayManage: "Manage display",
  displayManageTitle: "Provider card display",
  displayManageHint: "Saved in this browser only; independent of model selector visibility switches.",
  displayShowAll: "Show all",
  displayResetAuto: "Reset to auto",
  displayMoreProviders: "More providers ({count})",
  displayShowCard: "Show card",
  displayHideCard: "Hide",
  displayHideCardTitle: "Hide this unbound card from the main grid (restore anytime in Manage display)",
  displayConnectedSummary: "{count} connected",
  displayAllUnboundSummary: "No connected accounts",
  displayLockedConnected: "Connected",
  displayLockedBusy: "Signing in",
  displayLockedError: "Error",
  displayVisibleState: "Shown",
  displayHiddenState: "Hidden",
  displayStorageFallback: "Browser storage is unavailable; display preferences apply to this session only.",
  emptyStateTitle: "Connect a subscription account",
  emptyStateBody: "Sign in directly below to get started. Once connected, bound providers are shown first automatically.",
  pageTabsLabel: "Subscriptions views",
  pageTabUsage: "Usage dashboard",
  pageTabAccounts: "Account management",
  codexGroupAuthCount: "{count} authorizations",
  accountSummaryNoEmail: "No email",
  accountSummaryAuthExpired: "Auth expired",
  accountSummaryAuthError: "Auth error",
  accountSummaryPermissionError: "Permission error",
  accountSummaryQuotaLimit: "Quota limit",
  accountSummaryQuotaExhausted: "Quota exhausted",
  accountSummaryUsageError: "Usage error",
  accountSummaryReadFailed: "Read failed",
  accountSummaryRefreshFailed: "Refresh failed",
  accountSummaryCatalogUnavailable: "Catalog unavailable",
  accountSummaryUnknown: "Status unknown",
  accountSummaryAnomalyMore: "{label} (+{more})"
};
var zh = {
  modelSelectorVisibility: "在模型选择器中显示",
  modelSelectorVisibilityHint: "隐藏后仍保留账号与额度，仅该服务商的模型不再出现在主模型选择器。",
  modelSelectorVisibilityOn: "显示中",
  modelSelectorVisibilityOff: "已隐藏",
  modelSelectorVisibilityPending: "保存中…",
  modelSelectorVisibilityFailed: "读取显示状态失败。",
  modelSelectorVisibilityToggleFailed: "更新显示状态失败。",
  modelSelectorVisibilityRetry: "重试",
  catalogUpdate: "刷新模型",
  catalogUpdating: "刷新中…",
  catalogReady: "已刷新模型目录",
  catalogEmpty: "暂无可见模型，请检查模型设置。",
  catalogError: "暂时无法读取目录，请重试。",
  accountsManage: "管理",
  accountsTitle: "管理 {provider}",
  subscriptionDisplayName: "订阅显示名",
  subscriptionDisplayNameHint: "用于底部额度栏与订阅标题，留空使用默认名称。",
  modelDisplayName: "模型显示名",
  modelDisplayNameHint: "留空使用原名，推理档位仍单独显示。",
  displayNameReset: "恢复默认",
  codexModelDefaults: "模型默认设置",
  codexGlobalContext: "全局本地上下文窗口（token）",
  codexGlobalContextHint: "可选的 Codex 全局默认值，控制本地历史和压缩。模型专属设置优先，仍受账号报告的最大值限制。留空使用现有模型和服务商默认值。",
  codexOutputReserve: "全局输出预留（token）",
  codexOutputReserveHint: "可选的 Codex 全局默认值，用于本地上下文预算中的输出预留；模型专属设置优先。留空使用现有默认值。这不是 API 响应长度限制。",
  codexContextDefault: "使用模型默认值",
  codexBudgetDefault: "使用现有默认值：{value}",
  codexBudgetInvalid: "请输入安全整数范围内的正整数，或留空。",
  claudePromptCacheTtl: "提示缓存有效期",
  claudePromptCacheTtlHint: "Anthropic 在最后一次使用后保留对话缓存的时长。两种时长的缓存读取价格相同；1 小时的缓存写入按基础输入价的 2 倍计费（5 分钟为 1.25 倍）。保存后从下一轮对话生效。",
  claudePromptCacheTtlDefault: "跟随配置（{ttl}）",
  claudePromptCacheTtl5m: "5 分钟",
  claudePromptCacheTtl1h: "1 小时",
  accountsHint: "选择参与账号池 LLM 请求的账号。退出账号池仅影响 LLM 路由，不影响工具，也不代表整个会话隔离。",
  accountsTabs: "已连接账号",
  scrollProvidersLeft: "向左滚动服务商",
  scrollProvidersRight: "向右滚动服务商",
  scrollAccountsLeft: "向左滚动账号",
  scrollAccountsRight: "向右滚动账号",
  accountsLoading: "加载账号中…",
  accountsLoadFailed: "账号设置加载失败：{message}",
  accountsSaveFailed: "保存失败：{message}",
  accountsEmpty: "暂无已连接账号，请先在服务商卡片中添加账号。",
  accountsAlias: "别名（可选）",
  accountsPoolEnabled: "参与 LLM 账号池",
  accountsIndependent: "在模型选择器中显示独立入口",
  accountsIndependentHint: "独立 LLM 路由仅使用此账号，失败时不会回退到其他账号。这不代表工具或整个会话的隔离。",
  accountsModels: "账号池模型白名单",
  accountsModelsAll: "全部模型",
  accountsModelsCount: "已选 {count} 个",
  accountsModelsHint: "仅影响账号池 LLM 路由，不限制独立入口。清空选择表示不允许任何模型。关闭参与账号池后仍保留此选择。",
  accountsModelsAutomatic: "允许全部模型（包含以后新增的模型）",
  accountsNoModels: "此账号暂未返回模型。",
  accountsCatalogUnavailable: "暂时无法获取模型目录，已保存的模型选择会被保留。",
  modelsPartialSave: "部分推理档已保存，其余更改仍保留在草稿中，请重试完成保存。",
  modelsEdit: "编辑模型列表",
  modelsExpand: "展开",
  modelsCollapse: "收起",
  modelsHint: "在此配置模型显示、默认推理档、子代理速度、上下文与工具，底部的「保存更改」会连同账号设置一起提交。隐藏模型不影响已有会话；工具开关对新建会话生效。",
  modelsAutomatic: "自动显示全部模型（包含以后新增的模型）",
  modelsSelectAll: "全选",
  modelsSelectNone: "清空选择",
  modelsContext: "上下文（token）",
  modelsContextBounds: "默认 {default} · 最大 {max}",
  modelsGlobalContextBounds: "全局默认 {default} · 最大 {max}",
  modelsContextHint: "留空时继承全局上下文窗口；若未设置全局值，则使用模型默认值。配置值按账号返回的最大窗口限制；账号池取各成员的最小窗口。此设置控制本地历史保留和压缩时机，不会扩大 API 本身的容量。",
  modelsContextWindow: "上下文窗口",
  modelsContextFollow: "跟随服务商（{default}）",
  modelsContextUnavailableOption: "{value}（当前目录未提供）",
  modelsContextGrokHint: "可选档位来自服务商的实时模型目录，实际值不会超过目录公布的最大窗口。调大窗口只会增加本地历史预算、推迟压缩；真实容量与计费由服务商决定。新建会话会立即生效；已有会话会在下一条消息更新上下文预算。",
  modelsContextInvalid: "请为 {model} 输入正整数 token 数。",
  modelsSubagentSpeed: "子代理默认速度",
  modelsSubagentSpeedHint: "对使用此模型的子代理后续请求生效，与父会话模型无关。主会话仍使用自己的速度设置；快速档仅在模型支持时生效。",
  modelsTools: "Provider 工具",
  modelsToolsHint: "仅对保存后新建的会话生效，已有会话保留原工具。任一支持的服务商启用共享工具时，该工具仍会显示。",
  modelsImage: "图片生成",
  modelsVideo: "视频生成",
  modelsSearch: "X 搜索",
  modelsWebSearch: "网页搜索",
  modelsSave: "保存更改",
  modelsUnavailable: "当前不可用",
  nav: "订阅",
  providerTabs: "订阅服务商",
  intro: "在此登录或退出订阅服务商。点击登录会在新标签页打开服务商的授权页面；无浏览器环境可改为粘贴回调 URL 或授权码。",
  unavailable: "连接不可用，无法加载订阅状态。",
  checking: "查询中…",
  loginInProgress: "登录中…",
  notLoggedIn: "未登录",
  loggedInCount: "已连接 {count} 个账号",
  googleOAuthTitle: "Google AI Ultra OAuth",
  googleOAuthNotice: "可使用内置桌面应用 OAuth 客户端直接登录。",
  googleOAuthEdit: "编辑 OAuth 覆盖设置",
  googleOAuthOverrideHelp: "登录 Google AI Ultra 需要自己的桌面 OAuth 客户端。也可在配置或环境变量中提供客户端 ID 与密钥。",
  googleOAuthClientId: "OAuth 客户端 ID",
  googleOAuthClientSecret: "OAuth 客户端密钥",
  googleOAuthKeepSecret: "留空以保留已保存的密钥",
  googleOAuthClear: "清除 OAuth 覆盖设置",
  googleOAuthConfigured: "OAuth 来源：{source}",
  googleOAuthSourceSettings: "界面设置",
  googleOAuthSourceConfig: "插件配置",
  googleOAuthSourceEnv: "环境变量",
  googleOAuthSourceDefault: "内置默认客户端",
  googlePlans: "Google AI Ultra 套餐",
  googleTerms: "Gemini API 免费服务条款（18 岁及以上）",
  googleDisconnect: "断开连接",
  googleDisconnectConfirm: "要断开 {account} 与 {provider} 的连接吗？此操作会撤销 Google 授权并在本地退出登录。",
  googleDisconnectWarning: "已在本地退出登录。Google 未能撤销授权，请前往 Google 账号移除此连接。",
  googleOAuthSave: "保存凭据",
  googleCallbackHint: "请粘贴浏览器地址栏中的完整回调 URL。",
  clientVersion: "CLI {version} · {source}",
  clientVersionNpm: "npm 最新",
  clientVersionLocal: "本机 CLI",
  clientVersionFallback: "内置版本",
  clientVersionConfig: "手动配置",
  clientVersionHint: "请求以这个 CLI 版本号发出，新模型可能要求较新的版本。默认使用 npm 上的最新版本；npm 无法访问时使用本机 CLI 或内置版本。刷新模型列表会重新检查。",
  accountExpires: "过期时间 {date}",
  defaultBadge: "默认",
  setDefault: "设为默认",
  addAccount: "添加账号",
  addAccountOAuth: "浏览器授权",
  addAccountKeychain: "导入 Claude Code",
  addAccountHint: "浏览器授权以浏览器当前登录的账号为准；要添加不同账号，请先在浏览器里切换账号，或用无痕窗口走下方手动授权码。",
  login: "登录",
  cancel: "取消",
  logout: "退出登录",
  logoutAccountConfirm: "确定退出 {provider} 的账号 {account} 吗？",
  manualSummary: "浏览器流程无法完成？粘贴回调 URL 或授权码",
  manualPlaceholder: "粘贴回调 URL 或授权码",
  submit: "提交",
  loginMissingUrl: "login 响应缺少 authorizeUrl",
  deviceCodePrompt: "在 GitHub 验证页面输入此验证码：",
  deviceCodeCopy: "复制验证码",
  deviceCodeCopied: "已复制",
  deviceCodeOpenPage: "打开 GitHub 验证页面",
  usageOpen: "用量",
  usageDialogTitle: "{provider} 用量",
  usageAccount: "账号",
  usageAccountLoggedOut: "{account} · 已退出登录",
  usageKind: "窗口",
  usageMonthly: "每月",
  usageNotObservedYet: "尚未观察到",
  usagePrevious: "上一个",
  usageNext: "下一个",
  usageRange: "{start} – {end}",
  usageRangeOpen: "自 {start} 起",
  usageCurrentWindow: "当前窗口",
  usageViewLoading: "正在加载用量…",
  usageViewFailed: "无法加载用量：{message}",
  usageRetry: "重试",
  usageTokens: "{count} 个 token",
  usageTotalTokens: "合计：{count} 个 token",
  usageTokenBuckets: "输入 {input} · 输出 {output} · 缓存读取 {read} · 缓存写入 {write}",
  usageDailyUtc: "此窗口内按日统计（UTC）",
  usageReasoningTokens: "其中 {count} 个推理 token，已含在输出中",
  usageMarkerWindow0TrackingStart: "窗口 0：自开始追踪起，至首次观察到额度窗口前",
  usageMarkerWindow0Cleared: "窗口 0：自清空历史起，至首次观察到额度窗口前",
  usageMarkerWindow0Pending: "窗口 0：自开始追踪起 — 尚未观察到额度窗口",
  usageMarkerSinceFirstObserved: "自首次观察到额度窗口起",
  usageMarkerSinceTracking: "自开始按账号追踪起",
  usageMarkerSinceCleared: "自清空历史起",
  usageMarkerEndedEarly: "提前结束",
  usageMarkerEndedEarlyLaterUsage: "可能包含最多一个额度刷新间隔内的后续用量",
  usageMarkerResetNotReported: "未报告重置时间",
  usageMarkerBoundariesUnknown: "窗口边界暂未知",
  usageEmptyAccount: "此账号尚无用量记录。",
  usageEmptyNoAccounts: "尚无用量记录。登录后开始追踪。",
  usageEmptyCleared: "{provider} 的用量历史已于 {date} 清空。新的用量将显示在这里。",
  usageEmptyNotObserved: "尚未观察到额度窗口。服务商报告已知窗口后将显示用量。",
  usageNoWindow: "此时间没有已保存的窗口。",
  usageTotalTitle: "所有账号 — 按账号追踪之前",
  usageTotalNotComputed: "更早的历史尚未计算",
  usageTotalUnavailable: "此配置无法获取更早的历史",
  usageDataErrors: "部分已保存的用量无法读取，已跳过：{list}",
  usageClear: "清空 {provider} 用量历史",
  usageClearTitle: "清空 {provider} 用量历史？",
  usageClearRemoved: "将删除",
  usageClearRemovedWindows: "{count} 个账号已保存的用量窗口，{from} – {to}",
  usageClearRemovedEarlier: "更早的历史（按账号追踪之前）",
  usageClearNothingStored: "没有已保存的数据",
  usageClearKept: "不受影响",
  usageClearKeptList: "DSH 会话、账号与登录、其他服务商以及实时额度",
  usageClearIrreversible: "此操作无法撤销。",
  usageClearConfirm: "清空历史",
  usageClearing: "正在清空…",
  usageClearFailed: "无法清空用量历史：{message}",
  usageClearPartial: "历史已清空，但部分已保存的文件暂时无法删除；它们不会再显示，之后会被删除：{list}",
  usageNavigation: "窗口导航",
  usageNav: "用量",
  usageTabSettings: "设置",
  usageDashboardTitle: "订阅用量",
  usageDashboardSubtitle: "跨订阅服务商与账号的 Token 消耗概览（按 UTC 日期统计）。",
  usageDashboardUnavailable: "连接不可用，无法加载用量仪表盘。",
  usageSettingsHint: "完整的 Token 趋势、日历热力图与活跃额度周期在用量看板中查看；可用下方按钮直接进入。",
  usageProviderAll: "全部",
  usageAccountAll: "全部账号",
  usageRange7d: "7 天",
  usageRange30d: "30 天",
  usageRange90d: "90 天",
  usageRangeAll: "全部",
  usageLastUpdated: "更新于 {time}",
  usageKpiTotal: "总 Token",
  usageKpiExact: "精确 {count} tokens",
  usageKpiInputOutput: "输入 / 输出",
  usageKpiCache: "缓存读取 / 写入",
  usageKpiCacheHit: "缓存读取占比 {percent}%",
  usageKpiActivity: "活跃范围",
  usageKpiModelsCount: "{count} 个模型",
  usageKpiDaysCount: "{days} 个活跃日",
  usageKpiAccountsCount: "{accounts} 个账号",
  usageKpiReasoning: "含 {count} 推理",
  usageKpiInputShort: "输入",
  usageKpiOutputShort: "输出",
  usageKpiCacheReadShort: "读取",
  usageKpiCacheWriteShort: "写入",
  usageHeatmapTitle: "活跃热力图",
  usageHeatmapSubtitle: "近 26 周（UTC）· 点击日期查看当日明细",
  usageHeatmapLess: "少",
  usageHeatmapMore: "多",
  usageHeatmapEmptyDay: "无用量记录",
  usageHeatmapSelectedDay: "{date}（UTC）",
  usageHeatmapClearDay: "清除选中",
  usageHeatmapHint: "悬停或点击任意日期方块，查看当日按模型与服务商拆分的 Token 明细。",
  usageHeatmapPeakDay: "峰值单日",
  usageHeatmapAvgDay: "活跃日均",
  usageHeatmapActiveDays: "活跃天数（26 周）",
  usageTrendTitle: "每日 Token 趋势",
  usageTrendSubtitle: "按 Token 类型堆叠（UTC）",
  usageTrendEmpty: "当前时间范围内暂无用量数据。",
  usageLegendInput: "输入",
  usageLegendOutput: "输出",
  usageLegendCacheRead: "缓存读取",
  usageLegendCacheWrite: "缓存写入",
  usageDistributionTitle: "用量分布",
  usageByModel: "按模型",
  usageByProvider: "按服务商",
  usageDistributionEmpty: "当前筛选范围内暂无模型或服务商用量。",
  usageDistributionShowMore: "展开其余 {count} 项",
  usageDistributionShowLess: "收起",
  usageActiveWindowsTitle: "额度周期统计",
  usageActiveWindowsNote: "柱状：周期 Token 用量（左轴）· 折线：额度消耗百分比（右轴）。与上方去重后的按日总计相互独立。",
  usageActiveWindowsEmpty: "当前筛选条件下暂无额度周期记录。",
  usageCyclesFilterCurrent: "当前周期（{count}）",
  usageCyclesFilterHistory: "历史周期（{count}）",
  usageCyclesFilterAll: "全部周期（{count}）",
  usageCyclesKindAll: "全部（{count}）",
  usageCyclesKind5h: "5 小时（{count}）",
  usageCyclesKindWeekly: "每周（{count}）",
  usageCyclesLegendTokens: "周期 Token 用量",
  usageCyclesLegendActive: "当前进行中",
  usageCyclesLegendQuota: "额度消耗 %",
  usageCyclesLegendNa: "未采集 %",
  usageCyclesAxisTokens: "Token 用量",
  usageCyclesAxisQuota: "额度 %",
  usageCyclesActiveStripLabel: "进行中",
  usageCyclesInspectorHint: "点击任意周期柱状条或上方进行中胶囊，固定查看该周期的完整模型占比与额度详情。",
  usageCyclesClearSelection: "清除选中",
  usageCycleTokensLabel: "本周期用量",
  usageCycleQuotaLabel: "额度消耗",
  usageCycleQuotaUsed: "已用 {percent}%",
  usageCycleQuotaPeak: "峰值 {percent}%",
  usageCycleQuotaNa: "未采集额度占比",
  usageCycleResetsIn: "{time} 后重置",
  usageWindowStatusOpen: "进行中",
  usageWindowStatusClosed: "已结束",
  usageWindowStatusEndedEarly: "提前结束",
  usageWindowResetAt: "{date} 重置",
  usageEmptyDashboard: "尚无订阅用量记录。",
  usageEmptyDashboardHint: "使用已连接的 Codex、Claude 或 Grok 模型开始对话后，Token 消耗将自动在此统计。",
  usageEmptyDashboardCleared: "用量历史已清空。继续使用已连接的订阅模型后，新的用量将自动显示在此处。",
  usageEmptyFilter: "当前筛选条件下暂无用量记录。",
  usageEmptyResetFilter: "查看全部用量",
  usageClearOpen: "清空历史…",
  usageClearAllProviders: "全部服务商",
  usageClearScopeLabel: "清空范围",
  usageTitle: "用量",
  usageWeeklyLimit: "每周限额",
  usageFiveHourLimit: "5 小时限额",
  usageRemaining: "剩余 {percent}%",
  usageResetsIn: "{time} 后重置",
  usageRefresh: "刷新",
  usageLoading: "用量加载中…",
  usageEmpty: "服务商未返回任何用量窗口。",
  usageNoWindows: "暂无可显示的额度窗口。",
  usageError: "用量查询失败：{message}",
  usageSession: "5 小时窗口",
  usageWeekly: "每周",
  usageWindow: "窗口",
  usageResets: "{date} 重置",
  usagePlan: "计划：{plan}",
  creditsBalance: "剩余 credits：{balance}",
  creditsUnlimited: "credits：无限制",
  creditsAvailableUnknown: "仍有可用 credits",
  creditsOverage: "credits 消费已达上限",
  resetCreditAvailable: "可用 1 次重置",
  resetCreditsAvailable: "可用 {count} 次重置",
  resetCreditsError: "用量限制重置查询失败：{message}",
  resetUseButton: "使用完整重置…",
  resetUseChecking: "正在检查…",
  resetUseGuard: "每周用量达到 80% 后才可使用此重置。",
  resetUseRestart: "缺少重置详情。请重启 DSH、重新加载页面并刷新用量。",
  resetUseRefresh: "请刷新用量以验证当前限制和重置可用性。",
  resetUseReady: "使用此最早到期的重置额度，操作前需要确认。",
  resetUseConfirmTitle: "确认完整重置",
  resetUseWarning: "将消耗一次额度并重置每周和 5 小时限制，无法撤销。确认将在 60 秒后过期。",
  resetUseAcknowledge: "我理解将消耗一次额度。",
  resetUseConfirm: "消耗一次重置",
  resetUseSuccess: "重置已确认，用量已刷新。",
  resetCreditExpires: "{date} 到期",
  resetCreditExpiryUnknown: "到期时间不可用",
  modelDefaultsTitle: "默认推理档",
  modelDefaultsHint: "切换到该模型时，模型选择器会预选此档位；没有推理档的模型始终跟随服务商默认。",
  modelDefaultsFollowProvider: "跟随服务商",
  modelDefaultsNoLevels: "{count} 个模型未声明推理档，始终跟随服务商默认。",
  modelDefaultsLoading: "加载模型中…",
  modelDefaultsLoadFailed: "模型加载失败：{message}",
  modelDefaultsRetry: "重试",
  modelDefaultsRefresh: "刷新模型列表（全部订阅）",
  modelDefaultsSaving: "保存中…",
  modelDefaultsSaveFailedNamed: "{model} 保存失败：{message}",
  modelDefaultsSummary: "{total} 个模型 · {configured} 个已覆盖",
  modelDefaultsSummaryNone: "{total} 个模型 · 全部跟随服务商",
  modelDefaultsSummaryEmpty: "没有模型声明推理档",
  modelDefaultsFilterPlaceholder: "筛选模型",
  modelDefaultsFilterEmpty: "没有匹配「{query}」的模型。",
  modelDefaultsNoModels: "这个服务商没有报告任何模型。",
  modelDefaultsNoAccount: "还没有连接账号。请先在卡片上连接一个账号。",
  modelDefaultsDiscoveryFailed: "模型列表发现失败或超时。可以点「刷新」重试。",
  generating: "正在生成图片…",
  image: "图片",
  viewImage: "查看图片",
  viewImageNamed: "查看 {name}",
  imageLoading: "加载中…",
  imageLoadFailed: "重试",
  imagePreview: "图片预览",
  imageClose: "关闭",
  generatingVideo: "正在生成视频…",
  videoLoading: "视频加载中…",
  videoLoadFailed: "视频加载失败：{message}",
  quotaDisplay: "额度百分比",
  quotaUsed: "已用（默认）",
  quotaRemaining: "剩余",
  settingsHelpLabel: "关于{setting}",
  quotaDisplayHint: "应用于订阅页和状态栏，与隐藏选项独立。告警颜色始终表示用量偏高。",
  quotaUsedPercent: "已用 {percent}%",
  quotaRemainingPercent: "剩余 {percent}%",
  quotaUnknown: "额度未知",
  quotaStale: "最后已知额度（已过期）",
  quotaRefreshFailed: "最后已知额度；刷新暂不可用",
  quotaUnsupported: "此服务商不支持额度查询。",
  quotaFailedNoData: "额度刷新失败，暂无历史额度数据。",
  quotaReceivedAt: "收到响应：{date}；未提供额度更新时间。收到响应不代表额度已刷新。",
  quotaUpdateTimeMissing: "未提供额度更新时间。",
  quotaFetchedAt: "获取时间：{date}",
  quotaRetryAt: "可重试时间：{date}",
  quotaSignedIn: "{count} 个已登录账号",
  quotaDefaultAccount: "默认账号",
  quotaAccountsHint: "已登录账号不一定属于当前模型的账号池。默认账号不代表本会话实际服务账号。",
  quotaExpiredWindow: "重置时间已过，等待刷新",
  usageBadgeTitle: "订阅用量",
  usageBadgeDisplay: "状态栏额度显示",
  usageBadgeDisplayRecent: "仅显示当前订阅",
  usageBadgeDisplayHidden: "不显示",
  usageBadgeDisplayHint: "自动保存到当前浏览器。状态栏最多显示一家，且仅当会话使用订阅模型时显示；切到非订阅模型即隐藏，不保留上一次的订阅。关闭不影响本页的额度详情。",
  usageBadgeDisplaySaveFailed: "显示设置保存失败，请检查浏览器存储权限。",
  sidebarEntry: "左侧边栏入口",
  sidebarEntryShown: "显示（默认）",
  sidebarEntryHidden: "不显示",
  sidebarEntryHint: "自动保存到当前浏览器。关闭后只隐藏侧边栏那一行；设置 → 订阅 仍然保留，可随时从本页打开用量看板。",
  openUsageDashboard: "打开用量看板",
  preferencesToggle: "偏好设置",
  preferencesTitle: "偏好设置",
  preferencesClose: "收起",
  openSubscriptionsPage: "打开订阅",
  usageBadgeAllCodexExhausted: "当前显示的 Codex 账号订阅窗口均已耗尽，且没有剩余 credits。模型账号池会跳过这些账号，没有剩余候选时停止请求。此提示基于缓存用量；补充 credits 或使用重置卡后，请在左侧「订阅」页面中刷新对应账号，查询失败时更新可能延迟。",
  usageBadgeCodexCreditsFallback: "当前显示的 Codex 账号订阅窗口均已用完（100%）。仍有剩余 credits 的账号会继续使用，请求将消耗这些 credits。此提示基于缓存用量；如与实际不符，请在左侧「订阅」页面中刷新。",
  usageBadgeCurrent: "当前",
  usageBadgeMoreWindows: "更多配额窗口（{count}）",
  speed: "速度",
  speedStandard: "标准",
  speedStandardDescription: "默认速度",
  speedFast: "快速",
  speedFastDescription: "约 1.5 倍速度，消耗更多用量",
  commandFast: "切换 Codex 速度档（标准/快速）",
  commandFastUnavailable: "当前模型不支持快速档；/fast 仅对目录声明了 fast tier 的 Codex 模型可用",
  proxyTitle: "代理",
  proxyStatusNone: "插件代理未启用 —— 使用 DSH 网络设置。",
  proxyStatusEnabled: "已启用 · {url}",
  proxyStatusError: "配置错误：{message}",
  proxyConfigure: "配置…",
  proxyDialogTitle: "代理设置",
  proxyDialogClose: "关闭",
  proxyEnabled: "让订阅相关请求走代理",
  proxyUrl: "代理地址",
  proxyUrlPlaceholder: "http://localhost:7890",
  proxyUrlHint: "仅支持 HTTP/HTTPS 代理（Clash/mihomo、v2rayN 等）；不支持 socks。",
  proxyUsername: "用户名（可选）",
  proxyUsernamePlaceholder: "代理用户名",
  proxyPassword: "密码",
  proxyPasswordPlaceholder: "留空则保留已保存的密码",
  proxyClearPassword: "清除已保存的密码",
  proxyBypass: "绕过主机",
  proxyBypassPlaceholder: "127.0.0.1, localhost, *.example.com",
  proxyBypassHint: "逗号分隔的主机名，命中则跳过插件代理，使用 DSH 网络设置。",
  proxyTest: "测试",
  proxyTesting: "测试中…",
  proxyTestOk: "成功 · HTTP {status} · {ms} ms",
  proxyTestOkDirect: "成功（DSH 网络设置）· HTTP {status} · {ms} ms",
  proxyTestFail: "失败：{message}",
  proxySave: "保存",
  proxyCancel: "取消",
  proxySaving: "保存中…",
  proxyLoading: "代理设置加载中…",
  proxyLoadFailed: "代理设置加载失败：{message}",
  proxySaved: "已保存 —— 后续请求使用更新后的网络设置。",
  proxySaveFailed: "保存失败：{message}",
  proxyNote: "DSH v0.1.3-alpha.1 建议使用宿主的 HTTP_PROXY / HTTPS_PROXY / ALL_PROXY / NO_PROXY 设置，并关闭插件代理。此可选覆盖设置为旧版宿主及仅订阅请求使用独立代理的场景保留。关闭或绕过插件代理后使用 DSH 网络设置，不一定直连。作用于 token 交换、模型 API、用量和工具请求；浏览器 OAuth 使用浏览器/系统代理。",
  codexAddWorkspace: "添加另一个工作空间",
  codexAddWorkspaceHint: "工作空间在官方授权页面选择，本插件无法列出尚未授权的工作空间。",
  codexWorkspaceGuidanceBody: "工作空间在官方授权页面选择，本插件无法列出尚未授权的工作空间。",
  codexWorkspaceLoginBusyHint: "请在打开的官方授权页面完成登录。工作空间在官方授权页面选择，本插件无法列出尚未授权的工作空间。",
  codexSameEmailNotice: "检测到同邮箱下的 {count} 个已授权工作空间，已按邮箱、套餐、工作空间标识（若后端提供）与默认状态区分。",
  codexAccountEmail: "邮箱：{email}",
  codexAccountEmailMissing: "邮箱：未提供",
  codexAccountPlan: "套餐：{plan}",
  codexAccountPlanUnknown: "套餐：未报告",
  codexAccountDefault: "默认账号",
  codexAccountNonDefault: "非默认账号",
  codexWorkspaceTag: "空间 #{hint}",
  codexWorkspaceTagAria: "工作空间短标识 {hint}（仅显示用）",
  codexPlanTag: "套餐：{plan}",
  codexDiagnosticReady: "已就绪：当前为默认账号，本地授权未过期。",
  codexDiagnosticNotDefault: "当前不是默认账号，可直接点击「设为默认」设为优先账号（并非独占）。",
  codexDiagnosticPlanFree: "服务商回报该账号当前套餐为 {plan}；如需使用其他工作空间，需要单独授权对应工作空间。",
  codexDiagnosticAuthExpired: "本地记录显示该账号授权已过期，重新登录后可恢复；不影响其他账号。",
  codexDiagnosticUnknownState: "本地信息不足以判定该账号状态，不影响其他账号。",
  codexDiagnosticReadFailed: "读取该账号状态失败，不影响其他账号；可点击「重试」重新读取。",
  codexDiagnosticReadFailedDetail: "读取该账号状态失败（{detail}），不影响其他账号；可点击「重试」重新读取。",
  codexDiagnosticUsageFailed: "读取该账号额度失败，不影响其他账号；可点击「重试」重新获取。",
  codexDiagnosticCatalogUnavailable: "该账号的模型目录暂时读取失败，不影响其他账号；可点击「重试」重新读取。",
  codexDiagnosticOther: "状态说明：{code}",
  codexDiagnosticOtherDetail: "状态说明（{code}）：{detail}",
  codexSetDefaultFailed: "设为默认账号失败：{message}",
  codexStatusRetry: "重试",
  codexDiagToggle: "额度诊断",
  codexDiagRefresh: "刷新额度诊断",
  codexDiagRefreshing: "诊断中…",
  codexDiagStatusLabel: "诊断分类",
  codexDiagCategoryAuth: "授权",
  codexDiagCategoryPermission: "权限",
  codexDiagCategoryQuota: "额度",
  codexDiagCategoryUnknown: "未知",
  codexDiagCategoryOk: "额度已读取",
  codexDiagCategoryLoading: "查询中",
  codexDiagSummaryAuth: "授权已过期、被撤销或无效，请通过官方 OAuth 重新登录该工作空间。",
  codexDiagSummaryPermission: "本次额度查询被服务商返回权限拒绝，请前往官方页面核对已授权的工作空间。",
  codexDiagSummaryQuotaError: "查询返回限流或额度限制，请等待重置或稍后刷新。",
  codexDiagSummaryQuotaExhausted: "已包含的额度窗口已达 100%，且未报告可用 credits。",
  codexDiagSummaryQuotaCredits: "已包含的额度窗口已达 100%，当前报告有可用 credits 可继续兜底。",
  codexDiagSummaryUnknown: "仅凭本次额度查询无法判定具体原因（可能为网络、上游异常或未返回字段），请稍后刷新重试。",
  codexDiagSummaryUnknownEmpty: "额度接口未返回任何窗口，无法据此判断额度或推理可用性。",
  codexDiagSummaryOk: "已成功读取该账号的额度快照。",
  codexDiagSummaryLoading: "正在查询该账号的额度快照…",
  codexDiagInferenceDisclaimer: "额度查询成功不等同于推理或模型可用，实际可用性以请求时服务端为准。",
  codexDiagDetailLabel: "详情（已脱敏）",
  codexDiagNotChecked: "尚未在此面板刷新，点击「刷新额度诊断」可按账号查看。",
  codexManagerWorkspaceMeta: "账号与工作空间信息",
  codexManagerWorkspaceDisplayOnly: "工作空间短标识仅用于界面显示区分，路由仍沿用原账号键。",
  codexKnownWorkspacesTitle: "已知工作空间",
  codexKnownWorkspacesNote: "仅作展示，无法判定当前会话绑定哪一个工作空间。",
  codexKnownWorkspaceUntitled: "未命名工作空间",
  codexKnownWorkspaceRole: "角色：{role}",
  codexKnownWorkspaceDefault: "默认",
  codexKnownWorkspaceNonDefault: "非默认",
  codexKnownWorkspacesCount: "已知工作空间 ({count})",
  codexWorkspaceGuideSummary: "工作空间与授权说明",
  codexSameEmailSummary: "同邮箱 {count} 个工作空间",
  codexDefaultPriorityNote: "设为默认表示优先使用该账号，并非独占；账号池中其余已启用账号仍可参与调度。",
  googleOAuthDetailsSummary: "OAuth 客户端说明与覆盖",
  displayManage: "管理显示",
  displayManageTitle: "服务商卡片显示",
  displayManageHint: "仅控制本页卡片显示并保存在当前浏览器，与模型选择器开关完全独立。",
  displayShowAll: "全部显示",
  displayResetAuto: "恢复自动",
  displayMoreProviders: "更多服务商 ({count})",
  displayShowCard: "显示卡片",
  displayHideCard: "隐藏",
  displayHideCardTitle: "隐藏此未绑定卡片（可随时在「管理显示」中恢复）",
  displayConnectedSummary: "已连接 {count} 家",
  displayAllUnboundSummary: "尚未绑定账号",
  displayLockedConnected: "已连接",
  displayLockedBusy: "登录中",
  displayLockedError: "有异常",
  displayVisibleState: "已显示",
  displayHiddenState: "已隐藏",
  displayStorageFallback: "浏览器本地存储不可用，显示偏好仅在本次会话生效。",
  emptyStateTitle: "连接订阅账号",
  emptyStateBody: "选择下方服务商直接授权登录。绑定后将默认优先展示已连接的服务商卡片。",
  pageTabsLabel: "订阅视图",
  pageTabUsage: "用量看板",
  pageTabAccounts: "账号管理",
  codexGroupAuthCount: "{count} 个授权",
  accountSummaryNoEmail: "未提供邮箱",
  accountSummaryAuthExpired: "授权过期",
  accountSummaryAuthError: "授权异常",
  accountSummaryPermissionError: "权限异常",
  accountSummaryQuotaLimit: "额度受限",
  accountSummaryQuotaExhausted: "额度耗尽",
  accountSummaryUsageError: "额度异常",
  accountSummaryReadFailed: "读取失败",
  accountSummaryRefreshFailed: "刷新失败",
  accountSummaryCatalogUnavailable: "目录不可用",
  accountSummaryUnknown: "状态未知",
  accountSummaryAnomalyMore: "{label} (+{more})"
};

// vendor/subscriptions/lib/client/ImageGenerateToolview.js
var SparkleIcon = hostIcon(primitives_exports, "Sparkle");
function createImageLoader(rpc) {
  return (attachment) => callSubscriptionsAuth(rpc, "image", { ...attachment }).then((result) => `data:${result.mediaType};base64,${result.dataBase64}`);
}
function fallbackTranslate(key, params) {
  let text = en[key];
  for (const [name, value] of Object.entries(params ?? {})) {
    text = text.replaceAll(`{${name}}`, String(value));
  }
  return text;
}
function resultText(block) {
  if (!("kind" in block))
    return "";
  const parts = [];
  for (const part of block.content) {
    if (part.type === "text")
      parts.push(part.text);
  }
  if (parts.length === 0 && block.error !== void 0)
    parts.push(`${block.error.name}: ${block.error.code}`);
  return parts.join("\n");
}
function resultImages(block) {
  if (!("kind" in block))
    return [];
  const images = [];
  for (const part of block.content) {
    if (part.type === "image")
      images.push({ attachment: part.attachment });
  }
  return images;
}
var styles2 = {
  container: { display: "flex", flexDirection: "column", gap: 6, padding: "4px 0" },
  row: { display: "flex", alignItems: "center", gap: 6, minWidth: 0 },
  icon: { display: "inline-flex", flexShrink: 0, color: "var(--dsw-alias-label-tertiary)" },
  title: {
    fontSize: 13,
    lineHeight: "20px",
    color: "var(--dsw-alias-label-primary)",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap"
  },
  subtle: { margin: 0, fontSize: 12, lineHeight: "18px", color: "var(--dsw-alias-label-tertiary)" },
  output: {
    margin: 0,
    fontSize: 12,
    lineHeight: "18px",
    color: "var(--dsw-alias-label-secondary)",
    whiteSpace: "pre-wrap",
    overflowWrap: "anywhere"
  },
  error: { margin: 0, fontSize: 12, lineHeight: "18px", color: "var(--dsw-alias-state-error-primary)" }
};
function ImageGenerateToolview(props) {
  const { block, load } = props;
  const t = props.t ?? fallbackTranslate;
  if (block === void 0)
    return null;
  const settled = "kind" in block;
  const { prompt, references } = mediaArguments(block);
  const title = `image_generate${references > 0 ? ` (${references} ref)` : ""}: ${prompt}`;
  const images = resultImages(block);
  const text = settled ? resultText(block) : "";
  const labels = {
    image: t("image"),
    open: t("viewImage"),
    openNamed: (name) => t("viewImageNamed", { name }),
    loading: t("imageLoading"),
    loadFailed: t("imageLoadFailed"),
    lightbox: { dialog: t("imagePreview"), close: t("imageClose") }
  };
  return (0, import_jsx_runtime2.jsxs)("div", { style: styles2.container, children: [(0, import_jsx_runtime2.jsxs)("div", { style: styles2.row, children: [(0, import_jsx_runtime2.jsx)("span", { style: styles2.icon, children: (0, import_jsx_runtime2.jsx)(SparkleIcon, { size: 14 }) }), (0, import_jsx_runtime2.jsx)("span", { style: styles2.title, children: title })] }), !settled && (0, import_jsx_runtime2.jsx)("p", { style: styles2.subtle, children: t("generating") }), settled && block.isError && text !== "" && (0, import_jsx_runtime2.jsx)("p", { style: styles2.error, children: text.split("\n", 1)[0] }), settled && !block.isError && images.length > 0 && load !== void 0 && (0, import_jsx_runtime2.jsx)(ImageGallery, { images, load, labels }), settled && !block.isError && images.length === 0 && text !== "" && (0, import_jsx_runtime2.jsx)("p", { style: styles2.output, children: text })] });
}

// vendor/subscriptions/lib/client/VideoGenerateToolview.js
var import_jsx_runtime3 = require("react/jsx-runtime");
var import_react3 = require("react");
var SparkleIcon2 = hostIcon(primitives_exports, "Sparkle");
function createVideoLoader(rpc) {
  return (name) => callSubscriptionsAuth(rpc, "video", { name });
}
function fallbackTranslate2(key, params) {
  let text = en[key];
  for (const [name, value] of Object.entries(params ?? {})) {
    text = text.replaceAll(`{${name}}`, String(value));
  }
  return text;
}
function resultText2(block) {
  if (!("kind" in block))
    return "";
  const parts = [];
  for (const part of block.content) {
    if (part.type === "text")
      parts.push(part.text);
  }
  if (parts.length === 0 && block.error !== void 0)
    parts.push(`${block.error.name}: ${block.error.code}`);
  return parts.join("\n");
}
function resolveFileName(block) {
  if (!("kind" in block))
    return void 0;
  const meta = block.meta;
  if (typeof meta === "object" && meta !== null) {
    const fileName = meta.fileName;
    if (typeof fileName === "string" && fileName.length > 0)
      return fileName;
  }
  const match = /^Saved video to (.+\.mp4)/m.exec(resultText2(block));
  if (match === null)
    return void 0;
  const path = match[1];
  return path.slice(path.lastIndexOf("/") + 1);
}
function base64Bytes(dataBase64) {
  const binary = atob(dataBase64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index++)
    bytes[index] = binary.charCodeAt(index);
  return bytes;
}
var styles3 = {
  container: { display: "flex", flexDirection: "column", gap: 6, padding: "4px 0" },
  row: { display: "flex", alignItems: "center", gap: 6, minWidth: 0 },
  icon: { display: "inline-flex", flexShrink: 0, color: "var(--dsw-alias-label-tertiary)" },
  title: {
    fontSize: 13,
    lineHeight: "20px",
    color: "var(--dsw-alias-label-primary)",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap"
  },
  subtle: { margin: 0, fontSize: 12, lineHeight: "18px", color: "var(--dsw-alias-label-tertiary)" },
  output: {
    margin: 0,
    fontSize: 12,
    lineHeight: "18px",
    color: "var(--dsw-alias-label-secondary)",
    whiteSpace: "pre-wrap",
    overflowWrap: "anywhere"
  },
  error: { margin: 0, fontSize: 12, lineHeight: "18px", color: "var(--dsw-alias-state-error-primary)" },
  video: {
    display: "block",
    maxWidth: 480,
    width: "100%",
    borderRadius: 8,
    backgroundColor: "var(--dsw-alias-fill-tertiary)"
  }
};
function VideoGenerateToolview(props) {
  const { block, loadVideo } = props;
  const t = props.t ?? fallbackTranslate2;
  const settled = block !== void 0 && "kind" in block;
  const isError = settled && block.isError;
  const fileName = block !== void 0 && settled && !isError ? resolveFileName(block) : void 0;
  const [load, setLoad] = (0, import_react3.useState)({ phase: "loading" });
  (0, import_react3.useEffect)(() => {
    if (fileName === void 0 || loadVideo === void 0)
      return;
    let cancelled = false;
    let objectUrl;
    setLoad({ phase: "loading" });
    loadVideo(fileName).then((video) => {
      if (cancelled)
        return;
      objectUrl = URL.createObjectURL(new Blob([base64Bytes(video.dataBase64).slice()], { type: video.mediaType }));
      setLoad({ phase: "ready", url: objectUrl });
    }, (error) => {
      if (cancelled)
        return;
      setLoad({ phase: "failed", message: error instanceof Error ? error.message : String(error) });
    });
    return () => {
      cancelled = true;
      if (objectUrl !== void 0)
        URL.revokeObjectURL(objectUrl);
    };
  }, [fileName, loadVideo]);
  if (block === void 0)
    return null;
  const { prompt } = mediaArguments(block);
  const title = `video_generate: ${prompt}`;
  const text = settled ? resultText2(block) : "";
  return (0, import_jsx_runtime3.jsxs)("div", { style: styles3.container, children: [(0, import_jsx_runtime3.jsxs)("div", { style: styles3.row, children: [(0, import_jsx_runtime3.jsx)("span", { style: styles3.icon, children: (0, import_jsx_runtime3.jsx)(SparkleIcon2, { size: 14 }) }), (0, import_jsx_runtime3.jsx)("span", { style: styles3.title, children: title })] }), !settled && (0, import_jsx_runtime3.jsx)("p", { style: styles3.subtle, children: t("generatingVideo") }), settled && isError && text !== "" && (0, import_jsx_runtime3.jsx)("p", { style: styles3.error, children: text.split("\n", 1)[0] }), settled && !isError && fileName !== void 0 && load.phase === "loading" && (0, import_jsx_runtime3.jsx)("p", { style: styles3.subtle, children: t("videoLoading") }), settled && !isError && fileName !== void 0 && load.phase === "failed" && (0, import_jsx_runtime3.jsx)("p", { style: styles3.error, children: t("videoLoadFailed", { message: load.message }) }), settled && !isError && fileName !== void 0 && load.phase === "ready" && // eslint-disable-next-line jsx-a11y/media-has-caption -- generated clip; no caption track exists.
  (0, import_jsx_runtime3.jsx)("video", { style: styles3.video, src: load.url, controls: true, preload: "metadata" }), settled && !isError && fileName === void 0 && text !== "" && (0, import_jsx_runtime3.jsx)("p", { style: styles3.output, children: text })] });
}

// vendor/subscriptions/lib/client/SpeedSelect.js
var import_jsx_runtime14 = require("react/jsx-runtime");
var import_react13 = require("react");

// vendor/subscriptions/lib/client/SubscriptionsSection.js
var import_jsx_runtime13 = require("react/jsx-runtime");

// vendor/subscriptions/lib/client/quota-display.js
var import_jsx_runtime4 = require("react/jsx-runtime");
var import_react4 = require("react");
function quotaPercent(used, mode) {
  if (typeof used !== "number" || !Number.isFinite(used))
    return void 0;
  const percent = Math.min(100, Math.max(0, used));
  return Math.round(mode === "remaining" ? 100 - percent : percent);
}
function formatCreditBalance(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount))
    return value;
  const negative = amount < 0;
  const [whole, fraction] = Math.abs(amount).toFixed(2).split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const text = fraction === "00" ? grouped : `${grouped}.${fraction.replace(/0$/, "")}`;
  return negative ? `-${text}` : text;
}
function creditBalanceText(credits, t) {
  if (credits === void 0)
    return void 0;
  if (credits.overageLimitReached === true)
    return t("creditsOverage");
  if (credits.unlimited)
    return t("creditsUnlimited");
  if (credits.balance !== void 0) {
    const amount = Number(credits.balance);
    return Number.isFinite(amount) && amount > 0 ? t("creditsBalance", { balance: formatCreditBalance(credits.balance) }) : void 0;
  }
  return credits.hasCredits ? t("creditsAvailableUnknown") : void 0;
}
function quotaText(used, mode, t) {
  const percent = quotaPercent(used, mode);
  return percent === void 0 ? t("quotaUnknown") : t(mode === "remaining" ? "quotaRemainingPercent" : "quotaUsedPercent", { percent });
}
function quotaIsStale(usage, now = Date.now()) {
  return usage.stale === true || usage.refreshFailed === true || validTimestamp(usage.staleAt) && now >= usage.staleAt;
}
function useQuotaClock() {
  const [now, setNow] = (0, import_react4.useState)(Date.now);
  (0, import_react4.useEffect)(() => {
    const timer = setInterval(() => setNow(Date.now()), 3e4);
    return () => clearInterval(timer);
  }, []);
  return now;
}
function quotaUnavailableText(usage, failed, t) {
  if (usage?.supported === false)
    return t("quotaUnsupported");
  if (usage?.windows?.length)
    return void 0;
  if (failed || usage?.refreshFailed)
    return t("quotaFailedNoData");
  return t("usageEmpty");
}
function validTimestamp(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && !Number.isNaN(new Date(value).getTime());
}
function usageFreshnessText(usage, failed, t, now = Date.now()) {
  const unavailable = quotaUnavailableText(usage, failed, t);
  if (unavailable !== void 0)
    return unavailable;
  const snapshot = usage;
  const time = validTimestamp(snapshot.fetchedAt) ? t("quotaFetchedAt", { date: new Date(snapshot.fetchedAt).toLocaleString() }) : validTimestamp(snapshot.receivedAt) ? t("quotaReceivedAt", { date: new Date(snapshot.receivedAt).toLocaleString() }) : t("quotaUpdateTimeMissing");
  return [
    failed || snapshot.refreshFailed ? t("quotaRefreshFailed") : quotaIsStale(snapshot, now) ? t("quotaStale") : void 0,
    time,
    validTimestamp(snapshot.retryAt) ? t("quotaRetryAt", { date: new Date(snapshot.retryAt).toLocaleString() }) : void 0
  ].filter(Boolean).join(" · ");
}
function UsageFreshness({ usage, failed = false, t }) {
  const now = useQuotaClock();
  return (0, import_jsx_runtime4.jsx)("p", { style: { margin: "4px 0", fontSize: 12, color: "var(--dsw-alias-label-tertiary)" }, children: usageFreshnessText(usage, failed, t, now) });
}

// vendor/subscriptions/lib/client/usage-badge-preferences.js
var import_react5 = require("react");
var MODE_KEY = "dsh.subscriptions.usageBadgeMode";
var MODE_EVENT = "dsh:subscriptions:usage-badge-mode";
function readUsageBadgeMode() {
  if (typeof window === "undefined")
    return "recent";
  try {
    return window.localStorage.getItem(MODE_KEY) === "hidden" ? "hidden" : "recent";
  } catch (error) {
    if (!(error instanceof DOMException) || error.name !== "SecurityError")
      throw error;
    return "recent";
  }
}
function setUsageBadgeMode(mode) {
  if (mode !== "recent" && mode !== "hidden")
    throw new TypeError("Invalid subscription usage display mode");
  window.localStorage.setItem(MODE_KEY, mode);
  window.dispatchEvent(new Event(MODE_EVENT));
}
function subscribeUsageBadgeMode(notify) {
  const onStorage = (event) => {
    if (event.key === MODE_KEY || event.key === null)
      notify();
  };
  window.addEventListener(MODE_EVENT, notify);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(MODE_EVENT, notify);
    window.removeEventListener("storage", onStorage);
  };
}
function useUsageBadgeMode() {
  return (0, import_react5.useSyncExternalStore)(subscribeUsageBadgeMode, readUsageBadgeMode, () => "recent");
}
var QUOTA_KEY = "dsh.subscriptions.quotaDisplayMode";
var QUOTA_EVENT = "dsh:subscriptions:quota-display-mode";
function readQuotaDisplayMode() {
  if (typeof window === "undefined")
    return "used";
  try {
    return window.localStorage.getItem(QUOTA_KEY) === "remaining" ? "remaining" : "used";
  } catch (error) {
    if (!(error instanceof DOMException) || error.name !== "SecurityError")
      throw error;
    return "used";
  }
}
function setQuotaDisplayMode(mode) {
  if (mode !== "used" && mode !== "remaining")
    throw new TypeError("Invalid subscription usage display mode");
  window.localStorage.setItem(QUOTA_KEY, mode);
  window.dispatchEvent(new Event(QUOTA_EVENT));
}
function subscribeQuotaDisplayMode(notify) {
  const onStorage = (event) => {
    if (event.key === QUOTA_KEY || event.key === null)
      notify();
  };
  window.addEventListener(QUOTA_EVENT, notify);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(QUOTA_EVENT, notify);
    window.removeEventListener("storage", onStorage);
  };
}
function useQuotaDisplayMode() {
  return (0, import_react5.useSyncExternalStore)(subscribeQuotaDisplayMode, readQuotaDisplayMode, () => "used");
}

// vendor/subscriptions/lib/client/SubscriptionsSection.js
var import_react12 = require("react");

// vendor/subscriptions/lib/client/reset-action.js
function resetActionBlock(usage, now = Date.now()) {
  const weekly = usage.windows?.find((w) => w.kind === "weekly" && w.scope === void 0);
  if (!weekly || !Number.isFinite(weekly.usedPercent))
    return "resetUseRefresh";
  if (weekly.usedPercent < 80)
    return "resetUseGuard";
  if (weekly.resetsAt === void 0 || weekly.resetsAt <= now || usage.resetCreditsError)
    return "resetUseRefresh";
  if (!usage.resetCredits?.some((c) => c.id))
    return "resetUseRestart";
  if (!usage.resetCredits.some((c) => c.id && (c.expiresAt === void 0 || c.expiresAt > now)))
    return "resetUseRefresh";
  return void 0;
}

// vendor/subscriptions/lib/client/ProviderAccountManager.js
var import_jsx_runtime10 = require("react/jsx-runtime");
var import_react8 = require("react");

// vendor/subscriptions/lib/client/account-preferences.js
function accountPoolSelection(account, models) {
  const selected = account.poolModels ?? models.map((model) => model.id);
  return new Set(selected);
}
function accountModelRows(account, preferences) {
  const known = new Set(account.models.map((model) => model.id));
  return [
    ...account.models.map((model) => ({ ...model, unavailable: false })),
    ...[...accountPoolSelection(preferences, account.models)].filter((id) => !known.has(id)).map((id) => ({ id, name: id, unavailable: true }))
  ];
}
function mergeLatestAccounts(draft, latest) {
  const { accounts: _stale, ...settings } = draft;
  return { ...settings, ...latest.accounts === void 0 ? {} : { accounts: latest.accounts } };
}
function mergeAccountChanges(latest, changes) {
  return { ...latest, accounts: { ...latest.accounts, ...changes } };
}

// vendor/subscriptions/lib/client/ProviderModelEditor.js
var import_jsx_runtime8 = require("react/jsx-runtime");
var import_react6 = require("react");

// vendor/subscriptions/lib/client/model-filter.js
function modelListState(total, matched) {
  if (total === 0)
    return "provider-empty";
  return matched === 0 ? "filter-empty" : "rows";
}
function savedModelIds(visibleModels, displayNames, subagentSpeeds = void 0) {
  return [.../* @__PURE__ */ new Set([...visibleModels ?? [], ...Object.keys(displayNames ?? {}), ...Object.keys(subagentSpeeds ?? {})])];
}
function modelEditorNotice(accounts) {
  if (accounts.length === 0)
    return "noAccount";
  return accounts.every((account) => account.unavailable === true) ? "discoveryFailed" : "noModels";
}
var NOTICE_KEYS = {
  noAccount: "modelDefaultsNoAccount",
  discoveryFailed: "modelDefaultsDiscoveryFailed",
  noModels: "modelDefaultsNoModels"
};
function modelEditorState(input) {
  return {
    listState: modelListState(input.discovered + input.saved, input.matched),
    noticeKey: NOTICE_KEYS[modelEditorNotice(input.accounts)]
  };
}
function formatWindowLabel(tokens) {
  if (tokens === void 0)
    return "";
  if (tokens >= 1e6 && tokens % 1e6 === 0)
    return `${tokens / 1e6}M`;
  if (tokens >= 1e3 && tokens % 1e3 === 0)
    return `${tokens / 1e3}K`;
  return String(tokens);
}
function contextWindowTiers(model) {
  return (model.contextWindowOptions ?? []).filter((tier) => tier !== model.defaultContextWindow);
}
function contextWindowChoice(saved, model) {
  const tiers = contextWindowTiers(model);
  const trimmed = saved.trim();
  const savedValue = trimmed === "" ? void 0 : Number(trimmed);
  if (savedValue === void 0 || !Number.isSafeInteger(savedValue) || savedValue <= 0)
    return { value: "", tiers };
  if (savedValue === model.defaultContextWindow)
    return { value: "", tiers };
  if (tiers.includes(savedValue))
    return { value: String(savedValue), tiers };
  return { value: String(savedValue), tiers, unavailable: savedValue };
}
function pruneDefaultContextOverrides(windows, models) {
  const defaults = new Map(models.map((model) => [model.id, model.defaultContextWindow]));
  const kept = /* @__PURE__ */ Object.create(null);
  for (const [model, value] of Object.entries(windows)) {
    if (defaults.get(model) === value)
      continue;
    kept[model] = value;
  }
  return kept;
}

// vendor/subscriptions/lib/client/SettingHelp.js
var import_jsx_runtime5 = require("react/jsx-runtime");
function SettingHelp({ title, hint, t, portal = true }) {
  return (0, import_jsx_runtime5.jsx)(Tooltip, { label: hint, side: "bottom", portal, openOnClick: true, maxWidth: 340, children: (0, import_jsx_runtime5.jsx)("button", { type: "button", className: "dsh-subscription-setting-help", "aria-label": t("settingsHelpLabel", { setting: title }), children: (0, import_jsx_runtime5.jsxs)("svg", { "aria-hidden": "true", width: "16", height: "16", viewBox: "0 0 16 16", fill: "none", children: [(0, import_jsx_runtime5.jsx)("circle", { cx: "8", cy: "8", r: "6.25", stroke: "currentColor", strokeWidth: "1.3" }), (0, import_jsx_runtime5.jsx)("path", { d: "M8 7v4M8 4.75v.1", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round" })] }) }) });
}

// vendor/subscriptions/lib/client/ProviderRefreshButton.js
var import_jsx_runtime7 = require("react/jsx-runtime");

// vendor/subscriptions/lib/client/ProviderActionIcon.js
var import_jsx_runtime6 = require("react/jsx-runtime");
function ProviderActionIcon({ icon }) {
  return (0, import_jsx_runtime6.jsx)("svg", { "aria-hidden": "true", width: "16", height: "16", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.7", strokeLinecap: "round", strokeLinejoin: "round", children: icon === "add" ? (0, import_jsx_runtime6.jsx)("path", { d: "M12 5v14M5 12h14" }) : icon === "refresh" ? (0, import_jsx_runtime6.jsxs)(import_jsx_runtime6.Fragment, { children: [(0, import_jsx_runtime6.jsx)("path", { d: "M20 7v5h-5M4 17v-5h5" }), (0, import_jsx_runtime6.jsx)("path", { d: "M5.6 9a7 7 0 0 1 11.7-2L20 12M4 12l2.7 5a7 7 0 0 0 11.7-2" })] }) : (0, import_jsx_runtime6.jsxs)(import_jsx_runtime6.Fragment, { children: [(0, import_jsx_runtime6.jsx)("path", { d: "M10 3h4l.6 2.6 1.5.9 2.6-.8 2 3.5-2 1.8v2l2 1.8-2 3.5-2.6-.8-1.5.9L14 21h-4l-.6-2.6-1.5-.9-2.6.8-2-3.5 2-1.8v-2l-2-1.8 2-3.5 2.6.8 1.5-.9z" }), (0, import_jsx_runtime6.jsx)("circle", { cx: "12", cy: "12", r: "2.7" })] }) });
}

// vendor/subscriptions/lib/client/ProviderRefreshButton.js
function ProviderRefreshButton({ label, disabled, onClick }) {
  return (0, import_jsx_runtime7.jsxs)("button", { type: "button", className: "dsh-subscription-quiet", style: { gap: 6, marginLeft: "auto" }, disabled, onClick, children: [(0, import_jsx_runtime7.jsx)(ProviderActionIcon, { icon: "refresh" }), label] });
}

// vendor/subscriptions/lib/client/ProviderModelEditor.js
var border = "0.5px solid var(--dsw-alias-border-l2, #ddd)";
var actions = { display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" };
function ToolIcon({ tool }) {
  return (0, import_jsx_runtime8.jsx)("svg", { "aria-hidden": "true", width: "16", height: "16", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.7", strokeLinecap: "round", strokeLinejoin: "round", style: { flex: "0 0 auto", marginTop: 2 }, children: tool === "image_generate" ? (0, import_jsx_runtime8.jsxs)(import_jsx_runtime8.Fragment, { children: [(0, import_jsx_runtime8.jsx)("rect", { x: "3", y: "4", width: "18", height: "16", rx: "2" }), (0, import_jsx_runtime8.jsx)("circle", { cx: "8", cy: "9", r: "1.5" }), (0, import_jsx_runtime8.jsx)("path", { d: "m4 18 5-5 3 3 3-4 5 6" })] }) : tool === "video_generate" ? (0, import_jsx_runtime8.jsxs)(import_jsx_runtime8.Fragment, { children: [(0, import_jsx_runtime8.jsx)("rect", { x: "3", y: "5", width: "13", height: "14", rx: "2" }), (0, import_jsx_runtime8.jsx)("path", { d: "m16 10 5-3v10l-5-3z" })] }) : tool === "web_search" ? (0, import_jsx_runtime8.jsxs)(import_jsx_runtime8.Fragment, { children: [(0, import_jsx_runtime8.jsx)("circle", { cx: "12", cy: "12", r: "9" }), (0, import_jsx_runtime8.jsx)("path", { d: "M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" })] }) : (0, import_jsx_runtime8.jsxs)(import_jsx_runtime8.Fragment, { children: [(0, import_jsx_runtime8.jsx)("path", { d: "M5 4 19 20M19 4 5 20" }), (0, import_jsx_runtime8.jsx)("circle", { cx: "18", cy: "18", r: "3" }), (0, import_jsx_runtime8.jsx)("path", { d: "m20.2 20.2 1.8 1.8" })] }) });
}
var ProviderModelEditor = (0, import_react6.forwardRef)(function ProviderModelEditor2({ provider, rpc, t, disabled = false, globalContextWindow, onDirtyChange, externalCatalog, externalLoading = false, managed = false, onCatalogLoaded }, ref) {
  const [catalog, setCatalog] = (0, import_react6.useState)();
  const [draft, setDraft] = (0, import_react6.useState)({});
  const [contexts, setContexts] = (0, import_react6.useState)({});
  const [efforts, setEfforts] = (0, import_react6.useState)({});
  const [query, setQuery] = (0, import_react6.useState)("");
  const [expanded, setExpanded] = (0, import_react6.useState)(() => /* @__PURE__ */ new Set());
  const [revealedInvalidModel, setRevealedInvalidModel] = (0, import_react6.useState)();
  const [editingName, setEditingName] = (0, import_react6.useState)();
  const idPrefix = (0, import_react6.useId)();
  const [busy, setBusy] = (0, import_react6.useState)(false);
  const [dirty, setDirty] = (0, import_react6.useState)(false);
  const [error, setError] = (0, import_react6.useState)("");
  const generation = (0, import_react6.useRef)(0);
  const dirtyRef = (0, import_react6.useRef)(false);
  dirtyRef.current = dirty;
  const catalogRef = (0, import_react6.useRef)(void 0);
  catalogRef.current = catalog;
  const lastExternalCatalog = (0, import_react6.useRef)(void 0);
  (0, import_react6.useEffect)(() => () => {
    generation.current++;
  }, []);
  (0, import_react6.useEffect)(() => {
    onDirtyChange?.(dirty);
  }, [dirty]);
  function reset(data) {
    setCatalog(data);
    setExpanded(/* @__PURE__ */ new Set());
    setRevealedInvalidModel(void 0);
    setDraft(data.settings);
    setEfforts(Object.fromEntries(data.models.map((model) => [model.id, model.configured ?? ""])));
    setContexts(Object.fromEntries(Object.entries(data.settings.contextWindows ?? {}).map(([id, value]) => [id, String(value)])));
    setDirty(false);
  }
  async function load(force = false) {
    const request = ++generation.current;
    setBusy(true);
    setError("");
    try {
      const data = await callSubscriptionsAuth(rpc, "providerSettings", { provider, force });
      if (generation.current === request) {
        lastExternalCatalog.current = data;
        reset(data);
        onCatalogLoaded?.(data);
      }
    } catch (error2) {
      if (generation.current === request)
        setError(String(error2 instanceof Error ? error2.message : error2));
    } finally {
      if (generation.current === request)
        setBusy(false);
    }
  }
  function edit(next) {
    setDraft(next);
    setDirty(true);
  }
  function hasGrokContextOverride(model) {
    const saved = Object.hasOwn(draft.contextWindows ?? {}, model.id) ? draft.contextWindows[model.id] : void 0;
    return saved !== void 0 && saved !== model.defaultContextWindow;
  }
  function grokContextPicker(model) {
    const choice = contextWindowChoice(contexts[model.id] ?? "", model);
    return (0, import_jsx_runtime8.jsxs)("div", { style: actions, children: [(0, import_jsx_runtime8.jsxs)("label", { style: actions, children: [t("modelsContextWindow"), (0, import_jsx_runtime8.jsxs)("select", { "aria-label": `${model.name} ${t("modelsContextWindow")}`, value: choice.value, onChange: (event) => {
      setContexts({ ...contexts, [model.id]: event.target.value });
      setDirty(true);
    }, children: [(0, import_jsx_runtime8.jsx)("option", { value: "", children: t("modelsContextFollow", { default: formatWindowLabel(model.defaultContextWindow) }) }), choice.tiers.map((tier) => (0, import_jsx_runtime8.jsx)("option", { value: String(tier), children: formatWindowLabel(tier) }, tier)), choice.unavailable !== void 0 && (0, import_jsx_runtime8.jsx)("option", { value: String(choice.unavailable), disabled: true, children: t("modelsContextUnavailableOption", { value: formatWindowLabel(choice.unavailable) }) })] })] }), (0, import_jsx_runtime8.jsx)("small", { children: t("modelsContextBounds", {
      default: formatWindowLabel(model.defaultContextWindow),
      max: formatWindowLabel(model.maxContextWindow)
    }) })] });
  }
  (0, import_react6.useEffect)(() => {
    lastExternalCatalog.current = void 0;
    if (!managed)
      void load();
  }, [provider, rpc, managed]);
  (0, import_react6.useEffect)(() => {
    if (!managed || externalCatalog === void 0 || externalCatalog === lastExternalCatalog.current)
      return;
    lastExternalCatalog.current = externalCatalog;
    if (!dirtyRef.current || catalogRef.current === void 0)
      reset(externalCatalog);
    else
      setCatalog(externalCatalog);
  }, [managed, externalCatalog]);
  (0, import_react6.useImperativeHandle)(ref, () => ({
    collect() {
      if (!catalog || !dirty)
        return { efforts: [] };
      const windows = /* @__PURE__ */ Object.create(null);
      for (const [model, text] of Object.entries(contexts)) {
        if (!text.trim())
          continue;
        const value = Number(text);
        if (!/^\d+$/.test(text.trim()) || !Number.isSafeInteger(value) || value <= 0) {
          setExpanded((previous) => new Set(previous).add(model));
          setRevealedInvalidModel(model);
          setError(t("modelsContextInvalid", { model }));
          return void 0;
        }
        windows[model] = value;
      }
      setError("");
      setRevealedInvalidModel(void 0);
      const keptWindows = provider === "grok" ? pruneDefaultContextOverrides(windows, catalog.models) : windows;
      const { accounts: _accounts, ...settings } = { ...draft, ...provider === "codex" || provider === "grok" ? { contextWindows: keptWindows } : {} };
      return {
        settings,
        efforts: catalog.models.flatMap((model) => {
          const effort = efforts[model.id] ?? "";
          return effort === (model.configured ?? "") || !model.efforts?.length ? [] : [{ model: model.id, effort }];
        })
      };
    }
  }), [catalog, dirty, draft, contexts, efforts, provider]);
  const allModels = catalog?.models ?? [];
  const known = new Set(allModels.map((model) => model.id));
  const savedIds = savedModelIds(draft.visibleModels, draft.modelDisplayNames, draft.subagentSpeeds);
  const missing = savedIds.filter((id) => !known.has(id)).map((id) => ({ id, name: id }));
  const customName = (id) => Object.hasOwn(draft.modelDisplayNames ?? {}, id) ? draft.modelDisplayNames[id] : "";
  const editName = (id, value) => {
    const names = Object.assign(/* @__PURE__ */ Object.create(null), draft.modelDisplayNames);
    if (value.trim())
      names[id] = value;
    else
      delete names[id];
    edit({ ...draft, modelDisplayNames: names });
  };
  const displayName = (model) => customName(model.id).trim() || model.name;
  const models = [...allModels, ...missing].filter((model) => model.id === editingName || model.id === revealedInvalidModel || `${model.name} ${model.id} ${customName(model.id)}`.toLowerCase().includes(query.trim().toLowerCase())).sort((a, b) => displayName(b).localeCompare(displayName(a), void 0, { sensitivity: "base", numeric: true }) || b.id.localeCompare(a.id));
  const editorState = modelEditorState({
    discovered: allModels.length,
    saved: missing.length,
    matched: models.length,
    accounts: catalog?.accounts ?? []
  });
  const selected = new Set(draft.visibleModels ?? allModels.map((model) => model.id));
  const isBusy = busy || managed && externalLoading && catalog === void 0;
  const modelDescriptionId = (id) => idPrefix + "-model-id-" + Array.from({ length: id.length }, (_, i) => id.charCodeAt(i).toString(16).padStart(4, "0")).join("");
  return (0, import_jsx_runtime8.jsxs)("div", { style: { borderTop: border, marginTop: 12, paddingTop: 12 }, children: [(0, import_jsx_runtime8.jsxs)("div", { style: { ...actions, gap: 4 }, children: [(0, import_jsx_runtime8.jsx)("h3", { style: { margin: 0 }, children: t("modelsEdit") }), (0, import_jsx_runtime8.jsx)(SettingHelp, { title: t("modelsEdit"), hint: t("modelsHint"), t, portal: false }), (0, import_jsx_runtime8.jsx)(ProviderRefreshButton, { label: t("usageRefresh"), disabled: isBusy || disabled || dirty, onClick: () => {
    void load(true);
  } }), isBusy && (0, import_jsx_runtime8.jsx)("span", { role: "status", children: t("modelDefaultsLoading") })] }), (0, import_jsx_runtime8.jsxs)("div", { style: { display: "grid", gap: 12, marginTop: 12 }, children: [error && (0, import_jsx_runtime8.jsx)("p", { role: "alert", children: error }), catalog && (0, import_jsx_runtime8.jsxs)("fieldset", { disabled: isBusy || disabled, style: { border: 0, padding: 0, margin: 0, minWidth: 0, display: "grid", gap: 12 }, children: [(0, import_jsx_runtime8.jsxs)("label", { children: [(0, import_jsx_runtime8.jsx)("input", { type: "checkbox", checked: draft.visibleModels === void 0, onChange: (event) => {
    const next = { ...draft };
    if (event.target.checked)
      delete next.visibleModels;
    else
      next.visibleModels = allModels.map((model) => model.id);
    edit(next);
  } }), " ", t("modelsAutomatic")] }), editorState.listState === "provider-empty" ? (0, import_jsx_runtime8.jsx)("p", { className: "dsh-subscription-hint", children: t(editorState.noticeKey) }) : (0, import_jsx_runtime8.jsxs)(import_jsx_runtime8.Fragment, { children: [(0, import_jsx_runtime8.jsxs)("div", { style: actions, children: [(0, import_jsx_runtime8.jsx)("input", { style: { flex: "1 1 180px" }, value: query, onChange: (event) => {
    setQuery(event.target.value);
    setRevealedInvalidModel(void 0);
  }, placeholder: t("modelDefaultsFilterPlaceholder"), "aria-label": t("modelDefaultsFilterPlaceholder") }), (0, import_jsx_runtime8.jsx)("button", { type: "button", onClick: () => edit({ ...draft, visibleModels: allModels.map((model) => model.id) }), children: t("modelsSelectAll") }), (0, import_jsx_runtime8.jsx)("button", { type: "button", onClick: () => edit({ ...draft, visibleModels: [] }), children: t("modelsSelectNone") })] }), (0, import_jsx_runtime8.jsxs)("div", { style: { maxHeight: 360, overflowY: "auto", display: "grid", gap: 0, alignContent: "start" }, children: [models.map((model) => (0, import_jsx_runtime8.jsxs)("div", { style: { borderBottom: expanded.has(model.id) ? border : "none", padding: expanded.has(model.id) ? "2px 2px 10px" : "2px", display: "grid", gap: expanded.has(model.id) ? 8 : 0 }, children: [(0, import_jsx_runtime8.jsxs)("div", { style: { ...actions, flexWrap: "nowrap", minWidth: 0 }, children: [(0, import_jsx_runtime8.jsx)("input", { type: "checkbox", "aria-describedby": modelDescriptionId(model.id), "aria-label": `${displayName(model)}${!known.has(model.id) ? ` (${t("modelsUnavailable")})` : ""}`, checked: selected.has(model.id), onChange: (event) => {
    const next = new Set(selected);
    if (event.target.checked)
      next.add(model.id);
    else
      next.delete(model.id);
    edit({ ...draft, visibleModels: [...next] });
  } }), (0, import_jsx_runtime8.jsxs)("button", { type: "button", "aria-labelledby": modelDescriptionId(model.id) + "-name", "aria-describedby": modelDescriptionId(model.id), "aria-expanded": expanded.has(model.id), onClick: () => setExpanded((previous) => {
    const next = new Set(previous);
    if (next.has(model.id))
      next.delete(model.id);
    else
      next.add(model.id);
    return next;
  }), className: "dsh-subscription-model-toggle", children: [(0, import_jsx_runtime8.jsxs)("span", { className: "dsh-subscription-model-name", id: modelDescriptionId(model.id) + "-name", children: [displayName(model), !known.has(model.id) && ` (${t("modelsUnavailable")})`] }), (0, import_jsx_runtime8.jsxs)("span", { className: "dsh-subscription-model-id", id: modelDescriptionId(model.id), children: ["ID: ", model.id] }), (0, import_jsx_runtime8.jsxs)("span", { className: "dsh-subscription-model-action", "aria-hidden": "true", children: [t(expanded.has(model.id) ? "modelsCollapse" : "modelsExpand"), (0, import_jsx_runtime8.jsx)("svg", { width: "16", height: "16", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.7", strokeLinecap: "round", strokeLinejoin: "round", children: (0, import_jsx_runtime8.jsx)("path", { d: expanded.has(model.id) ? "m4 10 4-4 4 4" : "m4 6 4 4 4-4" }) })] })] })] }), expanded.has(model.id) && (0, import_jsx_runtime8.jsxs)(import_jsx_runtime8.Fragment, { children: [(0, import_jsx_runtime8.jsxs)("div", { style: actions, children: [(0, import_jsx_runtime8.jsxs)("label", { style: { display: "grid", gap: 6, flex: "1 1 200px", minWidth: 0 }, children: [(0, import_jsx_runtime8.jsx)("span", { style: { fontSize: 12 }, children: t("modelDisplayName") }), (0, import_jsx_runtime8.jsx)("input", { maxLength: 80, "aria-label": `${model.name} ${t("modelDisplayName")}`, placeholder: model.name, value: customName(model.id), onFocus: () => setEditingName(model.id), onBlur: () => setEditingName(void 0), onChange: (event) => editName(model.id, event.target.value) })] }), (0, import_jsx_runtime8.jsx)("button", { type: "button", style: { alignSelf: "end" }, "aria-label": `${model.name} ${t("displayNameReset")}`, disabled: !customName(model.id), onClick: () => editName(model.id, ""), children: t("displayNameReset") })] }), (0, import_jsx_runtime8.jsx)("small", { style: { color: "var(--dsw-alias-label-tertiary)" }, children: t("modelDisplayNameHint") }), (0, import_jsx_runtime8.jsxs)("div", { style: actions, children: [(model.efforts?.length ?? 0) > 0 && (0, import_jsx_runtime8.jsxs)("label", { style: actions, children: [t("modelDefaultsTitle"), (0, import_jsx_runtime8.jsxs)("select", { "aria-label": `${model.name} ${t("modelDefaultsTitle")}`, value: efforts[model.id] ?? "", onChange: (event) => {
    setEfforts({ ...efforts, [model.id]: event.target.value });
    setDirty(true);
  }, children: [(0, import_jsx_runtime8.jsx)("option", { value: "", children: t("modelDefaultsFollowProvider") }), model.configured && !model.efforts?.some((effort) => effort.id === model.configured) && (0, import_jsx_runtime8.jsxs)("option", { value: model.configured, disabled: true, children: [model.configured, " (", t("modelsUnavailable"), ")"] }), model.efforts?.map((effort) => (0, import_jsx_runtime8.jsx)("option", { value: effort.id, children: effort.name }, effort.id))] })] }), provider === "codex" && model.maxContextWindow !== void 0 && (0, import_jsx_runtime8.jsxs)("div", { style: actions, children: [(0, import_jsx_runtime8.jsxs)("label", { style: actions, children: [t("modelsContext"), (0, import_jsx_runtime8.jsx)("input", { style: { width: 140 }, inputMode: "numeric", value: contexts[model.id] ?? "", "aria-label": `${model.name} ${t("modelsContext")}`, placeholder: globalContextWindow === void 0 ? String(model.defaultContextWindow ?? "") : String(Math.min(globalContextWindow, model.maxContextWindow)), onChange: (event) => {
    setContexts({ ...contexts, [model.id]: event.target.value });
    setDirty(true);
  } })] }), (0, import_jsx_runtime8.jsx)("small", { children: globalContextWindow === void 0 ? t("modelsContextBounds", { default: model.defaultContextWindow, max: model.maxContextWindow }) : t("modelsGlobalContextBounds", { default: Math.min(globalContextWindow, model.maxContextWindow), max: model.maxContextWindow }) })] }), provider === "grok" && model.defaultContextWindow !== void 0 && ((model.contextWindowOptions?.length ?? 0) > 1 || hasGrokContextOverride(model)) && grokContextPicker(model)] }), provider === "codex" && (model.fastTier || Object.hasOwn(draft.subagentSpeeds ?? {}, model.id)) && (0, import_jsx_runtime8.jsx)("div", { style: { display: "grid", gap: 6 }, children: (0, import_jsx_runtime8.jsxs)("div", { style: actions, children: [(0, import_jsx_runtime8.jsxs)("label", { style: actions, children: [t("modelsSubagentSpeed"), (0, import_jsx_runtime8.jsxs)("select", { "aria-label": `${model.name} ${t("modelsSubagentSpeed")}`, value: Object.hasOwn(draft.subagentSpeeds ?? {}, model.id) ? draft.subagentSpeeds[model.id] : "standard", onChange: (event) => edit({ ...draft, subagentSpeeds: {
    ...draft.subagentSpeeds,
    [model.id]: event.target.value
  } }), children: [(0, import_jsx_runtime8.jsx)("option", { value: "standard", children: t("speedStandard") }), (0, import_jsx_runtime8.jsxs)("option", { value: "fast", disabled: !model.fastTier, children: [t("speedFast"), !model.fastTier && ` (${t("modelsUnavailable")})`] })] })] }), (0, import_jsx_runtime8.jsx)(SettingHelp, { title: `${model.name} ${t("modelsSubagentSpeed")}`, hint: t("modelsSubagentSpeedHint"), t, portal: false })] }) })] })] }, model.id)), models.length === 0 && (0, import_jsx_runtime8.jsx)("span", { children: t("modelDefaultsFilterEmpty", { query }) })] })] }), provider === "codex" && (0, import_jsx_runtime8.jsx)("small", { children: t("modelsContextHint") }), provider === "grok" && (0, import_jsx_runtime8.jsx)("small", { children: t("modelsContextGrokHint") }), catalog.tools.length > 0 && (0, import_jsx_runtime8.jsxs)("div", { style: { display: "grid", gap: 8 }, children: [(0, import_jsx_runtime8.jsxs)("div", { style: { display: "flex", alignItems: "center", gap: 4 }, children: [(0, import_jsx_runtime8.jsx)("strong", { children: t("modelsTools") }), (0, import_jsx_runtime8.jsx)(SettingHelp, { title: t("modelsTools"), hint: t("modelsToolsHint"), t, portal: false })] }), (0, import_jsx_runtime8.jsx)("div", { className: "dsh-subscription-tools", children: catalog.tools.map((tool) => (0, import_jsx_runtime8.jsxs)("label", { children: [(0, import_jsx_runtime8.jsx)("input", { type: "checkbox", checked: draft.tools?.[tool] !== false, onChange: (event) => edit({
    ...draft,
    tools: { ...draft.tools, [tool]: event.target.checked }
  }) }), (0, import_jsx_runtime8.jsx)(ToolIcon, { tool }), (0, import_jsx_runtime8.jsx)("span", { children: t(tool === "image_generate" ? "modelsImage" : tool === "video_generate" ? "modelsVideo" : tool === "web_search" ? "modelsWebSearch" : "modelsSearch") })] }, tool)) })] })] })] })] });
});

// vendor/subscriptions/lib/client/display-name-events.js
var DISPLAY_NAME_CHANGED = "dsh-subscriptions-display-name-changed";
function notifyDisplayNameChange(provider, displayName) {
  window.dispatchEvent(new CustomEvent(DISPLAY_NAME_CHANGED, {
    detail: { provider, ...displayName?.trim() ? { displayName: displayName.trim() } : {} }
  }));
}

// vendor/subscriptions/lib/client/provider-settings-styles.js
var formScope = ":is(.dsh-subscription-manager, .dsh-subscriptions-settings)";
var dialogLayout = {
  border: "0.5px solid var(--dsw-alias-border-l2)",
  stack: { display: "grid", gap: 12, minWidth: 0 },
  actions: { display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }
};
var providerSettingsCss = `
.dsh-subscription-manager {
  box-sizing: border-box;
  padding: 0;
  border: 0;
  border-radius: var(--dsw-radius-panel, 16px);
  background: var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-layer-1));
  color: var(--dsw-alias-label-primary);
  box-shadow: var(--dsw-elevation-prominent, 0 20px 70px #0004);
  font-family: inherit;
  font-size: 13px;
  line-height: 1.5;
  color-scheme: light;
}
.dsh-subscriptions-settings {
  font-family: inherit;
  font-size: 13px;
  line-height: 1.5;
  color-scheme: light;
}
.dsh-subscription-provider-area { min-width: 0; }
.dsh-subscription-provider-header {
  display: flex;
  align-items: flex-start;
  flex-wrap: wrap;
  gap: 8px 12px;
}
.dsh-subscription-provider-identity { flex: 1 1 12rem; min-width: 0; overflow-wrap: anywhere; }
.dsh-subscription-provider-actions,
.dsh-subscription-add-account {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}
.dsh-subscription-provider-actions { margin-left: auto; }
.dsh-subscription-add-account { gap: 2px; }
.dsh-subscription-provider-actions button { gap: 5px; }
.subscriptions-credit-summary { padding-top: 8px; }
.subscriptions-credit-line,
.subscriptions-reset-credits > summary {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 4px 12px;
}
.subscriptions-reset-count {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px 8px;
}
.subscriptions-credit-line > :not(.subscriptions-reset-count) ~ .subscriptions-reset-count,
.subscriptions-reset-credits > summary > :not(.subscriptions-reset-count) ~ .subscriptions-reset-count {
  margin-inline-start: auto;
}
.subscriptions-reset-credits > summary { list-style: none; cursor: pointer; }
.subscriptions-reset-credits > summary::-webkit-details-marker { display: none; }
.subscriptions-reset-disclosure { display: inline-flex; align-items: center; gap: 3px; }
.subscriptions-reset-credits:not([open]) .subscriptions-reset-collapse,
.subscriptions-reset-credits[open] .subscriptions-reset-expand { display: none; }
.subscriptions-reset-credits[open] .subscriptions-reset-disclosure svg { transform: rotate(180deg); }
.subscriptions-reset-list { display: grid; gap: 4px; margin-top: 6px; }
.subscriptions-reset-row { display: flex; align-items: center; gap: 8px; min-height: 28px; }
.subscriptions-reset-row > span { min-width: 0; overflow-wrap: anywhere; }
.dsh-subscription-tabs-shell {
  position: relative;
  min-width: 0;
  margin-bottom: 4px;
  --tabs-surface: var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-layer-1, Canvas));
}
.dsh-subscription-tabs {
  overflow-x: auto;
  scrollbar-width: none;
}
.dsh-subscription-tabs::-webkit-scrollbar { display: none; }
.dsh-subscription-tabs-track {
  display: flex;
  width: max-content;
  gap: 6px;
  padding: 4px 4px 10px;
}
.dsh-subscription-tabs-shell::before,
.dsh-subscription-tabs-shell::after {
  position: absolute;
  z-index: 1;
  top: 4px;
  bottom: 10px;
  width: 44px;
  content: '';
  pointer-events: none;
  opacity: 0;
  transition: opacity 120ms ease;
}
.dsh-subscription-tabs-shell::before {
  left: 0;
  background: linear-gradient(to right, var(--tabs-surface) 24px, transparent);
}
.dsh-subscription-tabs-shell::after {
  right: 0;
  background: linear-gradient(to left, var(--tabs-surface) 24px, transparent);
}
.dsh-subscription-tabs-shell[data-left]::before,
.dsh-subscription-tabs-shell[data-right]::after { opacity: 1; }
${formScope} button.dsh-subscription-tabs-arrow {
  position: absolute;
  z-index: 2;
  top: 6px;
  width: 24px;
  height: 24px;
  min-height: 24px;
  padding: 0;
  border: 1px solid var(--dsw-alias-border-l2, #8884);
  border-radius: 9px;
  color: var(--dsw-alias-label-secondary, inherit);
  background: var(--tabs-surface);
  box-shadow: 0 1px 3px #0002;
  transition: opacity 120ms ease, visibility 120ms;
}
${formScope} button.dsh-subscription-tabs-arrow-left { left: 0; }
${formScope} button.dsh-subscription-tabs-arrow-right { right: 0; }
${formScope} button.dsh-subscription-tabs-arrow:disabled {
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
}
${formScope} .dsh-subscription-tabs button {
  gap: 6px;
  white-space: nowrap;
  transition: background-color 120ms ease, border-color 120ms ease;
}
${formScope} .dsh-subscription-tabs button:focus-visible { outline-offset: -2px; }
@media (prefers-reduced-motion: reduce) {
  .dsh-subscription-tabs-shell::before,
  .dsh-subscription-tabs-shell::after,
  ${formScope} button.dsh-subscription-tabs-arrow,
  ${formScope} .dsh-subscription-tabs button { transition: none; }
}
${formScope} .dsh-subscription-tabs button[aria-selected="true"] {
  background: var(--dsw-alias-interactive-bg-active, var(--dsw-alias-bg-layer-3));
  border-color: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary));
}
body[data-ds-dark-theme] ${formScope} {
  color-scheme: dark;
}
.dsh-subscription-manager::backdrop {
  background: var(--dsw-alias-bg-mask-1, #0006);
  backdrop-filter: var(--dsw-mask-blur, none);
}
${formScope} h2 {
  font-size: 16px;
  line-height: 24px;
  font-weight: 500;
}
${formScope} h3 {
  font-size: 14px;
  line-height: 22px;
  font-weight: 500;
}
${formScope} strong,
${formScope} .dsh-subscription-label {
  font-size: 13px;
  line-height: 1.5;
  font-weight: 500;
}
${formScope} legend {
  font-size: 14px;
  line-height: 22px;
  font-weight: 500;
}
${formScope} small,
${formScope} .dsh-subscription-hint,
${formScope} [role="status"] {
  margin: 0;
  font-size: 12px;
  line-height: 1.5;
  color: var(--dsw-alias-label-tertiary);
}
${formScope} [role="alert"] {
  margin: 0;
  font-size: 12px;
  line-height: 1.5;
  color: var(--dsw-alias-state-error-primary, #b42318);
}
${formScope} input:not([type="checkbox"]),
${formScope} select {
  box-sizing: border-box;
  min-width: 0;
  height: 34px;
  padding: 0 12px;
  border: 0.5px solid var(--dsw-alias-border-l4, var(--dsw-alias-border-l2));
  border-radius: var(--dsw-radius-md, 8px);
  background: var(--dsw-alias-bg-layer-3, var(--dsw-alias-bg-layer-1));
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 13px;
  font-weight: 400;
  line-height: 1.5;
}
.dsh-subscription-select-wrap {
  position: relative;
  display: flex;
  align-items: center;
  width: 100%;
  min-width: 0;
}
${formScope} select.dsh-subscription-select {
  appearance: none;
  -webkit-appearance: none;
  height: 36px;
  padding: 0 34px 0 12px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 10px;
  background: var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-base));
  cursor: pointer;
}
.dsh-subscription-select-chevron {
  position: absolute;
  right: 11px;
  top: 50%;
  transform: translateY(-50%);
  pointer-events: none;
  color: var(--dsw-alias-label-tertiary);
}
${formScope} input::placeholder {
  color: var(--dsw-alias-label-tertiary);
  opacity: 1;
}
${formScope} input:not([type="checkbox"]):focus-visible,
${formScope} select:focus-visible {
  outline: none;
  border-color: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary));
}
${formScope} input:not([type="checkbox"]):disabled,
${formScope} select:disabled {
  color: var(--dsw-alias-label-tertiary);
  cursor: default;
}
${formScope} input[aria-invalid="true"] {
  border-color: var(--dsw-alias-state-error-primary, #b42318);
}
${formScope} option {
  background: var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-layer-1));
  color: var(--dsw-alias-label-primary);
}
${formScope} label:has(> input[type="checkbox"]) {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  font-size: 14px;
  line-height: 20px;
  cursor: pointer;
}
${formScope} input[type="checkbox"] {
  flex: 0 0 auto;
  width: 16px;
  height: 16px;
  margin: 2px 0;
  accent-color: var(--dsw-alias-brand-primary);
  cursor: inherit;
}
${formScope} label:has(> input[type="checkbox"]:disabled) {
  cursor: default;
  opacity: 0.5;
}
${formScope} button {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  max-width: 100%;
  min-height: 28px;
  padding: 0 10px;
  border: 0.5px solid var(--dsw-alias-border-l3, var(--dsw-alias-border-l2));
  border-radius: var(--dsw-radius-sm, 6px);
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 12px;
  line-height: 18px;
  cursor: pointer;
}
${formScope} button:hover:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-3));
}
${formScope} button:active:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-active, var(--dsw-alias-bg-layer-3));
}
${formScope} button:disabled {
  opacity: 0.4;
  cursor: default;
}
${formScope} button.dsh-subscription-setting-help {
  min-height: 24px;
  width: 24px;
  padding: 4px;
  border: 0;
  border-radius: 50%;
  color: var(--dsw-alias-label-tertiary);
}
${formScope} button.dsh-subscription-setting-help:focus-visible {
  outline: 2px solid var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary));
  outline-offset: 2px;
}

${formScope} button.dsh-subscription-model-toggle {
  flex: 1 1 0;
  min-width: 0;
  justify-content: flex-start;
  gap: 6px;
  padding: 4px 6px;
  border: 0;
  text-align: left;
  overflow-wrap: anywhere;
  font-size: 13px;
}
.dsh-subscription-model-name { min-width: 0; overflow-wrap: anywhere; }
.dsh-subscription-model-id {
  min-width: 0;
  padding-left: 6px;
  color: var(--dsw-alias-label-tertiary, #888);
  font-size: 12px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dsh-subscription-model-action {
  margin-left: auto;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
  color: var(--dsw-alias-label-tertiary, #888);
  font-size: 12px;
}
.dsh-subscription-tools {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 20px;
  min-width: 0;
}
.dsh-subscription-tools label { min-width: 0; overflow-wrap: anywhere; }

${formScope} button.dsh-subscription-quiet {
  border-color: transparent;
  color: var(--dsw-alias-label-secondary, var(--dsw-alias-label-primary));
}
${formScope} :is(footer, .dsh-subscription-dialog-actions) button {
  min-height: 34px;
  padding: 0 14px;
  border-radius: var(--dsw-radius-md, 8px);
  font-size: 13px;
  line-height: 1.5;
}
${formScope} button.dsh-subscription-primary {
  border-color: transparent;
  background: var(--dsw-alias-button-primary-fill, var(--dsw-alias-label-primary));
  color: var(--dsw-alias-label-primary-foreground, var(--dsw-alias-bg-layer-1));
  font-weight: 500;
}
${formScope} button.dsh-subscription-primary:hover:not(:disabled) {
  background: var(--dsw-alias-button-primary-hover, var(--dsw-alias-label-secondary));
}
${formScope} button:focus-visible,
${formScope} input[type="checkbox"]:focus-visible,
${formScope} summary:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 2px;
}
${formScope} summary {
  border-radius: var(--dsw-radius-sm, 6px);
}
${formScope} summary:hover {
  color: var(--dsw-alias-label-secondary, var(--dsw-alias-label-primary));
}
.dsh-subscription-account-group {
  border-top: 0.5px solid var(--dsw-alias-border-l2);
  margin-top: 4px;
  padding-top: 6px;
  min-width: 0;
  max-width: 100%;
  box-sizing: border-box;
}
${formScope} button.dsh-subscription-account-summary {
  width: 100%;
  min-height: 36px;
  padding: 6px 8px;
  border: 0.5px solid transparent;
  border-radius: var(--dsw-radius-md, 8px);
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 6px 8px;
  text-align: left;
  white-space: normal;
}
${formScope} button.dsh-subscription-account-summary[aria-expanded="true"] {
  background: var(--dsw-alias-bg-layer-1);
  border-color: var(--dsw-alias-border-l2);
}
.dsh-subscription-account-summary-main {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px 6px;
  flex: 1 1 160px;
  min-width: 0;
  overflow-wrap: anywhere;
}
.dsh-subscription-account-summary-name {
  font-size: 13px;
  line-height: 20px;
  font-weight: 500;
  color: var(--dsw-alias-label-primary);
  min-width: 0;
  overflow-wrap: anywhere;
  word-break: break-word;
}
.dsh-subscription-account-summary-chevron {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  margin-left: auto;
  flex-shrink: 0;
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-label-tertiary);
}
.dsh-subscription-account-summary[aria-expanded="true"] .dsh-subscription-account-summary-chevron svg {
  transform: rotate(180deg);
}
.dsh-subscription-account-details {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 6px;
  padding-left: 8px;
  border-left: 1.5px solid var(--dsw-alias-border-l2);
  min-width: 0;
  max-width: 100%;
  box-sizing: border-box;
}
.dsh-subscription-account-details > .dsh-subscription-account-row:first-child {
  border-top: 0 !important;
  margin-top: 0 !important;
  padding-top: 4px !important;
}
.dsh-subscription-account-header {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px 8px;
  min-width: 0;
}
.dsh-subscription-account-identity {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px 6px;
  flex: 1 1 160px;
  min-width: 0;
  overflow-wrap: anywhere;
}
.dsh-subscription-account-actions {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  margin-left: auto;
  flex-shrink: 0;
}
.dsh-codex-badges {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px;
  min-width: 0;
}
.dsh-codex-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 1px 7px;
  border-radius: 999px;
  border: 0.5px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 16px;
  font-weight: 500;
  max-width: 100%;
  overflow-wrap: anywhere;
}
.dsh-codex-badge-default {
  border-color: var(--dsw-alias-state-warn-label, #d97706);
  color: var(--dsw-alias-state-warn-label, #b45309);
  background: color-mix(in srgb, var(--dsw-alias-state-warn-label, #d97706) 10%, transparent);
}
.dsh-codex-badge-workspace {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-variant-numeric: tabular-nums;
}
.dsh-codex-badge-diag-error {
  border-color: var(--dsw-alias-state-error-primary, #b42318);
  color: var(--dsw-alias-state-error-primary, #b42318);
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary, #b42318) 8%, transparent);
}
.dsh-codex-badge-diag-warn {
  border-color: var(--dsw-alias-state-warn-label, #d97706);
  color: var(--dsw-alias-state-warn-label, #b45309);
  background: color-mix(in srgb, var(--dsw-alias-state-warn-label, #d97706) 10%, transparent);
}
.dsh-codex-badge-diag-info {
  border-color: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary, #2563eb));
  color: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary, #2563eb));
  background: color-mix(in srgb, var(--dsw-alias-state-business-primary, #2563eb) 8%, transparent);
}
.dsh-codex-workspace-guide {
  margin-top: 2px;
  padding-top: 6px;
  border-top: 0.5px solid var(--dsw-alias-border-l2);
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-label-secondary);
  min-width: 0;
  overflow-wrap: anywhere;
}
.dsh-codex-workspace-guide > summary.dsh-codex-workspace-guide-summary {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  cursor: pointer;
  font-size: 12px;
  line-height: 18px;
  font-weight: 500;
  color: var(--dsw-alias-label-tertiary);
}
.dsh-codex-workspace-guide-body {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-top: 6px;
  padding-left: 8px;
  border-left: 1.5px solid var(--dsw-alias-border-l2);
  color: var(--dsw-alias-label-secondary);
  min-width: 0;
  overflow-wrap: anywhere;
}
.dsh-google-oauth-details {
  margin-top: 2px;
  padding-top: 6px;
  border-top: 0.5px solid var(--dsw-alias-border-l2);
  min-width: 0;
}
.dsh-google-oauth-summary {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  cursor: pointer;
  font-size: 12px;
  line-height: 18px;
  font-weight: 500;
  color: var(--dsw-alias-label-tertiary);
}
.dsh-google-oauth-body {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-top: 6px;
  padding-left: 8px;
  border-left: 1.5px solid var(--dsw-alias-border-l2);
  min-width: 0;
  overflow-wrap: anywhere;
}
.dsh-codex-diagnostics {
  margin-top: 2px;
  padding-top: 6px;
  border-top: 0.5px solid var(--dsw-alias-border-l2);
  min-width: 0;
}
.dsh-codex-diagnostics > summary {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px 8px;
  cursor: pointer;
  font-size: 12px;
  line-height: 18px;
  font-weight: 500;
  color: var(--dsw-alias-label-tertiary);
}
.dsh-codex-diag-body {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-top: 6px;
  padding-left: 8px;
  border-left: 1.5px solid var(--dsw-alias-border-l2);
  min-width: 0;
  overflow-wrap: anywhere;
}
.dsh-codex-diag-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 6px 8px;
  min-width: 0;
}
.dsh-codex-diag-detail {
  margin: 0;
  padding: 6px 8px;
  border-radius: 6px;
  background: var(--dsw-alias-bg-layer-2);
  border: 0.5px solid var(--dsw-alias-border-l2);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 11px;
  line-height: 16px;
  color: var(--dsw-alias-label-secondary);
  overflow-wrap: anywhere;
  word-break: break-word;
}
.dsh-codex-manager-meta {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px 10px;
  border-radius: var(--dsw-radius-md, 10px);
  border: 0.5px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-1);
  min-width: 0;
  max-width: 100%;
  box-sizing: border-box;
}
.dsh-codex-account-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 10px;
  min-width: 0;
  max-width: 100%;
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-label-secondary);
}
.dsh-codex-meta-item {
  min-width: 0;
  max-width: 100%;
  overflow-wrap: anywhere;
  word-break: break-word;
}
.dsh-codex-badge-muted {
  color: var(--dsw-alias-label-tertiary);
  background: var(--dsw-alias-bg-layer-1);
}
.dsh-codex-account-diags {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
  max-width: 100%;
}
.dsh-codex-account-diag {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 6px 8px;
  min-width: 0;
  max-width: 100%;
  padding: 6px 8px;
  border-radius: var(--dsw-radius-md, 8px);
  border: 0.5px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-1);
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-label-secondary);
  overflow-wrap: anywhere;
  word-break: break-word;
}
.dsh-codex-account-diag > span {
  flex: 1 1 160px;
  min-width: 0;
  overflow-wrap: anywhere;
}
.dsh-codex-account-diag-warn {
  border-color: var(--dsw-alias-state-warn-label, #d97706);
  background: color-mix(in srgb, var(--dsw-alias-state-warn-label, #d97706) 8%, transparent);
}
.dsh-codex-account-diag-error {
  border-color: var(--dsw-alias-state-error-primary, #b42318);
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary, #b42318) 8%, transparent);
  color: var(--dsw-alias-state-error-primary, #b42318);
}
.dsh-codex-error-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 6px 8px;
  min-width: 0;
  max-width: 100%;
}
.dsh-codex-error-row > span {
  flex: 1 1 160px;
  min-width: 0;
  overflow-wrap: anywhere;
}
.dsh-codex-workspaces {
  margin-top: 2px;
  padding-top: 6px;
  border-top: 0.5px solid var(--dsw-alias-border-l2);
  min-width: 0;
  max-width: 100%;
  box-sizing: border-box;
  overflow-wrap: anywhere;
}
.dsh-codex-workspaces-summary {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px 8px;
  cursor: pointer;
  min-width: 0;
}
.dsh-codex-workspaces-body {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-top: 6px;
  padding-left: 8px;
  border-left: 1.5px solid var(--dsw-alias-border-l2);
  min-width: 0;
}
.dsh-codex-workspaces-header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 4px 8px;
  min-width: 0;
}
.dsh-codex-workspaces-title {
  font-size: 12px;
  line-height: 18px;
  font-weight: 500;
  color: var(--dsw-alias-label-tertiary);
}
.dsh-codex-workspace-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.dsh-codex-workspace-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 4px 8px;
  min-width: 0;
  max-width: 100%;
  padding: 4px 0;
  border-bottom: 0.5px solid var(--dsw-alias-border-l2);
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-label-primary);
  overflow-wrap: anywhere;
  word-break: break-word;
}
.dsh-codex-workspace-item:last-child {
  border-bottom: 0;
  padding-bottom: 0;
}
.dsh-codex-workspace-title {
  flex: 1 1 120px;
  min-width: 0;
  font-weight: 500;
  overflow-wrap: anywhere;
  word-break: break-word;
}
.dsh-subscriptions-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 6px 12px;
  min-width: 0;
}
.dsh-subscriptions-toolbar-summary {
  font-size: 12px;
  line-height: 18px;
  font-weight: 500;
  color: var(--dsw-alias-label-tertiary);
}
.dsh-subscriptions-toolbar-actions {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}
.dsh-subscriptions-display-toggle[aria-expanded="true"] {
  background: var(--dsw-alias-interactive-bg-active, var(--dsw-alias-bg-layer-2));
  border-color: var(--dsw-alias-state-business-primary, var(--dsw-alias-label-primary));
}
.dsh-subscriptions-display-panel {
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-xl, 16px);
  background: var(--dsw-alias-card-fill, var(--dsw-alias-bg-layer-1));
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}
.dsh-subscriptions-display-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 6px 10px;
  min-width: 0;
}
.dsh-subscriptions-display-header-actions {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}
.dsh-subscriptions-display-list {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.dsh-subscriptions-display-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 6px 10px;
  padding: 7px 0;
  border-top: 0.5px solid var(--dsw-alias-border-l2);
  min-width: 0;
}
.dsh-subscriptions-display-identity {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  flex: 1 1 150px;
  min-width: 0;
  overflow-wrap: anywhere;
}
.dsh-subscriptions-display-name {
  font-size: 13px;
  line-height: 20px;
  font-weight: 500;
  color: var(--dsw-alias-label-primary);
  overflow-wrap: anywhere;
}
.dsh-subscriptions-display-controls {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  margin-left: auto;
  flex-shrink: 0;
}
.dsh-subscriptions-empty-banner {
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-xl, 16px);
  background: var(--dsw-alias-card-fill, var(--dsw-alias-bg-layer-1));
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}
.dsh-subscriptions-empty-copy {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  overflow-wrap: anywhere;
}
.dsh-subscriptions-empty-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}
.dsh-subscriptions-more-providers {
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-xl, 16px);
  background: var(--dsw-alias-card-fill, var(--dsw-alias-bg-layer-1));
  padding: 10px 14px;
  min-width: 0;
}
.dsh-subscriptions-more-summary {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px 10px;
  cursor: pointer;
  min-width: 0;
}
.dsh-subscriptions-more-title {
  font-size: 13px;
  line-height: 20px;
  font-weight: 500;
  color: var(--dsw-alias-label-primary);
  white-space: nowrap;
}
.dsh-subscriptions-more-preview {
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-label-tertiary);
  min-width: 0;
  overflow-wrap: anywhere;
}
.dsh-subscriptions-more-body {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 8px;
  min-width: 0;
}
.dsh-subscriptions-more-list {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.dsh-subscriptions-more-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 6px 10px;
  padding: 7px 0;
  border-top: 0.5px solid var(--dsw-alias-border-l2);
  min-width: 0;
}
.dsh-subscriptions-more-identity {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  flex: 1 1 150px;
  min-width: 0;
  overflow-wrap: anywhere;
}
.dsh-subscriptions-more-name {
  font-size: 13px;
  line-height: 20px;
  font-weight: 500;
  color: var(--dsw-alias-label-primary);
  overflow-wrap: anywhere;
}
.dsh-subscriptions-more-actions {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  margin-left: auto;
  flex-shrink: 0;
}
.dsh-subscriptions-more-footer {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  padding-top: 6px;
  border-top: 0.5px solid var(--dsw-alias-border-l2);
}
${formScope} .dsh-subscription-account-actions button,
${formScope} .dsh-codex-workspace-guide button,
${formScope} .dsh-subscription-add-account button,
${formScope} .dsh-subscriptions-more-actions button,
${formScope} .dsh-subscriptions-display-controls button {
  gap: 5px;
  white-space: normal;
  text-align: center;
}
@media (max-width: 520px) {
  .dsh-subscription-provider-actions {
    margin-left: 0;
    width: 100%;
  }
  .dsh-subscription-account-details {
    padding-left: 6px;
  }
  .dsh-subscription-account-actions {
    margin-left: 0;
    width: 100%;
    justify-content: flex-end;
  }
  .dsh-subscriptions-more-actions,
  .dsh-subscriptions-display-controls {
    margin-left: 0;
    width: 100%;
    justify-content: flex-end;
  }
  .dsh-codex-diag-row {
    align-items: flex-start;
  }
}
`;
var subscriptionChromeCss = `
.dsh-subscription-usage-pill { corner-shape: round; }
.dsh-subscription-usage-panel {
  --dsw-elevation-stroke-color: var(--dsw-alias-border-l1);
  backdrop-filter: var(--dsw-menu-backdrop-filter, none);
}
.dsh-subscription-speed button:hover:not(:disabled) {
  --dsh-subscription-speed-hover: var(--dsw-alias-interactive-bg-hover);
}
.dsh-subscription-speed button:active:not(:disabled) {
  --dsh-subscription-speed-hover: var(--dsw-alias-interactive-bg-active);
}
.dsh-subscription-speed button:disabled { opacity: 0.4; cursor: default; }
.dsh-subscription-speed button:focus-visible,
.dsh-subscription-usage-pill:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 2px;
}
`;

// vendor/subscriptions/lib/client/SubscriptionTabs.js
var import_jsx_runtime9 = require("react/jsx-runtime");
var import_react7 = require("react");
var EDGE = 44;
var EPSILON = 1;
function revealDelta(el, tab) {
  const viewport = el.getBoundingClientRect();
  const item = tab.getBoundingClientRect();
  const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
  const overflow = maxScroll > EPSILON;
  if (overflow && !tab.previousElementSibling)
    return -el.scrollLeft;
  if (overflow && !tab.nextElementSibling)
    return maxScroll - el.scrollLeft;
  const inset = overflow ? Math.min(EDGE + 4, Math.max(4, (viewport.width - item.width) / 2)) : 4;
  const left = item.left - viewport.left - inset;
  const right = item.right - viewport.right + inset;
  const raw = left < -EPSILON ? left : right > EPSILON ? right : 0;
  return Math.max(-el.scrollLeft, Math.min(maxScroll - el.scrollLeft, raw));
}
function Chevron({ direction }) {
  return (0, import_jsx_runtime9.jsx)("svg", { "aria-hidden": "true", width: "14", height: "14", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.8", strokeLinecap: "round", strokeLinejoin: "round", children: (0, import_jsx_runtime9.jsx)("path", { d: direction === -1 ? "M10 3.5 5.5 8l4.5 4.5" : "M6 3.5 10.5 8 6 12.5" }) });
}
function SubscriptionTabs({ tabs, active, onSelect, prefix, label, scrollLeftLabel, scrollRightLabel, tabRefs }) {
  const internalRefs = (0, import_react7.useRef)({});
  const refs = tabRefs ?? internalRefs;
  const list = (0, import_react7.useRef)(null);
  const track = (0, import_react7.useRef)(null);
  const [edges, setEdges] = (0, import_react7.useState)({ left: false, right: false });
  const updateEdges = (0, import_react7.useCallback)(() => {
    const el = list.current;
    if (!el)
      return;
    const left = el.scrollLeft > EPSILON;
    const right = el.scrollWidth - el.clientWidth - el.scrollLeft > EPSILON;
    setEdges((previous) => previous.left === left && previous.right === right ? previous : { left, right });
  }, []);
  const activeRef = (0, import_react7.useRef)(active);
  activeRef.current = active;
  const tabOrder = tabs.map((tab) => tab.key).join("\0");
  const lastOrderRef = (0, import_react7.useRef)(tabOrder);
  const reveal = (0, import_react7.useCallback)((tab, behavior = "auto") => {
    const el = list.current;
    if (!el || !tab)
      return;
    const delta = revealDelta(el, tab);
    if (Math.abs(delta) > EPSILON)
      el.scrollBy({ left: delta, behavior });
  }, []);
  (0, import_react7.useLayoutEffect)(() => {
    updateEdges();
    let lastWidth = list.current?.clientWidth ?? 0;
    const observer = new ResizeObserver(() => {
      const width = list.current?.clientWidth ?? 0;
      if (width !== lastWidth) {
        lastWidth = width;
        const tab = activeRef.current === void 0 ? void 0 : refs.current?.[activeRef.current];
        if (tab)
          reveal(tab);
      }
      updateEdges();
    });
    if (list.current)
      observer.observe(list.current);
    if (track.current)
      observer.observe(track.current);
    return () => observer.disconnect();
  }, [refs, reveal, updateEdges]);
  (0, import_react7.useLayoutEffect)(() => {
    const orderChanged = lastOrderRef.current !== tabOrder;
    lastOrderRef.current = tabOrder;
    const tab = active === void 0 ? void 0 : refs.current?.[active];
    if (orderChanged || tab !== document.activeElement)
      reveal(tab);
  }, [active, tabOrder, refs, reveal]);
  const scrollTab = (direction) => {
    const el = list.current;
    if (!el || !track.current)
      return;
    const viewport = el.getBoundingClientRect();
    const buttons = Array.from(track.current.children);
    const ordered = direction === 1 ? buttons : buttons.reverse();
    const next = ordered.find((tab) => {
      const rect = tab.getBoundingClientRect();
      const overflows = direction === 1 ? rect.right > viewport.right - EDGE + EPSILON : rect.left < viewport.left + EDGE - EPSILON;
      if (!overflows)
        return false;
      const delta = revealDelta(el, tab);
      return direction === 1 ? delta > EPSILON : delta < -EPSILON;
    });
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    if (next)
      reveal(next, behavior);
    else
      el.scrollTo({ left: direction === 1 ? el.scrollWidth - el.clientWidth : 0, behavior });
  };
  return (0, import_jsx_runtime9.jsxs)("div", { className: "dsh-subscription-tabs-shell", "data-left": edges.left || void 0, "data-right": edges.right || void 0, children: [(0, import_jsx_runtime9.jsx)("button", { type: "button", className: "dsh-subscription-tabs-arrow dsh-subscription-tabs-arrow-left", "aria-label": scrollLeftLabel, disabled: !edges.left, onClick: () => scrollTab(-1), children: (0, import_jsx_runtime9.jsx)(Chevron, { direction: -1 }) }), (0, import_jsx_runtime9.jsx)("div", { className: "dsh-subscription-tabs", ref: list, role: "tablist", "aria-label": label, onScroll: updateEdges, children: (0, import_jsx_runtime9.jsx)("div", { className: "dsh-subscription-tabs-track", role: "presentation", ref: track, children: tabs.map((tab, index) => (0, import_jsx_runtime9.jsx)("button", { type: "button", role: "tab", "data-subscription-provider": tab.provider, id: prefix + "-tab-" + tab.id, ref: (node) => {
    if (node)
      refs.current[tab.key] = node;
    else
      delete refs.current[tab.key];
  }, "aria-controls": prefix + "-panel-" + tab.id, "aria-selected": active === tab.key, "aria-label": tab.ariaLabel, tabIndex: active === tab.key ? 0 : -1, onFocus: (event) => {
    onSelect(tab.key);
    reveal(event.currentTarget, event.currentTarget.matches(":focus-visible") && !window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "smooth" : "auto");
  }, onClick: () => onSelect(tab.key), onKeyDown: (event) => {
    let next = index;
    if (event.key === "ArrowRight")
      next = (index + 1) % tabs.length;
    else if (event.key === "ArrowLeft")
      next = (index + tabs.length - 1) % tabs.length;
    else if (event.key === "Home")
      next = 0;
    else if (event.key === "End")
      next = tabs.length - 1;
    else
      return;
    event.preventDefault();
    refs.current?.[tabs[next].key]?.focus({ preventScroll: true });
  }, children: tab.content ?? tab.label }, tab.key)) }) }), (0, import_jsx_runtime9.jsx)("button", { type: "button", className: "dsh-subscription-tabs-arrow dsh-subscription-tabs-arrow-right", "aria-label": scrollRightLabel, disabled: !edges.right, onClick: () => scrollTab(1), children: (0, import_jsx_runtime9.jsx)(Chevron, { direction: 1 }) })] });
}

// vendor/subscriptions/lib/codex-budget-defaults.js
var CODEX_DEFAULT_MAX_TOKENS = 8192;

// vendor/subscriptions/lib/client/codex-workspace.js
var EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
var INLINE_EMAIL_PATTERN = /([^\s@<>()[\],;:"']+@[^\s@<>()[\],;:"']+\.[^\s@<>()[\],;:"']+)/g;
var UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
var ORG_ID_PATTERN = /^org-[A-Za-z0-9_-]{8,}$/i;
var JWT_PATTERN = /eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{4,}/g;
var SAFE_HINT_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{1,23}$/;
var PLAN_LABELS = {
  free: "Free",
  plus: "Plus",
  pro: "Pro",
  team: "Team",
  enterprise: "Enterprise",
  edu: "Edu",
  business: "Business",
  go: "Go"
};
function normalizeString(value) {
  if (typeof value !== "string")
    return void 0;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : void 0;
}
function isEmailLike(value) {
  const text = normalizeString(value);
  return text !== void 0 && EMAIL_PATTERN.test(text);
}
function translateCodexCopy(t, key, params) {
  let text;
  if (typeof t === "function") {
    try {
      text = t(key, params);
    } catch {
      text = void 0;
    }
  }
  if (typeof text === "string" && text !== "" && text !== key)
    return text;
  let fallback = en[key] ?? key;
  for (const [name, value] of Object.entries(params ?? {})) {
    fallback = fallback.replaceAll(`{${name}}`, String(value));
  }
  return fallback;
}
function sanitizeWorkspaceHint(raw) {
  const text = normalizeString(raw);
  if (text === void 0)
    return void 0;
  const stripped = text.replace(/^#+/, "").trim();
  if (stripped === "" || UUID_PATTERN.test(stripped) || ORG_ID_PATTERN.test(stripped) || JWT_PATTERN.test(stripped)) {
    JWT_PATTERN.lastIndex = 0;
    return void 0;
  }
  JWT_PATTERN.lastIndex = 0;
  return SAFE_HINT_PATTERN.test(stripped) ? stripped : void 0;
}
function formatCodexPlan(raw) {
  const text = normalizeString(raw);
  if (text === void 0)
    return void 0;
  return PLAN_LABELS[text.toLowerCase()] ?? text;
}
function redactDiagnosticText(raw) {
  const text = normalizeString(raw);
  if (text === void 0)
    return void 0;
  let safe = text.replace(JWT_PATTERN, "[redacted-jwt]").replace(/(Bearer\s+)[A-Za-z0-9._~+/=-]{6,}/gi, "$1[redacted]").replace(/\bsk-[A-Za-z0-9_-]{8,}\b/g, "[redacted-key]").replace(/\borg-[A-Za-z0-9_-]{8,}\b/gi, "[redacted-id]").replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi, "[redacted-id]").replace(/([?&](?:code|state|access_token|refresh_token|id_token)=)[^&\s]+/gi, "$1[redacted]");
  JWT_PATTERN.lastIndex = 0;
  if (safe.length > 260)
    safe = `${safe.slice(0, 257)}…`;
  return safe;
}
function sanitizeWorkspaceText(raw, maxLength = 120) {
  const text = normalizeString(raw);
  if (text === void 0)
    return void 0;
  if (UUID_PATTERN.test(text) || ORG_ID_PATTERN.test(text))
    return void 0;
  JWT_PATTERN.lastIndex = 0;
  if (JWT_PATTERN.test(text)) {
    JWT_PATTERN.lastIndex = 0;
    return void 0;
  }
  JWT_PATTERN.lastIndex = 0;
  const safe = redactDiagnosticText(text);
  if (safe === void 0)
    return void 0;
  return safe.length > maxLength ? `${safe.slice(0, maxLength - 1)}…` : safe;
}
function normalizeCodexWorkspaces(rawWorkspaces) {
  if (!Array.isArray(rawWorkspaces) || rawWorkspaces.length === 0)
    return [];
  const result = [];
  const seenHints = /* @__PURE__ */ new Set();
  for (const entry of rawWorkspaces) {
    if (!entry || typeof entry !== "object")
      continue;
    const hint = sanitizeWorkspaceHint(entry.hint);
    const title = sanitizeWorkspaceText(entry.title, 120);
    const role = sanitizeWorkspaceText(entry.role, 40);
    const isDefault = typeof entry.isDefault === "boolean" ? entry.isDefault : void 0;
    if (hint === void 0 && title === void 0 && role === void 0 && isDefault === void 0)
      continue;
    if (hint !== void 0) {
      if (seenHints.has(hint))
        continue;
      seenHints.add(hint);
    }
    result.push({
      ...hint !== void 0 ? { hint } : {},
      ...title !== void 0 ? { title } : {},
      ...role !== void 0 ? { role } : {},
      ...isDefault !== void 0 ? { isDefault } : {}
    });
  }
  return result;
}
function canonicalDiagnosticCode(raw) {
  return raw.trim().replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase().replace(/[\s_]+/g, "-");
}
function expandDiagnosticItems(raw) {
  if (raw === void 0 || raw === null || raw === false || raw === "")
    return [];
  if (Array.isArray(raw))
    return raw.flatMap(expandDiagnosticItems);
  if (typeof raw === "string") {
    const text = normalizeString(raw);
    return text === void 0 ? [] : [{ code: text }];
  }
  if (typeof raw === "object") {
    const record = raw;
    const code = normalizeString(record.code) ?? normalizeString(record.kind) ?? normalizeString(record.status) ?? normalizeString(record.reason) ?? normalizeString(record.type);
    const detail = redactDiagnosticText(
      normalizeString(record.detail) ?? normalizeString(record.message) ?? normalizeString(record.error)
    );
    const retryable = record.retryable === true;
    if (code !== void 0)
      return [{ code, detail, retryable }];
    if (detail !== void 0)
      return [{ code: "read-failed", detail, retryable: true }];
  }
  return [];
}
function mapSingleAccountDiagnostic(item, rawPlan, t) {
  const canonical = canonicalDiagnosticCode(item.code);
  switch (canonical) {
    case "ready":
    case "ok":
    case "healthy":
    case "normal":
      return [{
        code: "ready",
        tone: "info",
        retryable: false,
        text: translateCodexCopy(t, "codexDiagnosticReady")
      }];
    case "not-default":
    case "non-default":
    case "secondary":
    case "secondary-account":
      return [{
        code: "not-default",
        tone: "info",
        retryable: false,
        text: translateCodexCopy(t, "codexDiagnosticNotDefault")
      }];
    case "plan-free":
    case "free-plan":
    case "free":
    case "free-account":
    case "plan-free-workspace":
      return [{
        code: "plan-free",
        tone: "warn",
        retryable: false,
        text: translateCodexCopy(t, "codexDiagnosticPlanFree", { plan: rawPlan ?? "free" })
      }];
    case "plan-free-non-default":
    case "non-default-plan-free":
    case "not-default-plan-free":
    case "free-non-default":
      return [
        {
          code: "not-default",
          tone: "info",
          retryable: false,
          text: translateCodexCopy(t, "codexDiagnosticNotDefault")
        },
        {
          code: "plan-free",
          tone: "warn",
          retryable: false,
          text: translateCodexCopy(t, "codexDiagnosticPlanFree", { plan: rawPlan ?? "free" })
        }
      ];
    case "auth-expired":
    case "token-expired":
    case "expired":
    case "reauth-required":
    case "session-expired":
      return [{
        code: "auth-expired",
        tone: "error",
        retryable: true,
        text: translateCodexCopy(t, "codexDiagnosticAuthExpired")
      }];
    case "read-failed":
    case "status-read-failed":
    case "session-read-failed":
    case "account-read-failed":
    case "load-failed":
    case "corrupt-session":
    case "error":
      return [{
        code: "read-failed",
        tone: "error",
        retryable: true,
        text: item.detail !== void 0 ? translateCodexCopy(t, "codexDiagnosticReadFailedDetail", { detail: item.detail }) : translateCodexCopy(t, "codexDiagnosticReadFailed")
      }];
    case "usage-failed":
    case "usage-read-failed":
    case "quota-failed":
    case "quota-read-failed":
      return [{
        code: "usage-failed",
        tone: "error",
        retryable: true,
        text: translateCodexCopy(t, "codexDiagnosticUsageFailed")
      }];
    case "catalog-unavailable":
    case "models-unavailable":
    case "discovery-failed":
      return [{
        code: "catalog-unavailable",
        tone: "warn",
        retryable: true,
        text: translateCodexCopy(t, "codexDiagnosticCatalogUnavailable")
      }];
    case "unknown":
      return [{
        code: "unknown",
        tone: "info",
        retryable: false,
        text: translateCodexCopy(t, "codexDiagnosticUnknownState")
      }];
    default:
      return [{
        code: canonical || item.code,
        tone: item.retryable ? "error" : "info",
        retryable: Boolean(item.retryable),
        text: item.detail !== void 0 ? translateCodexCopy(t, "codexDiagnosticOtherDetail", { code: item.code, detail: item.detail }) : translateCodexCopy(t, "codexDiagnosticOther", { code: item.code })
      }];
  }
}
function extractCodexAccountInfo(account, fallbackAccount, usage, t) {
  const primary = account && typeof account === "object" ? account : {};
  const fallback = fallbackAccount && typeof fallbackAccount === "object" ? fallbackAccount : {};
  const key = normalizeString(primary.key) ?? normalizeString(fallback.key) ?? "";
  const hasExplicitEmail = typeof primary.emailAddress === "string";
  const email = hasExplicitEmail ? isEmailLike(primary.emailAddress) ? normalizeString(primary.emailAddress) : void 0 : (isEmailLike(fallback.emailAddress) ? normalizeString(fallback.emailAddress) : void 0) ?? (isEmailLike(primary.account) ? normalizeString(primary.account) : void 0) ?? (isEmailLike(fallback.account) ? normalizeString(fallback.account) : void 0) ?? (isEmailLike(primary.label) ? normalizeString(primary.label) : void 0);
  const label = normalizeString(primary.accountLabel) ?? normalizeString(fallback.accountLabel) ?? normalizeString(primary.label) ?? normalizeString(primary.account) ?? normalizeString(fallback.account) ?? email ?? key;
  const rawPlan = normalizeString(primary.planType) ?? normalizeString(primary.plan) ?? normalizeString(fallback.planType) ?? normalizeString(fallback.plan) ?? normalizeString(usage?.plan);
  const plan = formatCodexPlan(rawPlan);
  const isDefault = typeof primary.isDefault === "boolean" ? primary.isDefault : typeof fallback.isDefault === "boolean" ? fallback.isDefault : void 0;
  const workspaceHint = sanitizeWorkspaceHint(primary.workspaceHint) ?? sanitizeWorkspaceHint(fallback.workspaceHint);
  const workspaces = normalizeCodexWorkspaces(primary.workspaces !== void 0 ? primary.workspaces : fallback.workspaces);
  const rawDiagnostics = [
    ...expandDiagnosticItems(primary.diagnostic),
    ...expandDiagnosticItems(primary.diagnostics),
    ...primary.diagnostic === void 0 && primary.diagnostics === void 0 ? [...expandDiagnosticItems(fallback.diagnostic), ...expandDiagnosticItems(fallback.diagnostics)] : []
  ];
  const readError = normalizeString(primary.readError) ?? normalizeString(primary.error) ?? normalizeString(fallback.readError) ?? normalizeString(fallback.error);
  if (readError !== void 0) {
    rawDiagnostics.push({ code: "read-failed", detail: redactDiagnosticText(readError), retryable: true });
  }
  const diagnostics = [];
  const seen = /* @__PURE__ */ new Set();
  for (const item of rawDiagnostics) {
    for (const mapped of mapSingleAccountDiagnostic(item, rawPlan, t)) {
      const dedupeKey = `${mapped.code}:${mapped.text}`;
      if (seen.has(dedupeKey))
        continue;
      seen.add(dedupeKey);
      diagnostics.push(mapped);
    }
  }
  if (rawPlan !== void 0 && rawPlan.toLowerCase() === "free" && !diagnostics.some((entry) => entry.code === "plan-free")) {
    diagnostics.push({
      code: "plan-free",
      tone: "warn",
      retryable: false,
      text: translateCodexCopy(t, "codexDiagnosticPlanFree", { plan: rawPlan })
    });
  }
  return {
    key,
    email,
    label,
    rawPlan,
    plan,
    isDefault,
    workspaceHint,
    workspaces,
    diagnostics,
    hasReadError: diagnostics.some((entry) => entry.retryable) || primary.unavailable === true
  };
}
function codexAccountMeta(account, usage) {
  const info = extractCodexAccountInfo(account, void 0, usage);
  return {
    key: info.key,
    email: info.email,
    label: info.label,
    rawPlan: info.rawPlan,
    plan: info.plan,
    isDefault: info.isDefault === true,
    isDefaultKnown: info.isDefault !== void 0,
    workspaceHint: info.workspaceHint
  };
}
function classifyQuotaErrorCategory(message) {
  const text = normalizeString(message)?.toLowerCase() ?? "";
  if (text === "")
    return "unknown";
  if (/\b401\b|unauthoriz|invalid_grant|token\s+expired|expired\s+token|re-?auth|missing_credential|not\s+logged\s+in/.test(text))
    return "auth";
  if (/\b403\b|forbidden|permission|access\s+denied|entitlement|workspace\s+access/.test(text))
    return "permission";
  if (/\b429\b|too\s+many\s+requests|rate[_\s-]?limit|quota[_\s-]?exceeded|limit\s+reached/.test(text))
    return "quota";
  return "unknown";
}
function classifyCodexQuotaDiagnostic({ usage, error, loading = false } = {}) {
  if (loading) {
    return {
      category: "loading",
      tone: "info",
      labelKey: "codexDiagCategoryLoading",
      summaryKey: "codexDiagSummaryLoading",
      inferenceNoteKey: "codexDiagInferenceDisclaimer"
    };
  }
  const safeError = redactDiagnosticText(error);
  if (safeError !== void 0) {
    const category = classifyQuotaErrorCategory(safeError);
    if (category === "auth") {
      return {
        category,
        tone: "error",
        labelKey: "codexDiagCategoryAuth",
        summaryKey: "codexDiagSummaryAuth",
        detail: safeError,
        inferenceNoteKey: "codexDiagInferenceDisclaimer"
      };
    }
    if (category === "permission") {
      return {
        category,
        tone: "error",
        labelKey: "codexDiagCategoryPermission",
        summaryKey: "codexDiagSummaryPermission",
        detail: safeError,
        inferenceNoteKey: "codexDiagInferenceDisclaimer"
      };
    }
    if (category === "quota") {
      return {
        category,
        tone: "warn",
        labelKey: "codexDiagCategoryQuota",
        summaryKey: "codexDiagSummaryQuotaError",
        detail: safeError,
        inferenceNoteKey: "codexDiagInferenceDisclaimer"
      };
    }
    return {
      category: "unknown",
      tone: "warn",
      labelKey: "codexDiagCategoryUnknown",
      summaryKey: "codexDiagSummaryUnknown",
      detail: safeError,
      inferenceNoteKey: "codexDiagInferenceDisclaimer"
    };
  }
  if (usage === void 0) {
    return {
      category: "unknown",
      tone: "info",
      labelKey: "codexDiagCategoryUnknown",
      summaryKey: "codexDiagNotChecked",
      inferenceNoteKey: "codexDiagInferenceDisclaimer"
    };
  }
  if (usage.refreshFailed === true) {
    return {
      category: "unknown",
      tone: "warn",
      labelKey: "codexDiagCategoryUnknown",
      summaryKey: "codexDiagSummaryUnknown",
      inferenceNoteKey: "codexDiagInferenceDisclaimer"
    };
  }
  const windows = Array.isArray(usage.windows) ? usage.windows : [];
  if (windows.length === 0) {
    return {
      category: "unknown",
      tone: "info",
      labelKey: "codexDiagCategoryUnknown",
      summaryKey: "codexDiagSummaryUnknownEmpty",
      inferenceNoteKey: "codexDiagInferenceDisclaimer"
    };
  }
  const exhausted = windows.some((w) => w?.scope === void 0 && Number.isFinite(w.usedPercent) && w.usedPercent >= 100);
  if (exhausted) {
    const credits = usage.credits;
    const hasCredits = credits !== void 0 && credits.overageLimitReached !== true && (credits.unlimited === true || credits.hasCredits === true || Number.isFinite(Number(credits.balance)) && Number(credits.balance) > 0);
    return {
      category: "quota",
      tone: "warn",
      labelKey: "codexDiagCategoryQuota",
      summaryKey: hasCredits ? "codexDiagSummaryQuotaCredits" : "codexDiagSummaryQuotaExhausted",
      inferenceNoteKey: "codexDiagInferenceDisclaimer"
    };
  }
  return {
    category: "ok",
    tone: "info",
    labelKey: "codexDiagCategoryOk",
    summaryKey: "codexDiagSummaryOk",
    inferenceNoteKey: "codexDiagInferenceDisclaimer"
  };
}
function sameEmailWorkspaceCount(accounts) {
  if (!Array.isArray(accounts) || accounts.length < 2)
    return 0;
  const counts = /* @__PURE__ */ new Map();
  for (const account of accounts) {
    const email = extractCodexAccountInfo(account).email?.toLowerCase();
    if (email !== void 0)
      counts.set(email, (counts.get(email) ?? 0) + 1);
  }
  let total = 0;
  for (const count of counts.values()) {
    if (count > 1)
      total += count;
  }
  return total;
}
function hasSameEmailWorkspaces(accounts) {
  return sameEmailWorkspaceCount(accounts) >= 2;
}
function formatCodexConfirmLabel(account, usage, t) {
  const info = extractCodexAccountInfo(account, void 0, usage, t);
  const parts = [info.label || info.email || info.key];
  if (info.plan !== void 0)
    parts.push(info.plan);
  if (info.workspaceHint !== void 0)
    parts.push(translateCodexCopy(t, "codexWorkspaceTag", { hint: info.workspaceHint }));
  return parts.filter(Boolean).join(" · ");
}
function formatCodexTabLabel(account, alias, t) {
  const info = extractCodexAccountInfo(account, void 0, void 0, t);
  const base = normalizeString(alias) ?? info.label ?? info.email ?? info.key;
  const suffix = [];
  if (info.plan !== void 0 && !base.toLowerCase().includes(info.plan.toLowerCase()))
    suffix.push(info.plan);
  if (info.workspaceHint !== void 0 && !base.includes(info.workspaceHint))
    suffix.push(`#${info.workspaceHint}`);
  if (info.isDefault === true)
    suffix.push(translateCodexCopy(t, "defaultBadge"));
  const label = suffix.length > 0 ? `${base} · ${suffix.join(" · ")}` : base;
  const ariaParts = [base];
  if (info.email && info.email !== base)
    ariaParts.push(info.email);
  if (info.plan)
    ariaParts.push(info.plan);
  if (info.workspaceHint)
    ariaParts.push(translateCodexCopy(t, "codexWorkspaceTagAria", { hint: info.workspaceHint }));
  if (info.isDefault === true)
    ariaParts.push(translateCodexCopy(t, "codexAccountDefault"));
  return { label, ariaLabel: ariaParts.join(" — ") };
}
function normalizeEmailKey(raw) {
  const text = normalizeString(raw);
  if (text === void 0 || !EMAIL_PATTERN.test(text))
    return void 0;
  return text.toLowerCase();
}
function maskEmailAddress(raw) {
  const text = normalizeString(raw);
  if (text === void 0 || !EMAIL_PATTERN.test(text))
    return text;
  const at = text.lastIndexOf("@");
  const local = text.slice(0, at);
  const domain = text.slice(at + 1);
  let maskedLocal;
  if (local.length <= 1) {
    maskedLocal = "*";
  } else if (local.length === 2) {
    maskedLocal = `${local[0]}*`;
  } else if (local.length <= 4) {
    maskedLocal = `${local[0]}***${local.slice(-1)}`;
  } else {
    maskedLocal = `${local.slice(0, 2)}***${local.slice(-1)}`;
  }
  if (maskedLocal === local)
    maskedLocal = "***";
  return `${maskedLocal}@${domain}`;
}
function maskEmailInText(raw) {
  const text = normalizeString(raw);
  if (text === void 0)
    return void 0;
  INLINE_EMAIL_PATTERN.lastIndex = 0;
  const masked = text.replace(INLINE_EMAIL_PATTERN, (match) => maskEmailAddress(match) ?? match);
  INLINE_EMAIL_PATTERN.lastIndex = 0;
  return masked;
}
function groupCodexAccountsByEmail(accounts) {
  if (!Array.isArray(accounts) || accounts.length === 0)
    return [];
  const groups = [];
  const byEmail = /* @__PURE__ */ new Map();
  for (const account of accounts) {
    if (!account || typeof account !== "object")
      continue;
    const info = extractCodexAccountInfo(account);
    const emailKey = normalizeEmailKey(info.email);
    if (emailKey !== void 0) {
      let group = byEmail.get(emailKey);
      if (!group) {
        group = {
          id: `email:${emailKey}`,
          emailKey,
          maskedEmail: maskEmailAddress(emailKey),
          accounts: [],
          hasDefault: false
        };
        byEmail.set(emailKey, group);
        groups.push(group);
      }
      group.accounts.push(account);
      if (info.isDefault === true)
        group.hasDefault = true;
    } else {
      groups.push({
        id: `account:${info.key}`,
        emailKey: void 0,
        maskedEmail: void 0,
        accounts: [account],
        hasDefault: info.isDefault === true
      });
    }
  }
  return groups;
}
function summarizeAccountAnomalies({ provider, accounts, usages = {}, usageErrors = {}, t }) {
  if (!Array.isArray(accounts) || accounts.length === 0)
    return void 0;
  const issues = [];
  const seen = /* @__PURE__ */ new Set();
  const pushIssue = (priority, tone, code, labelKey) => {
    const dedupe = `${code}:${labelKey}`;
    if (seen.has(dedupe))
      return;
    seen.add(dedupe);
    issues.push({ priority, tone, code, label: translateCodexCopy(t, labelKey) });
  };
  for (const account of accounts) {
    if (!account || typeof account !== "object")
      continue;
    const usageKey = `${provider}:${account.key}`;
    const usage = usages[usageKey];
    const usageError = usageErrors[usageKey];
    if (provider === "codex") {
      const info = extractCodexAccountInfo(account, void 0, usage, t);
      for (const diag of info.diagnostics) {
        if (diag.code === "auth-expired")
          pushIssue(1, "error", "auth-expired", "accountSummaryAuthExpired");
        else if (diag.code === "read-failed")
          pushIssue(2, "error", "read-failed", "accountSummaryReadFailed");
        else if (diag.code === "usage-failed")
          pushIssue(3, "error", "usage-failed", "accountSummaryUsageError");
        else if (diag.code === "catalog-unavailable")
          pushIssue(6, "warn", "catalog-unavailable", "accountSummaryCatalogUnavailable");
        else if (diag.tone === "error")
          pushIssue(2, "error", diag.code, "accountSummaryReadFailed");
      }
      if (account.unavailable === true)
        pushIssue(2, "error", "read-failed", "accountSummaryReadFailed");
      if (usageError !== void 0 && usageError !== "") {
        const cat = classifyQuotaErrorCategory(usageError);
        if (cat === "auth")
          pushIssue(1, "error", "usage-auth", "accountSummaryAuthError");
        else if (cat === "permission")
          pushIssue(2, "error", "usage-permission", "accountSummaryPermissionError");
        else if (cat === "quota")
          pushIssue(4, "warn", "usage-quota", "accountSummaryQuotaLimit");
        else
          pushIssue(3, "error", "usage-error", "accountSummaryUsageError");
      } else if (usage?.refreshFailed === true) {
        pushIssue(5, "warn", "refresh-failed", "accountSummaryRefreshFailed");
      } else if (usage !== void 0) {
        const diag = classifyCodexQuotaDiagnostic({ usage });
        if (diag.category === "quota" && diag.summaryKey === "codexDiagSummaryQuotaExhausted")
          pushIssue(5, "warn", "quota-exhausted", "accountSummaryQuotaExhausted");
      }
    } else {
      const acctError = normalizeString(account.readError) ?? normalizeString(account.error);
      if (acctError !== void 0 || account.unavailable === true)
        pushIssue(2, "error", "read-failed", "accountSummaryReadFailed");
      if (usageError !== void 0 && usageError !== "")
        pushIssue(3, "error", "usage-error", "accountSummaryUsageError");
      else if (usage?.refreshFailed === true)
        pushIssue(5, "warn", "refresh-failed", "accountSummaryRefreshFailed");
    }
  }
  if (issues.length === 0)
    return void 0;
  issues.sort((a, b) => a.priority - b.priority);
  const primary = issues[0];
  const text = issues.length > 1 ? translateCodexCopy(t, "accountSummaryAnomalyMore", { label: primary.label, more: issues.length - 1 }) : primary.label;
  return {
    code: primary.code,
    tone: primary.tone,
    text,
    count: issues.length
  };
}

// vendor/subscriptions/lib/client/ProviderAccountManager.js
var PROMPT_CACHE_TTLS = ["5m", "1h"];
var { border: border2, stack, actions: actions2 } = dialogLayout;
function diagBadgeClass(tone) {
  if (tone === "error" || tone === "warn" || tone === "info")
    return `dsh-codex-badge dsh-codex-badge-diag-${tone}`;
  return "dsh-codex-badge";
}
function useManagerDialog() {
  const dialog = (0, import_react8.useRef)(null);
  const alive = (0, import_react8.useRef)(true);
  (0, import_react8.useEffect)(() => {
    alive.current = true;
    const element = dialog.current;
    const previous = document.activeElement;
    element.showModal();
    return () => {
      alive.current = false;
      element.close();
      if (previous instanceof HTMLElement && previous.isConnected)
        previous.focus();
    };
  }, []);
  return { dialog, alive };
}
function ProviderAccountManager({ provider, name, accountsVersion, statusAccounts, onAddWorkspace, onRefreshStatus, rpc, t, onClose }) {
  const { dialog, alive } = useManagerDialog();
  const title = (0, import_react8.useId)();
  const description = (0, import_react8.useId)();
  const cacheTtlId = (0, import_react8.useId)();
  const displayNameId = (0, import_react8.useId)();
  const tabIdPrefix = (0, import_react8.useId)();
  const [selectedAccount, setSelectedAccount] = (0, import_react8.useState)();
  const selectedAccountRef = (0, import_react8.useRef)();
  selectedAccountRef.current = selectedAccount;
  const tabRefs = (0, import_react8.useRef)({});
  const restoreAccountFocus = (0, import_react8.useRef)(false);
  const initialized = (0, import_react8.useRef)(false);
  const contextWindowId = (0, import_react8.useId)();
  const outputReserveId = (0, import_react8.useId)();
  const [catalog, setCatalog] = (0, import_react8.useState)();
  const [changes, setChanges] = (0, import_react8.useState)({});
  const [loading, setLoading] = (0, import_react8.useState)(true);
  const [saving, setSaving] = (0, import_react8.useState)(false);
  const [error, setError] = (0, import_react8.useState)("");
  const [saveError, setSaveError] = (0, import_react8.useState)("");
  const [attempt, setAttempt] = (0, import_react8.useState)(0);
  const [modelsDirty, setModelsDirty] = (0, import_react8.useState)(false);
  const [displayName, setDisplayName] = (0, import_react8.useState)("");
  const [nameDirty, setNameDirty] = (0, import_react8.useState)(false);
  const [cacheTtl, setCacheTtl] = (0, import_react8.useState)("");
  const [cacheTtlDirty, setCacheTtlDirty] = (0, import_react8.useState)(false);
  const [contextWindow, setContextWindow] = (0, import_react8.useState)("");
  const [outputReserve, setOutputReserve] = (0, import_react8.useState)("");
  const [contextDirty, setContextDirty] = (0, import_react8.useState)(false);
  const [reserveDirty, setReserveDirty] = (0, import_react8.useState)(false);
  const [budgetSubmitted, setBudgetSubmitted] = (0, import_react8.useState)(false);
  const [diagUsages, setDiagUsages] = (0, import_react8.useState)({});
  const [diagErrors, setDiagErrors] = (0, import_react8.useState)({});
  const [diagLoading, setDiagLoading] = (0, import_react8.useState)({});
  const [defaultOverride, setDefaultOverride] = (0, import_react8.useState)(void 0);
  const [defaultBusyKey, setDefaultBusyKey] = (0, import_react8.useState)(void 0);
  const [defaultErrors, setDefaultErrors] = (0, import_react8.useState)({});
  const [addWorkspaceBusy, setAddWorkspaceBusy] = (0, import_react8.useState)(false);
  const [addWorkspaceError, setAddWorkspaceError] = (0, import_react8.useState)("");
  (0, import_react8.useEffect)(() => {
    setDefaultOverride(void 0);
  }, [statusAccounts, catalog]);
  async function handleSetDefault(accountKey) {
    if (!rpc || defaultBusyKey !== void 0)
      return;
    setDefaultBusyKey(accountKey);
    setDefaultErrors((prev) => {
      if (!(accountKey in prev))
        return prev;
      const next = { ...prev };
      delete next[accountKey];
      return next;
    });
    try {
      await callSubscriptionsAuth(rpc, "setDefault", { provider, account: accountKey });
      if (!alive.current)
        return;
      setDefaultOverride(accountKey);
      if (typeof onRefreshStatus === "function")
        await onRefreshStatus();
      else
        setAttempt((value) => value + 1);
    } catch (err) {
      if (alive.current) {
        const rawMsg = err instanceof Error ? err.message : String(err);
        const msg = provider === "codex" ? redactDiagnosticText(rawMsg) ?? rawMsg : rawMsg;
        setDefaultErrors((prev) => ({ ...prev, [accountKey]: translateCodexCopy(t, "codexSetDefaultFailed", { message: msg }) }));
      }
    } finally {
      if (alive.current)
        setDefaultBusyKey(void 0);
    }
  }
  async function handleAddWorkspace() {
    if (addWorkspaceBusy)
      return;
    setAddWorkspaceError("");
    if (typeof onAddWorkspace === "function") {
      onAddWorkspace();
      return;
    }
    if (!rpc)
      return;
    setAddWorkspaceBusy(true);
    try {
      const response = await callSubscriptionsAuth(rpc, "login", { provider: "codex" });
      if (typeof response?.authorizeUrl === "string" && response.authorizeUrl !== "")
        window.open(response.authorizeUrl, "_blank", "noopener");
    } catch (err) {
      if (alive.current) {
        const rawMsg = err instanceof Error ? err.message : String(err);
        setAddWorkspaceError(redactDiagnosticText(rawMsg) ?? rawMsg);
      }
    } finally {
      if (alive.current)
        setAddWorkspaceBusy(false);
    }
  }
  const saveLock = (0, import_react8.useRef)(false);
  const editor = (0, import_react8.useRef)(null);
  (0, import_react8.useEffect)(() => {
    if (provider !== "codex" || !rpc || !catalog)
      return;
    const initial = {};
    for (const account of catalog.accounts) {
      const cached = readUsageCache(rpc, `codex:${account.key}`);
      if (cached)
        initial[account.key] = cached;
    }
    if (Object.keys(initial).length > 0)
      setDiagUsages((prev) => ({ ...initial, ...prev }));
    return subscribeUsage(rpc, (usageKey, usage) => {
      if (!alive.current || !usageKey.startsWith("codex:"))
        return;
      const accountKey = usageKey.slice("codex:".length);
      setDiagUsages((prev) => ({ ...prev, [accountKey]: usage }));
      if (!usage.refreshFailed) {
        setDiagErrors((prev) => {
          if (!(accountKey in prev))
            return prev;
          const next = { ...prev };
          delete next[accountKey];
          return next;
        });
      }
    });
  }, [provider, rpc, catalog]);
  async function refreshCodexDiagnostic(accountKey) {
    if (!rpc || diagLoading[accountKey])
      return;
    setDiagLoading((prev) => ({ ...prev, [accountKey]: true }));
    try {
      const usage = await callSubscriptionsAuth(rpc, "usage", { provider: "codex", account: accountKey, force: true });
      if (!alive.current)
        return;
      setDiagUsages((prev) => ({ ...prev, [accountKey]: usage }));
      setDiagErrors((prev) => {
        const next = { ...prev };
        delete next[accountKey];
        return next;
      });
    } catch (err) {
      if (alive.current)
        setDiagErrors((prev) => ({ ...prev, [accountKey]: err instanceof Error ? err.message : String(err) }));
    } finally {
      if (alive.current)
        setDiagLoading((prev) => ({ ...prev, [accountKey]: false }));
    }
  }
  function applyCatalog(data) {
    if (!initialized.current) {
      setDisplayName(data.settings.displayName ?? "");
      setCacheTtl(data.settings.promptCacheTtl ?? "");
      setContextWindow(data.settings.contextWindow?.toString() ?? "");
      setOutputReserve(data.settings.defaultMaxTokens?.toString() ?? "");
      initialized.current = true;
    }
    const previous = selectedAccountRef.current;
    if (previous !== void 0 && !data.accounts.some((account) => account.key === previous)) {
      const focus = document.activeElement;
      const oldTab = tabRefs.current[previous];
      const oldPanel = oldTab?.getAttribute("aria-controls");
      restoreAccountFocus.current = focus === oldTab || !!(oldPanel && document.getElementById(oldPanel)?.contains(focus));
      setSelectedAccount(data.accounts[0]?.key);
    } else if (previous === void 0)
      setSelectedAccount(data.accounts[0]?.key);
    setCatalog(data);
  }
  (0, import_react8.useEffect)(() => {
    let current = true;
    setLoading(true);
    setError("");
    void callSubscriptionsAuth(rpc, "providerSettings", { provider }).then((data) => {
      if (current)
        applyCatalog(data);
    }).catch((error2) => {
      if (current)
        setError(t("accountsLoadFailed", { message: error2 instanceof Error ? error2.message : String(error2) }));
    }).finally(() => {
      if (current)
        setLoading(false);
    });
    return () => {
      current = false;
    };
  }, [provider, rpc, attempt, accountsVersion]);
  (0, import_react8.useLayoutEffect)(() => {
    if (!restoreAccountFocus.current)
      return;
    restoreAccountFocus.current = false;
    if (selectedAccount !== void 0 && tabRefs.current[selectedAccount])
      tabRefs.current[selectedAccount].focus();
    else
      dialog.current?.querySelector("header button")?.focus();
  }, [catalog, selectedAccount]);
  function parseBudget(value) {
    if (!/^[0-9]+$/.test(value))
      return void 0;
    const parsed = Number(value);
    return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : void 0;
  }
  const contextInvalid = contextWindow !== "" && parseBudget(contextWindow) === void 0;
  const reserveInvalid = outputReserve !== "" && parseBudget(outputReserve) === void 0;
  function edit(key, next) {
    setChanges((current) => ({ ...current, [key]: next }));
  }
  async function save() {
    if (saveLock.current)
      return;
    if (provider === "codex" && (contextInvalid || reserveInvalid)) {
      setBudgetSubmitted(true);
      return;
    }
    const models = editor.current === null ? { efforts: [] } : editor.current.collect();
    if (models === void 0)
      return;
    saveLock.current = true;
    setSaving(true);
    setSaveError("");
    let savedEfforts = 0;
    try {
      for (const { model, effort } of models.efforts) {
        await callSubscriptionsAuth(rpc, "setModelDefault", { provider, model, ...effort ? { effort } : {} });
        savedEfforts++;
        if (!alive.current)
          return;
      }
      const latest = await callSubscriptionsAuth(rpc, "providerSettings", { provider });
      if (!alive.current)
        return;
      const base = models.settings === void 0 ? latest.settings : mergeLatestAccounts(models.settings, latest.settings);
      const { displayName: _staleName, promptCacheTtl: _staleTtl, contextWindow: _staleContext, defaultMaxTokens: _staleReserve, ...rest } = mergeAccountChanges(base, changes);
      const savedName = nameDirty ? displayName.trim() : latest.settings.displayName;
      const savedTtl = cacheTtlDirty ? cacheTtl : latest.settings.promptCacheTtl;
      const savedContext = contextDirty ? parseBudget(contextWindow) : latest.settings.contextWindow;
      const savedReserve = reserveDirty ? parseBudget(outputReserve) : latest.settings.defaultMaxTokens;
      const settings = {
        ...rest,
        ...savedName ? { displayName: savedName } : {},
        ...savedTtl ? { promptCacheTtl: savedTtl } : {},
        ...savedContext === void 0 ? {} : { contextWindow: savedContext },
        ...savedReserve === void 0 ? {} : { defaultMaxTokens: savedReserve }
      };
      await callSubscriptionsAuth(rpc, "setProviderSettings", { provider, settings });
      notifyDisplayNameChange(provider, settings.displayName);
      if (alive.current)
        onClose();
    } catch (error2) {
      if (alive.current) {
        const message = error2 instanceof Error ? error2.message : String(error2);
        setSaveError((savedEfforts ? t("modelsPartialSave") + " " : "") + t("accountsSaveFailed", { message }));
      }
    } finally {
      saveLock.current = false;
      if (alive.current)
        setSaving(false);
    }
  }
  const activeAccount = catalog?.accounts.some((account) => account.key === selectedAccount) ? selectedAccount : catalog?.accounts[0]?.key;
  const statusByKey = new Map((statusAccounts ?? []).map((item) => [item.key, item]));
  const enrichAccount = (account) => {
    const match = statusByKey.get(account.key);
    const mergedIsDefault = defaultOverride !== void 0 ? account.key === defaultOverride : account.isDefault ?? match?.isDefault;
    return {
      ...account,
      emailAddress: account.emailAddress ?? match?.emailAddress,
      account: account.account ?? match?.account,
      accountLabel: account.accountLabel ?? match?.accountLabel,
      planType: account.planType ?? match?.planType,
      plan: account.plan ?? match?.plan,
      workspaceHint: account.workspaceHint ?? match?.workspaceHint,
      workspaces: account.workspaces ?? match?.workspaces,
      isDefault: mergedIsDefault,
      diagnostic: account.diagnostic ?? match?.diagnostic,
      diagnostics: account.diagnostics ?? match?.diagnostics,
      error: account.error ?? match?.error,
      readError: account.readError ?? match?.readError
    };
  };
  const accountId = (key) => Array.from({ length: key.length }, (_, index) => key.charCodeAt(index).toString(16).padStart(4, "0")).join("") || "empty";
  return (0, import_jsx_runtime10.jsxs)("dialog", { className: "dsh-subscription-manager", ref: dialog, "aria-labelledby": title, "aria-describedby": description, onCancel: (event) => {
    if (saveLock.current)
      event.preventDefault();
  }, onClose, style: { width: 900, maxWidth: "calc(100vw - 32px)", maxHeight: "calc(100dvh - 32px)", overflow: "auto" }, children: [(0, import_jsx_runtime10.jsx)("style", { children: providerSettingsCss }), (0, import_jsx_runtime10.jsxs)("div", { style: { ...stack, padding: 20 }, children: [(0, import_jsx_runtime10.jsxs)("header", { style: { ...actions2, justifyContent: "space-between" }, children: [(0, import_jsx_runtime10.jsx)("h2", { id: title, style: { margin: 0 }, children: t("accountsTitle", { provider: name }) }), (0, import_jsx_runtime10.jsx)("button", { type: "button", autoFocus: true, disabled: saving, onClick: onClose, children: t("imageClose") })] }), (0, import_jsx_runtime10.jsx)("p", { id: description, className: "dsh-subscription-hint", children: t("accountsHint") }), error && (0, import_jsx_runtime10.jsx)("p", { role: "alert", children: error }), loading && (0, import_jsx_runtime10.jsx)("p", { role: "status", className: "dsh-subscription-hint", children: t("accountsLoading") }), !loading && (!catalog || !!error) && (0, import_jsx_runtime10.jsx)("button", { type: "button", onClick: () => setAttempt((value) => value + 1), children: t("modelDefaultsRetry") }), catalog && (0, import_jsx_runtime10.jsxs)("fieldset", { disabled: saving, style: { ...stack, border: 0, margin: 0, padding: 0 }, children: [(0, import_jsx_runtime10.jsxs)("section", { style: { ...stack, gap: 6, paddingBottom: 8 }, children: [(0, import_jsx_runtime10.jsxs)("div", { style: { ...actions2, gap: 4 }, children: [(0, import_jsx_runtime10.jsx)("label", { htmlFor: displayNameId, children: (0, import_jsx_runtime10.jsx)("strong", { children: t("subscriptionDisplayName") }) }), (0, import_jsx_runtime10.jsx)(SettingHelp, { title: t("subscriptionDisplayName"), hint: t("subscriptionDisplayNameHint"), t, portal: false })] }), (0, import_jsx_runtime10.jsxs)("div", { style: actions2, children: [(0, import_jsx_runtime10.jsx)("input", { id: displayNameId, maxLength: 80, value: displayName, placeholder: name, style: { flex: "1 1 200px" }, onChange: (event) => {
    setDisplayName(event.target.value);
    setNameDirty(true);
  } }), (0, import_jsx_runtime10.jsx)("button", { type: "button", disabled: !displayName, onClick: () => {
    setDisplayName("");
    setNameDirty(true);
  }, children: t("displayNameReset") })] })] }), provider === "claude" && (0, import_jsx_runtime10.jsxs)("section", { style: { ...stack, gap: 6, paddingBottom: 8 }, children: [(0, import_jsx_runtime10.jsx)("label", { htmlFor: cacheTtlId, children: (0, import_jsx_runtime10.jsx)("strong", { children: t("claudePromptCacheTtl") }) }), (0, import_jsx_runtime10.jsxs)("select", { id: cacheTtlId, value: cacheTtl, style: { justifySelf: "start" }, onChange: (event) => {
    setCacheTtl(event.target.value);
    setCacheTtlDirty(true);
  }, children: [(0, import_jsx_runtime10.jsx)("option", { value: "", children: t("claudePromptCacheTtlDefault", { ttl: catalog.promptCacheTtlDefault ?? "5m" }) }), PROMPT_CACHE_TTLS.map((ttl) => (0, import_jsx_runtime10.jsx)("option", { value: ttl, children: t(`claudePromptCacheTtl${ttl}`) }, ttl))] }), (0, import_jsx_runtime10.jsx)("small", { className: "dsh-subscription-hint", children: t("claudePromptCacheTtlHint") })] }), catalog.accounts.length === 0 && (0, import_jsx_runtime10.jsx)("p", { className: "dsh-subscription-hint", children: t("accountsEmpty") }), provider === "codex" && (0, import_jsx_runtime10.jsxs)("div", { role: "note", className: "dsh-codex-workspace-guide", children: [(0, import_jsx_runtime10.jsxs)("div", { className: "dsh-codex-diag-row", children: [(0, import_jsx_runtime10.jsx)("span", { children: translateCodexCopy(t, "codexAddWorkspaceHint") }), (0, import_jsx_runtime10.jsxs)("button", { type: "button", "data-codex-add-workspace": "true", disabled: saving || addWorkspaceBusy, onClick: () => {
    void handleAddWorkspace();
  }, children: [(0, import_jsx_runtime10.jsx)(ProviderActionIcon, { icon: "add" }), translateCodexCopy(t, "codexAddWorkspace")] })] }), addWorkspaceError && (0, import_jsx_runtime10.jsx)("p", { role: "alert", children: addWorkspaceError })] }), catalog.accounts.length > 0 && (0, import_jsx_runtime10.jsx)(SubscriptionTabs, { prefix: tabIdPrefix, label: t("accountsTabs"), scrollLeftLabel: t("scrollAccountsLeft"), scrollRightLabel: t("scrollAccountsRight"), active: activeAccount, onSelect: setSelectedAccount, tabRefs, tabs: catalog.accounts.map((rawAccount) => {
    const account = enrichAccount(rawAccount);
    const alias = (changes[account.key] ?? catalog.settings.accounts?.[account.key])?.alias?.trim();
    if (provider === "codex" || account.workspaceHint !== void 0) {
      const tab = formatCodexTabLabel(account, alias, t);
      return { key: account.key, id: accountId(account.key), label: tab.label, ariaLabel: tab.ariaLabel };
    }
    return {
      key: account.key,
      id: accountId(account.key),
      label: alias || account.label,
      ariaLabel: alias ? alias + " — " + account.label : account.label
    };
  }) }), catalog.accounts.map((rawAccount) => {
    const account = enrichAccount(rawAccount);
    const preferences = changes[account.key] ?? catalog.settings.accounts?.[account.key] ?? {};
    const selected = accountPoolSelection(preferences, account.models);
    const models = accountModelRows(account, preferences).sort((a, b) => b.name.localeCompare(a.name, void 0, { sensitivity: "base", numeric: true }) || b.id.localeCompare(a.id));
    const usage = diagUsages[account.key];
    const codexInfo = provider === "codex" ? extractCodexAccountInfo(account, void 0, usage, t) : void 0;
    const meta = codexInfo ?? codexAccountMeta(account, usage);
    const codexDiag = provider === "codex" ? classifyCodexQuotaDiagnostic({ usage, error: diagErrors[account.key], loading: diagLoading[account.key] === true }) : void 0;
    const defaultErr = defaultErrors[account.key];
    return (0, import_jsx_runtime10.jsx)("div", { role: "tabpanel", id: `${tabIdPrefix}-panel-${accountId(account.key)}`, "aria-labelledby": `${tabIdPrefix}-tab-${accountId(account.key)}`, hidden: activeAccount !== account.key, tabIndex: 0, "data-account-key": account.key, children: (0, import_jsx_runtime10.jsxs)("fieldset", { style: { ...stack, border: border2, borderRadius: "var(--dsw-radius-lg, 12px)", padding: 14, margin: 0 }, children: [(0, import_jsx_runtime10.jsx)("legend", { style: { padding: "0 6px", overflowWrap: "anywhere", maxWidth: "100%" }, children: provider === "codex" ? codexInfo.label || account.label : account.label }), (provider === "codex" || meta.workspaceHint !== void 0) && (0, import_jsx_runtime10.jsxs)("div", { className: "dsh-codex-manager-meta", children: [(0, import_jsx_runtime10.jsxs)("div", { className: "dsh-codex-diag-row", children: [(0, import_jsx_runtime10.jsx)("strong", { children: t("codexManagerWorkspaceMeta") }), (0, import_jsx_runtime10.jsxs)("span", { className: "dsh-codex-badges", children: [provider === "codex" && codexInfo.isDefault !== void 0 ? (0, import_jsx_runtime10.jsx)("span", { className: codexInfo.isDefault ? "dsh-codex-badge dsh-codex-badge-default" : "dsh-codex-badge dsh-codex-badge-muted", children: translateCodexCopy(t, codexInfo.isDefault ? "codexAccountDefault" : "codexAccountNonDefault") }) : meta.isDefault && (0, import_jsx_runtime10.jsx)("span", { className: "dsh-codex-badge dsh-codex-badge-default", children: t("defaultBadge") }), meta.plan !== void 0 && (0, import_jsx_runtime10.jsx)("span", { className: "dsh-codex-badge dsh-codex-badge-plan", children: meta.plan }), meta.workspaceHint !== void 0 && (0, import_jsx_runtime10.jsx)("span", { className: "dsh-codex-badge dsh-codex-badge-workspace", "aria-label": t("codexWorkspaceTagAria", { hint: meta.workspaceHint }), title: t("codexWorkspaceTagAria", { hint: meta.workspaceHint }), children: t("codexWorkspaceTag", { hint: meta.workspaceHint }) })] }), provider === "codex" && codexInfo.isDefault === false && (0, import_jsx_runtime10.jsx)("button", { type: "button", "data-codex-set-default": "true", disabled: saving || defaultBusyKey === account.key, onClick: () => {
      void handleSetDefault(account.key);
    }, children: t("setDefault") })] }), provider === "codex" && (0, import_jsx_runtime10.jsxs)("div", { className: "dsh-codex-account-meta", children: [(0, import_jsx_runtime10.jsx)("span", { className: "dsh-codex-meta-item", children: codexInfo.email !== void 0 ? translateCodexCopy(t, "codexAccountEmail", { email: codexInfo.email }) : translateCodexCopy(t, "codexAccountEmailMissing") }), (0, import_jsx_runtime10.jsx)("span", { className: "dsh-codex-meta-item", children: codexInfo.rawPlan !== void 0 ? translateCodexCopy(t, "codexAccountPlan", { plan: codexInfo.rawPlan }) : translateCodexCopy(t, "codexAccountPlanUnknown") }), codexInfo.workspaceHint !== void 0 && (0, import_jsx_runtime10.jsx)("span", { className: "dsh-codex-meta-item", children: t("codexWorkspaceTag", { hint: codexInfo.workspaceHint }) })] }), provider === "codex" && codexInfo.workspaces.length > 0 && (0, import_jsx_runtime10.jsxs)("details", { className: "dsh-codex-workspaces", "data-codex-known-workspaces": "true", children: [(0, import_jsx_runtime10.jsx)("summary", { className: "dsh-codex-workspaces-summary", children: (0, import_jsx_runtime10.jsx)("span", { className: "dsh-codex-workspaces-title", children: translateCodexCopy(t, "codexKnownWorkspacesCount", { count: codexInfo.workspaces.length }) }) }), (0, import_jsx_runtime10.jsxs)("div", { className: "dsh-codex-workspaces-body", children: [(0, import_jsx_runtime10.jsx)("small", { className: "dsh-subscription-hint", children: translateCodexCopy(t, "codexKnownWorkspacesNote") }), (0, import_jsx_runtime10.jsx)("ul", { className: "dsh-codex-workspace-list", children: codexInfo.workspaces.map((ws, wsIndex) => (0, import_jsx_runtime10.jsxs)("li", { className: "dsh-codex-workspace-item", "data-codex-workspace-item": "true", children: [(0, import_jsx_runtime10.jsx)("span", { className: "dsh-codex-workspace-title", children: ws.title ?? translateCodexCopy(t, "codexKnownWorkspaceUntitled") }), (0, import_jsx_runtime10.jsxs)("span", { className: "dsh-codex-badges", children: [ws.role !== void 0 && (0, import_jsx_runtime10.jsx)("span", { className: "dsh-codex-badge dsh-codex-badge-muted", "data-codex-workspace-role": "true", children: translateCodexCopy(t, "codexKnownWorkspaceRole", { role: ws.role }) }), ws.isDefault !== void 0 && (0, import_jsx_runtime10.jsx)("span", { className: ws.isDefault ? "dsh-codex-badge dsh-codex-badge-default" : "dsh-codex-badge dsh-codex-badge-muted", "data-codex-workspace-default": String(ws.isDefault), children: translateCodexCopy(t, ws.isDefault ? "codexKnownWorkspaceDefault" : "codexKnownWorkspaceNonDefault") })] })] }, ws.hint ?? `ws-${wsIndex}`)) })] })] }), provider === "codex" && codexInfo.diagnostics.length > 0 && (0, import_jsx_runtime10.jsx)("div", { className: "dsh-codex-account-diags", children: codexInfo.diagnostics.map((diag, diagIndex) => (0, import_jsx_runtime10.jsxs)("div", { className: `dsh-codex-account-diag dsh-codex-account-diag-${diag.tone}`, role: diag.tone === "error" ? "alert" : "note", "data-codex-account-diagnostic": diag.code, children: [(0, import_jsx_runtime10.jsx)("span", { children: diag.text }), diag.retryable && (0, import_jsx_runtime10.jsx)("button", { type: "button", "data-codex-retry-account": "true", onClick: () => {
      setAttempt((value) => value + 1);
      void onRefreshStatus?.();
    }, children: translateCodexCopy(t, "codexStatusRetry") })] }, `${diag.code}-${diagIndex}`)) }), defaultErr && (0, import_jsx_runtime10.jsxs)("div", { role: "alert", className: "dsh-codex-error-row", children: [(0, import_jsx_runtime10.jsx)("span", { children: defaultErr }), (0, import_jsx_runtime10.jsx)("button", { type: "button", disabled: defaultBusyKey === account.key, onClick: () => {
      void handleSetDefault(account.key);
    }, children: translateCodexCopy(t, "codexStatusRetry") })] }), (0, import_jsx_runtime10.jsx)("small", { className: "dsh-subscription-hint", children: t("codexManagerWorkspaceDisplayOnly") })] }), provider === "codex" && codexDiag && (0, import_jsx_runtime10.jsxs)("div", { className: "dsh-codex-manager-meta", "data-codex-diag-category": codexDiag.category, children: [(0, import_jsx_runtime10.jsxs)("div", { className: "dsh-codex-diag-row", children: [(0, import_jsx_runtime10.jsxs)("div", { style: { ...actions2, gap: 6 }, children: [(0, import_jsx_runtime10.jsx)("strong", { children: t("codexDiagToggle") }), (0, import_jsx_runtime10.jsx)("span", { className: diagBadgeClass(codexDiag.tone), "data-codex-diag-badge": codexDiag.category, children: t(codexDiag.labelKey) })] }), (0, import_jsx_runtime10.jsx)("button", { type: "button", disabled: diagLoading[account.key] === true, onClick: () => {
      void refreshCodexDiagnostic(account.key);
    }, children: diagLoading[account.key] === true ? t("codexDiagRefreshing") : t("codexDiagRefresh") })] }), (0, import_jsx_runtime10.jsx)("small", { className: "dsh-subscription-hint", children: t(codexDiag.summaryKey) }), usage && (0, import_jsx_runtime10.jsx)(UsageFreshness, { usage, t }), codexDiag.detail !== void 0 && (0, import_jsx_runtime10.jsx)("p", { className: "dsh-codex-diag-detail", children: codexDiag.detail }), (0, import_jsx_runtime10.jsx)("small", { className: "dsh-subscription-hint", children: t(codexDiag.inferenceNoteKey) })] }), account.unavailable && (0, import_jsx_runtime10.jsxs)("div", { className: "dsh-codex-error-row", children: [(0, import_jsx_runtime10.jsx)("p", { className: "dsh-subscription-hint", children: t("accountsCatalogUnavailable") }), (0, import_jsx_runtime10.jsx)("button", { type: "button", "data-codex-retry-catalog": "true", onClick: () => setAttempt((value) => value + 1), children: translateCodexCopy(t, "codexStatusRetry") })] }), (0, import_jsx_runtime10.jsxs)("label", { style: { ...stack, gap: 6 }, children: [(0, import_jsx_runtime10.jsx)("span", { className: "dsh-subscription-label", children: t("accountsAlias") }), (0, import_jsx_runtime10.jsx)("input", { value: preferences.alias ?? "", placeholder: account.label, onChange: (event) => {
      const next = { ...preferences };
      if (event.target.value.trim())
        next.alias = event.target.value;
      else
        delete next.alias;
      edit(account.key, next);
    } })] }), (0, import_jsx_runtime10.jsxs)("label", { children: [(0, import_jsx_runtime10.jsx)("input", { type: "checkbox", checked: preferences.poolEnabled !== false, onChange: (event) => edit(account.key, { ...preferences, poolEnabled: event.target.checked }) }), " ", t("accountsPoolEnabled")] }), (0, import_jsx_runtime10.jsxs)("label", { children: [(0, import_jsx_runtime10.jsx)("input", { type: "checkbox", checked: preferences.independentEntry === true, onChange: (event) => edit(account.key, { ...preferences, independentEntry: event.target.checked }) }), " ", t("accountsIndependent")] }), (0, import_jsx_runtime10.jsx)("p", { className: "dsh-subscription-hint", children: t("accountsIndependentHint") }), (0, import_jsx_runtime10.jsxs)("details", { children: [(0, import_jsx_runtime10.jsxs)("summary", { style: { cursor: "pointer", fontSize: 13 }, children: [t("accountsModels"), " · ", preferences.poolModels === void 0 ? t("accountsModelsAll") : t("accountsModelsCount", { count: selected.size })] }), (0, import_jsx_runtime10.jsxs)("div", { style: { ...stack, marginTop: 12 }, children: [(0, import_jsx_runtime10.jsx)("p", { className: "dsh-subscription-hint", children: t("accountsModelsHint") }), (0, import_jsx_runtime10.jsxs)("label", { children: [(0, import_jsx_runtime10.jsx)("input", { type: "checkbox", checked: preferences.poolModels === void 0, onChange: (event) => {
      const next = { ...preferences };
      if (event.target.checked)
        delete next.poolModels;
      else
        next.poolModels = account.models.map((model) => model.id);
      edit(account.key, next);
    } }), " ", t("accountsModelsAutomatic")] }), (0, import_jsx_runtime10.jsxs)("div", { style: actions2, children: [(0, import_jsx_runtime10.jsx)("button", { type: "button", onClick: () => edit(account.key, { ...preferences, poolModels: models.map((model) => model.id) }), children: t("modelsSelectAll") }), (0, import_jsx_runtime10.jsx)("button", { type: "button", onClick: () => edit(account.key, { ...preferences, poolModels: [] }), children: t("modelsSelectNone") })] }), (0, import_jsx_runtime10.jsxs)("div", { style: { ...stack, gap: 8, maxHeight: 240, overflowY: "auto" }, children: [models.map((model) => (0, import_jsx_runtime10.jsxs)("label", { style: { overflowWrap: "anywhere" }, children: [(0, import_jsx_runtime10.jsx)("input", { type: "checkbox", checked: selected.has(model.id), onChange: (event) => {
      const next = new Set(selected);
      if (event.target.checked)
        next.add(model.id);
      else
        next.delete(model.id);
      edit(account.key, { ...preferences, poolModels: [...next] });
    } }), " ", model.name, model.unavailable && ` (${t("modelsUnavailable")})`] }, model.id)), models.length === 0 && (0, import_jsx_runtime10.jsx)("p", { className: "dsh-subscription-hint", children: t("accountsNoModels") })] })] })] })] }) }, account.key);
  }), provider === "codex" && (0, import_jsx_runtime10.jsxs)("section", { style: { ...stack, gap: 10, paddingBottom: 8 }, children: [(0, import_jsx_runtime10.jsx)("h3", { style: { margin: 0 }, children: t("codexModelDefaults") }), (0, import_jsx_runtime10.jsxs)("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))", gap: 12, alignItems: "start" }, children: [(0, import_jsx_runtime10.jsxs)("div", { style: { ...stack, gap: 6 }, children: [(0, import_jsx_runtime10.jsxs)("div", { style: { ...actions2, gap: 4 }, children: [(0, import_jsx_runtime10.jsx)("label", { htmlFor: contextWindowId, children: t("codexGlobalContext") }), (0, import_jsx_runtime10.jsx)(SettingHelp, { title: t("codexGlobalContext"), hint: t("codexGlobalContextHint"), t, portal: false })] }), (0, import_jsx_runtime10.jsx)("input", { id: contextWindowId, type: "text", inputMode: "numeric", value: contextWindow, placeholder: t("codexContextDefault"), "aria-describedby": budgetSubmitted && contextInvalid ? contextWindowId + "-error" : void 0, "aria-invalid": budgetSubmitted && contextInvalid || void 0, onChange: (event) => {
    setContextWindow(event.target.value);
    setContextDirty(true);
  } }), budgetSubmitted && contextInvalid && (0, import_jsx_runtime10.jsx)("small", { id: contextWindowId + "-error", role: "alert", children: t("codexBudgetInvalid") })] }), (0, import_jsx_runtime10.jsxs)("div", { style: { ...stack, gap: 6 }, children: [(0, import_jsx_runtime10.jsxs)("div", { style: { ...actions2, gap: 4 }, children: [(0, import_jsx_runtime10.jsx)("label", { htmlFor: outputReserveId, children: t("codexOutputReserve") }), (0, import_jsx_runtime10.jsx)(SettingHelp, { title: t("codexOutputReserve"), hint: t("codexOutputReserveHint"), t, portal: false })] }), (0, import_jsx_runtime10.jsx)("input", { id: outputReserveId, type: "text", inputMode: "numeric", value: outputReserve, placeholder: t("codexBudgetDefault", { value: CODEX_DEFAULT_MAX_TOKENS.toLocaleString() }), "aria-describedby": budgetSubmitted && reserveInvalid ? outputReserveId + "-error" : void 0, "aria-invalid": budgetSubmitted && reserveInvalid || void 0, onChange: (event) => {
    setOutputReserve(event.target.value);
    setReserveDirty(true);
  } }), budgetSubmitted && reserveInvalid && (0, import_jsx_runtime10.jsx)("small", { id: outputReserveId + "-error", role: "alert", children: t("codexBudgetInvalid") })] })] })] })] }), (0, import_jsx_runtime10.jsx)(ProviderModelEditor, { ref: editor, provider, rpc, t, disabled: saving, globalContextWindow: parseBudget(contextWindow), onDirtyChange: setModelsDirty, managed: true, externalCatalog: catalog, externalLoading: loading, onCatalogLoaded: applyCatalog }), (0, import_jsx_runtime10.jsxs)("footer", { style: {
    ...stack,
    gap: 8,
    borderTop: border2,
    padding: "14px 0 8px",
    position: "sticky",
    bottom: 0,
    background: "var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-layer-1))"
  }, children: [saveError && (0, import_jsx_runtime10.jsx)("p", { role: "alert", children: saveError }), (0, import_jsx_runtime10.jsxs)("div", { style: { ...actions2, justifyContent: "flex-end" }, children: [(0, import_jsx_runtime10.jsx)("button", { type: "button", disabled: saving, onClick: onClose, children: t("cancel") }), (0, import_jsx_runtime10.jsx)("button", { type: "button", className: "dsh-subscription-primary", disabled: loading || saving || !Object.keys(changes).length && !modelsDirty && !nameDirty && !cacheTtlDirty && !contextDirty && !reserveDirty, onClick: () => {
    void save();
  }, children: saving ? t("modelDefaultsSaving") : t("modelsSave") })] })] })] })] });
}

// vendor/subscriptions/lib/client/UsageBadgeDisplaySetting.js
var import_jsx_runtime11 = require("react/jsx-runtime");
var import_react9 = require("react");
function SelectChevron() {
  return (0, import_jsx_runtime11.jsx)("svg", { "aria-hidden": "true", className: "dsh-subscription-select-chevron", width: "14", height: "14", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.6", strokeLinecap: "round", strokeLinejoin: "round", children: (0, import_jsx_runtime11.jsx)("path", { d: "m4 6 4 4 4-4" }) });
}
function UsageBadgeDisplaySetting({ t }) {
  const mode = useUsageBadgeMode();
  const quotaMode = useQuotaDisplayMode();
  const [failed, setFailed] = (0, import_react9.useState)(false);
  const badgeId = (0, import_react9.useId)();
  const quotaId = (0, import_react9.useId)();
  return (0, import_jsx_runtime11.jsxs)("div", { className: "dsh-subscription-settings-card", style: styles4.card, children: [(0, import_jsx_runtime11.jsxs)("div", { style: styles4.field, children: [(0, import_jsx_runtime11.jsxs)("div", { style: styles4.labelRow, children: [(0, import_jsx_runtime11.jsx)("label", { htmlFor: badgeId, children: t("usageBadgeDisplay") }), (0, import_jsx_runtime11.jsx)(SettingHelp, { title: t("usageBadgeDisplay"), hint: t("usageBadgeDisplayHint"), t })] }), (0, import_jsx_runtime11.jsxs)("div", { className: "dsh-subscription-select-wrap", children: [(0, import_jsx_runtime11.jsxs)("select", { id: badgeId, className: "dsh-subscription-select", style: styles4.select, "aria-label": t("usageBadgeDisplay"), value: mode, onChange: (event) => {
    const value = event.currentTarget.value;
    if (value !== "recent" && value !== "hidden")
      return;
    try {
      setUsageBadgeMode(value);
      setFailed(false);
    } catch (error) {
      if (!(error instanceof DOMException) || !["SecurityError", "QuotaExceededError"].includes(error.name))
        throw error;
      setFailed(true);
    }
  }, children: [(0, import_jsx_runtime11.jsx)("option", { value: "recent", children: t("usageBadgeDisplayRecent") }), (0, import_jsx_runtime11.jsx)("option", { value: "hidden", children: t("usageBadgeDisplayHidden") })] }), (0, import_jsx_runtime11.jsx)(SelectChevron, {})] })] }), (0, import_jsx_runtime11.jsxs)("div", { style: styles4.field, children: [(0, import_jsx_runtime11.jsxs)("div", { style: styles4.labelRow, children: [(0, import_jsx_runtime11.jsx)("label", { htmlFor: quotaId, children: t("quotaDisplay") }), (0, import_jsx_runtime11.jsx)(SettingHelp, { title: t("quotaDisplay"), hint: t("quotaDisplayHint"), t })] }), (0, import_jsx_runtime11.jsxs)("div", { className: "dsh-subscription-select-wrap", children: [(0, import_jsx_runtime11.jsxs)("select", { id: quotaId, className: "dsh-subscription-select", style: styles4.select, "aria-label": t("quotaDisplay"), value: quotaMode, onChange: (event) => {
    const value = event.currentTarget.value;
    if (value !== "used" && value !== "remaining")
      return;
    try {
      setQuotaDisplayMode(value);
      setFailed(false);
    } catch (error) {
      if (!(error instanceof DOMException) || !["SecurityError", "QuotaExceededError"].includes(error.name))
        throw error;
      setFailed(true);
    }
  }, children: [(0, import_jsx_runtime11.jsx)("option", { value: "used", children: t("quotaUsed") }), (0, import_jsx_runtime11.jsx)("option", { value: "remaining", children: t("quotaRemaining") })] }), (0, import_jsx_runtime11.jsx)(SelectChevron, {})] })] }), failed && (0, import_jsx_runtime11.jsx)("p", { role: "alert", style: { ...styles4.hint, color: "var(--dsw-alias-state-error-primary)" }, children: t("usageBadgeDisplaySaveFailed") })] });
}
var styles4 = {
  card: {
    border: "0.5px solid var(--dsw-alias-settings-card-stroke, var(--dsw-alias-border-l4))",
    borderRadius: "var(--dsw-radius-xl, 20px)",
    background: "var(--dsw-alias-settings-card-fill, var(--dsw-alias-bg-layer-2))",
    padding: "14px 16px",
    display: "flex",
    flexDirection: "column",
    gap: 12
  },
  field: { display: "flex", flexDirection: "column", gap: 6, fontSize: 13, fontWeight: 500, lineHeight: "20px" },
  labelRow: { display: "flex", alignItems: "center", gap: 4 },
  select: { width: "100%" },
  hint: { margin: 0, fontSize: 12, lineHeight: "18px", color: "var(--dsw-alias-label-tertiary)" }
};

// vendor/subscriptions/lib/client/provider-visibility.js
var import_jsx_runtime12 = require("react/jsx-runtime");
var import_react10 = require("react");
var FALLBACK_COPY = {
  modelSelectorVisibility: "Show in model selector",
  modelSelectorVisibilityHint: "Hidden providers keep their accounts and quota; only their models leave the main model picker.",
  modelSelectorVisibilityOn: "Shown",
  modelSelectorVisibilityOff: "Hidden",
  modelSelectorVisibilityPending: "Saving…",
  modelSelectorVisibilityFailed: "Failed to load the visibility state.",
  modelSelectorVisibilityToggleFailed: "Failed to update the visibility state.",
  modelSelectorVisibilityRetry: "Retry"
};
function messageOf(error) {
  if (error instanceof Error)
    return error.message;
  if (typeof error === "string")
    return error;
  return String(error ?? "");
}
function resolveT(t) {
  if (typeof t !== "function")
    return (key) => FALLBACK_COPY[key] ?? key;
  return (key) => {
    let value;
    try {
      value = t(key);
    } catch {
      value = void 0;
    }
    return typeof value === "string" && value !== "" && value !== key ? value : FALLBACK_COPY[key] ?? key;
  };
}
function omit(map, key) {
  if (!(key in map))
    return map;
  const next = { ...map };
  delete next[key];
  return next;
}
function createStore(bridge) {
  const listeners = /* @__PURE__ */ new Set();
  let state = { loading: true, loaded: false, error: void 0, hidden: {}, pending: {}, itemErrors: {} };
  let inflight = null;
  function publish(patch) {
    state = { ...state, ...typeof patch === "function" ? patch(state) : patch };
    for (const listener of [...listeners]) {
      try {
        listener(state);
      } catch {
      }
    }
    return state;
  }
  async function load({ force = false } = {}) {
    if (inflight)
      return inflight;
    if (state.loaded && !force)
      return state;
    publish({ loading: true, error: void 0 });
    inflight = (async () => {
      try {
        const list = await bridge.listProviderVisibility();
        const hidden = {};
        for (const item of Array.isArray(list) ? list : []) {
          if (item && typeof item.provider === "string")
            hidden[item.provider] = Boolean(item.hidden);
        }
        publish({ loading: false, loaded: true, error: void 0, hidden });
      } catch (error) {
        publish({ loading: false, loaded: false, error: messageOf(error) });
      } finally {
        inflight = null;
      }
      return state;
    })();
    return inflight;
  }
  async function setHidden(provider, targetHidden) {
    if (!state.loaded || !Object.hasOwn(state.hidden, provider) || state.pending[provider])
      return state;
    const previous = Boolean(state.hidden[provider]);
    publish((prev) => ({ pending: { ...prev.pending, [provider]: true }, itemErrors: omit(prev.itemErrors, provider) }));
    try {
      const result = await bridge.setProviderVisibility(provider, Boolean(targetHidden));
      const confirmed = result && typeof result.hidden === "boolean" ? result.hidden : Boolean(targetHidden);
      publish((prev) => ({ hidden: { ...prev.hidden, [provider]: confirmed }, pending: omit(prev.pending, provider) }));
    } catch (error) {
      publish((prev) => ({
        hidden: { ...prev.hidden, [provider]: previous },
        pending: omit(prev.pending, provider),
        itemErrors: { ...prev.itemErrors, [provider]: { message: messageOf(error), targetHidden: Boolean(targetHidden) } }
      }));
    }
    return state;
  }
  return {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    load,
    setHidden
  };
}
var stores = /* @__PURE__ */ new WeakMap();
function getStore(bridge) {
  let store = stores.get(bridge);
  if (!store) {
    store = createStore(bridge);
    stores.set(bridge, store);
  }
  return store;
}
var styles5 = {
  row: {
    display: "flex",
    flexDirection: "column",
    gap: 4,
    marginTop: 2,
    paddingTop: 6,
    borderTop: "0.5px solid var(--dsw-alias-border-l2)"
  },
  bar: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: "4px 10px",
    minWidth: 0
  },
  label: { fontSize: 12, lineHeight: "18px", fontWeight: 500, color: "var(--dsw-alias-label-secondary)", minWidth: 0, overflowWrap: "anywhere" },
  switch: {
    flexShrink: 0,
    border: "0.5px solid var(--dsw-alias-border-l2)",
    borderRadius: 999,
    padding: "2px 10px",
    minHeight: 24,
    font: "inherit",
    fontSize: 12,
    lineHeight: "18px",
    cursor: "pointer",
    background: "transparent",
    color: "var(--dsw-alias-label-primary)"
  },
  switchOn: { border: "0.5px solid var(--dsw-alias-border-selected, var(--dsw-alias-state-business-primary))" },
  error: {
    margin: 0,
    fontSize: 12,
    lineHeight: "18px",
    color: "var(--dsw-alias-state-error-primary)"
  }
};
function ProviderVisibilitySwitch({ provider, bridge, t }) {
  const translate = resolveT(t);
  const store = bridge && typeof bridge.listProviderVisibility === "function" ? getStore(bridge) : null;
  const [state, setState] = (0, import_react10.useState)(void 0);
  const [catalog, setCatalog] = (0, import_react10.useState)(null);
  async function refreshCatalog() {
    setCatalog("busy");
    try {
      setCatalog(await bridge.refreshCatalog(provider));
    } catch {
      setCatalog("failed");
    }
  }
  (0, import_react10.useEffect)(() => {
    if (!store)
      return;
    setState(store.getState());
    const off = store.subscribe(setState);
    void store.load();
    return off;
  }, [store]);
  if (!store)
    return null;
  const current = state ?? store.getState();
  const hidden = Boolean(current.hidden[provider]);
  const pending = Boolean(current.pending[provider]);
  const itemError = current.itemErrors[provider];
  const loadError = current.error;
  const label = translate("modelSelectorVisibility");
  const hint = translate("modelSelectorVisibilityHint");
  return (0, import_jsx_runtime12.jsxs)("div", { className: "dsh-subscription-provider-visibility", style: styles5.row, children: [
    (0, import_jsx_runtime12.jsxs)("div", { style: styles5.bar, title: hint, children: [
      (0, import_jsx_runtime12.jsx)("span", { style: styles5.label, children: label }),
      provider === "codex" && !hidden && bridge.refreshCatalog && (0, import_jsx_runtime12.jsx)("button", {
        type: "button",
        style: styles5.switch,
        disabled: pending || !current.loaded || catalog === "busy",
        onClick: refreshCatalog,
        children: translate(catalog === "busy" ? "catalogUpdating" : "catalogUpdate")
      }),
      (0, import_jsx_runtime12.jsx)("button", {
        type: "button",
        role: "switch",
        "aria-checked": !hidden,
        "aria-label": label,
        title: hint,
        disabled: pending || !current.loaded || !Object.hasOwn(current.hidden, provider),
        style: { ...styles5.switch, ...hidden ? void 0 : styles5.switchOn },
        onClick: () => {
          void store.setHidden(provider, !hidden);
        },
        children: pending ? translate("modelSelectorVisibilityPending") : hidden ? translate("modelSelectorVisibilityOff") : translate("modelSelectorVisibilityOn")
      })
    ] }),
    !hidden && catalog !== null && catalog !== "busy" && (0, import_jsx_runtime12.jsx)("span", {
      role: "status",
      style: styles5.label,
      children: catalog === "failed" ? translate("catalogError") : catalog === 0 ? translate("catalogEmpty") : `${translate("catalogReady")} · ${catalog}`
    }),
    loadError && (0, import_jsx_runtime12.jsx)("p", { role: "alert", style: styles5.error, children: [
      translate("modelSelectorVisibilityFailed"),
      " ",
      (0, import_jsx_runtime12.jsx)("button", {
        type: "button",
        onClick: () => {
          void store.load({ force: true });
        },
        children: translate("modelSelectorVisibilityRetry")
      })
    ] }),
    itemError && (0, import_jsx_runtime12.jsx)("p", { role: "alert", style: styles5.error, children: [
      itemError.message || translate("modelSelectorVisibilityToggleFailed"),
      " ",
      (0, import_jsx_runtime12.jsx)("button", {
        type: "button",
        onClick: () => {
          void store.setHidden(provider, itemError.targetHidden);
        },
        children: translate("modelSelectorVisibilityRetry")
      })
    ] })
  ] });
}

// vendor/subscriptions/lib/client/provider-display-preferences.js
var import_react11 = require("react");
var SUBSCRIPTION_PROVIDER_IDS = Object.freeze([
  "codex",
  "claude",
  "grok",
  "copilot",
  "google-ai-ultra"
]);
var VALID_PROVIDER_SET = new Set(SUBSCRIPTION_PROVIDER_IDS);
var PROVIDER_CARD_DISPLAY_KEY = "dsh.subscriptions.providerCardDisplay";
var DISPLAY_EVENT = "dsh:subscriptions:provider-card-display";
var DEFAULT_PROVIDER_CARD_DISPLAY = Object.freeze({
  mode: "auto",
  shown: Object.freeze([]),
  hidden: Object.freeze([])
});
var memoryPref = DEFAULT_PROVIDER_CARD_DISPLAY;
var storageUnavailable = false;
var cachedRaw = "__uninitialized__";
var cachedSnapshot = DEFAULT_PROVIDER_CARD_DISPLAY;
function sanitizeList(list) {
  if (!Array.isArray(list))
    return [];
  const out = [];
  const seen = /* @__PURE__ */ new Set();
  for (const item of list) {
    if (typeof item !== "string" || !VALID_PROVIDER_SET.has(item) || seen.has(item))
      continue;
    seen.add(item);
    out.push(item);
  }
  return out;
}
function sanitizeProviderCardDisplay(raw) {
  if (!raw || typeof raw !== "object")
    return DEFAULT_PROVIDER_CARD_DISPLAY;
  const mode = raw.mode === "all" ? "all" : "auto";
  const shown = sanitizeList(raw.shown);
  const shownSet = new Set(shown);
  const hidden = sanitizeList(raw.hidden).filter((id) => !(mode === "auto" && shownSet.has(id)));
  if (mode === "auto" && shown.length === 0 && hidden.length === 0)
    return DEFAULT_PROVIDER_CARD_DISPLAY;
  return Object.freeze({
    mode,
    shown: Object.freeze(shown),
    hidden: Object.freeze(hidden)
  });
}
function serializePref(pref) {
  if (pref.mode === "auto" && pref.shown.length === 0 && pref.hidden.length === 0)
    return "";
  return JSON.stringify({ mode: pref.mode, shown: pref.shown, hidden: pref.hidden });
}
function isDefaultPref(pref) {
  return pref.mode === "auto" && pref.shown.length === 0 && pref.hidden.length === 0;
}
function cacheSnapshot(rawKey, value) {
  if (cachedRaw === rawKey && cachedSnapshot !== void 0)
    return cachedSnapshot;
  cachedRaw = rawKey;
  cachedSnapshot = value;
  return value;
}
function emitChange() {
  if (typeof window === "undefined")
    return;
  try {
    window.dispatchEvent(new Event(DISPLAY_EVENT));
  } catch {
  }
}
function readProviderCardDisplay() {
  if (typeof window === "undefined")
    return DEFAULT_PROVIDER_CARD_DISPLAY;
  if (storageUnavailable)
    return cacheSnapshot(`mem:${serializePref(memoryPref)}`, memoryPref);
  let raw = null;
  try {
    raw = window.localStorage.getItem(PROVIDER_CARD_DISPLAY_KEY);
  } catch {
    storageUnavailable = true;
    return cacheSnapshot(`mem:${serializePref(memoryPref)}`, memoryPref);
  }
  if (raw === null || raw === "") {
    return cacheSnapshot("default:", DEFAULT_PROVIDER_CARD_DISPLAY);
  }
  if (cachedRaw === `ls:${raw}`)
    return cachedSnapshot;
  try {
    const parsed = JSON.parse(raw);
    const sanitized = sanitizeProviderCardDisplay(parsed);
    return cacheSnapshot(`ls:${raw}`, sanitized);
  } catch {
    return cacheSnapshot(`ls:${raw}`, DEFAULT_PROVIDER_CARD_DISPLAY);
  }
}
function isProviderCardStorageUnavailable() {
  return storageUnavailable;
}
function setProviderCardDisplay(next) {
  const sanitized = sanitizeProviderCardDisplay(next);
  memoryPref = sanitized;
  const serialized = serializePref(sanitized);
  let saved = true;
  if (typeof window !== "undefined") {
    try {
      if (isDefaultPref(sanitized))
        window.localStorage.removeItem(PROVIDER_CARD_DISPLAY_KEY);
      else
        window.localStorage.setItem(PROVIDER_CARD_DISPLAY_KEY, serialized);
      storageUnavailable = false;
      cacheSnapshot(serialized === "" ? "default:" : `ls:${serialized}`, sanitized);
    } catch {
      storageUnavailable = true;
      saved = false;
      cacheSnapshot(`mem:${serialized}`, sanitized);
    }
  } else {
    cacheSnapshot(`mem:${serialized}`, sanitized);
  }
  emitChange();
  return { saved, value: sanitized };
}
function showProviderCard(provider, current = readProviderCardDisplay()) {
  if (!VALID_PROVIDER_SET.has(provider))
    return { saved: true, value: current };
  const base = sanitizeProviderCardDisplay(current);
  const hidden = base.hidden.filter((id) => id !== provider);
  const shown = base.mode === "auto" ? base.shown.includes(provider) ? [...base.shown] : [...base.shown, provider] : [...base.shown];
  return setProviderCardDisplay({ mode: base.mode, shown, hidden });
}
function hideProviderCard(provider, current = readProviderCardDisplay()) {
  if (!VALID_PROVIDER_SET.has(provider))
    return { saved: true, value: current };
  const base = sanitizeProviderCardDisplay(current);
  const shown = base.shown.filter((id) => id !== provider);
  const hidden = base.hidden.includes(provider) ? [...base.hidden] : [...base.hidden, provider];
  return setProviderCardDisplay({ mode: base.mode, shown, hidden });
}
function showAllProviderCards() {
  return setProviderCardDisplay({ mode: "all", shown: [], hidden: [] });
}
function resetProviderCardDisplay() {
  return setProviderCardDisplay(DEFAULT_PROVIDER_CARD_DISPLAY);
}
function subscribeProviderCardDisplay(notify) {
  if (typeof window === "undefined")
    return () => {
    };
  const onStorage = (event) => {
    if (event.key === PROVIDER_CARD_DISPLAY_KEY || event.key === null) {
      storageUnavailable = false;
      notify();
    }
  };
  window.addEventListener(DISPLAY_EVENT, notify);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(DISPLAY_EVENT, notify);
    window.removeEventListener("storage", onStorage);
  };
}
function useProviderCardDisplay() {
  return (0, import_react11.useSyncExternalStore)(
    subscribeProviderCardDisplay,
    readProviderCardDisplay,
    () => DEFAULT_PROVIDER_CARD_DISPLAY
  );
}
function partitionSubscriptionProviders(sortedProviders, statuses = {}, errors = {}, deviceCodes = {}, pref = DEFAULT_PROVIDER_CARD_DISPLAY) {
  const normalized = sanitizeProviderCardDisplay(pref);
  const shownSet = new Set(normalized.shown);
  const hiddenSet = new Set(normalized.hidden);
  const statusLoaded = Object.keys(statuses).length > 0;
  let connectedCount = 0;
  for (const { id } of sortedProviders) {
    if ((statuses[id]?.accounts?.length ?? 0) > 0)
      connectedCount++;
  }
  const hasAnyConnected = connectedCount > 0;
  const visible = [];
  const hidden = [];
  const metaById = {};
  for (const provider of sortedProviders) {
    const { id } = provider;
    const status = statuses[id];
    const connected = (status?.accounts?.length ?? 0) > 0;
    const busy = status?.busy === true;
    const hasError = errors[id] !== void 0 && errors[id] !== "" || status?.oauthError !== void 0 && status.oauthError !== "";
    const hasDeviceCode = deviceCodes[id] !== void 0;
    const locked = connected || busy || hasError || hasDeviceCode;
    const lockReason = connected ? "connected" : busy || hasDeviceCode ? "busy" : hasError ? "error" : null;
    let isVisible;
    if (locked) {
      isVisible = true;
    } else if (!hasAnyConnected) {
      isVisible = !hiddenSet.has(id);
    } else if (normalized.mode === "all") {
      isVisible = !hiddenSet.has(id);
    } else {
      isVisible = shownSet.has(id);
    }
    metaById[id] = { connected, busy, hasError, hasDeviceCode, locked, lockReason, visible: isVisible };
    if (isVisible)
      visible.push(provider);
    else
      hidden.push(provider);
  }
  return {
    visible,
    hidden,
    metaById,
    statusLoaded,
    hasAnyConnected,
    connectedCount,
    isCustomPreference: !isDefaultPref(normalized)
  };
}

// vendor/subscriptions/lib/client/SubscriptionsSection.js
var POLL_INTERVAL_MS = 2e3;
var CLIENT_VERSION_SOURCES = {
  npm: "clientVersionNpm",
  local: "clientVersionLocal",
  fallback: "clientVersionFallback",
  config: "clientVersionConfig"
};
var PROVIDERS = [
  { id: "codex", name: "Codex (ChatGPT)" },
  { id: "claude", name: "Claude" },
  { id: "grok", name: "Grok (X Premium)" },
  { id: "copilot", name: "GitHub Copilot" },
  { id: "google-ai-ultra", name: "Google AI Ultra" }
];
function sortedSubscriptionProviders(statuses) {
  const rank = (status) => hasAccount(status) ? 0 : 1;
  return [...PROVIDERS].sort((a, b) => {
    const order = rank(statuses[a.id]) - rank(statuses[b.id]);
    return order || (statuses[a.id]?.displayName || a.name).localeCompare(statuses[b.id]?.displayName || b.name) || a.id.localeCompare(b.id);
  });
}
function messageOf2(error) {
  return error instanceof Error ? error.message : String(error);
}
function dropStale(map, live) {
  const stale = Object.keys(map).filter((key) => !live.has(key));
  if (stale.length === 0)
    return map;
  const next = { ...map };
  for (const key of stale)
    delete next[key];
  return next;
}
function fallbackTranslate3(key, params) {
  let text = en[key];
  for (const [name, value] of Object.entries(params ?? {})) {
    text = text.replaceAll(`{${name}}`, String(value));
  }
  return text;
}
var styles6 = {
  section: {
    display: "flex",
    flexDirection: "column",
    gap: 12,
    maxWidth: 560,
    color: "var(--dsw-alias-label-primary)"
  },
  intro: { margin: 0, color: "var(--dsw-alias-label-tertiary)", fontSize: 14, lineHeight: "22px" },
  card: {
    border: "0.5px solid var(--dsw-alias-settings-card-stroke, var(--dsw-alias-border-l4))",
    borderRadius: "var(--dsw-radius-xl, 20px)",
    background: "var(--dsw-alias-settings-card-fill, var(--dsw-alias-bg-layer-2))",
    padding: "12px 14px",
    display: "flex",
    flexDirection: "column",
    gap: 6
  },
  proxyCard: {
    padding: "12px 14px",
    display: "flex",
    flexDirection: "column",
    gap: 6
  },
  separator: { borderTop: "0.5px solid var(--dsw-alias-border-l2)" },
  cardHeader: { display: "flex", alignItems: "center", gap: 8 },
  dot: { width: 8, height: 8, borderRadius: "50%", flexShrink: 0 },
  name: { fontWeight: 500, fontSize: 14, lineHeight: "22px", color: "var(--dsw-alias-label-primary)" },
  statusLine: { margin: 0, fontSize: 12, lineHeight: "18px", color: "var(--dsw-alias-label-tertiary)" },
  clientVersion: { fontSize: 12, lineHeight: "18px", color: "var(--dsw-alias-label-tertiary)", fontVariantNumeric: "tabular-nums" },
  errorLine: { margin: 0, fontSize: 12, lineHeight: "18px", color: "var(--dsw-alias-state-error-primary)" },
  actions: { display: "flex", gap: 8, marginTop: 4, alignItems: "center", flexWrap: "wrap" },
  usage: {
    display: "flex",
    flexDirection: "column",
    gap: 6,
    marginTop: 4,
    borderTop: "0.5px solid var(--dsw-alias-border-l2)",
    paddingTop: 8
  },
  usageHeader: { display: "flex", alignItems: "center", flexWrap: "wrap", gap: 6 },
  usageTitle: { fontSize: 12, lineHeight: "18px", fontWeight: 500, color: "var(--dsw-alias-label-secondary)" },
  usagePlan: { fontSize: 12, lineHeight: "18px", color: "var(--dsw-alias-label-tertiary)" },
  usageRow: { display: "flex", flexDirection: "column", gap: 3 },
  usageMeta: {
    display: "flex",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 4,
    fontSize: 12,
    lineHeight: "18px",
    color: "var(--dsw-alias-label-tertiary)"
  },
  accountRow: {
    display: "flex",
    flexDirection: "column",
    gap: 6,
    borderTop: "0.5px solid var(--dsw-alias-border-l2)",
    padding: "10px 0 2px",
    marginTop: 4,
    minWidth: 0
  },
  accountHeader: { display: "flex", alignItems: "center", flexWrap: "wrap", gap: 6 },
  accountName: { fontSize: 13, lineHeight: "20px", fontWeight: 500, color: "var(--dsw-alias-label-primary)", userSelect: "all", overflowWrap: "anywhere", minWidth: 0 },
  starButton: {
    border: "none",
    padding: 0,
    width: 24,
    minHeight: 24,
    font: "inherit",
    fontSize: 14,
    lineHeight: "20px",
    cursor: "pointer",
    color: "var(--dsw-alias-state-warn-label)"
  },
  usageTrack: {
    height: 6,
    borderRadius: 999,
    overflow: "hidden",
    background: "var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-layer-1))",
    border: "0.5px solid var(--dsw-alias-border-l2)"
  },
  usageFill: { height: "100%", borderRadius: 999 },
  deviceCode: {
    marginTop: 4,
    display: "flex",
    flexDirection: "column",
    gap: 6,
    border: "0.5px solid var(--dsw-alias-border-l2)",
    borderRadius: "var(--dsw-radius-lg, 16px)",
    padding: "10px 12px",
    background: "var(--dsw-alias-bg-layer-1)"
  },
  deviceCodeText: {
    fontFamily: "monospace",
    fontSize: 18,
    lineHeight: "24px",
    letterSpacing: 2,
    color: "var(--dsw-alias-label-primary)",
    userSelect: "all"
  },
  proxyField: { display: "flex", flexDirection: "column", gap: 4 },
  proxyLabel: { fontSize: 13, fontWeight: 500, lineHeight: "20px", color: "var(--dsw-alias-label-primary)" },
  proxyInput: { width: "100%" },
  manual: { fontSize: 13, lineHeight: "20px" },
  manualRow: { display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", marginTop: 8 },
  manualInput: { flex: "1 1 200px", minWidth: 0 },
  proxyHint: {
    margin: 0,
    fontSize: 12,
    lineHeight: "18px",
    color: "var(--dsw-alias-label-tertiary)"
  },
  proxyCheck: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    fontSize: 13,
    lineHeight: "20px",
    color: "var(--dsw-alias-label-primary)",
    cursor: "pointer"
  },
  proxyMessage: { margin: 0, fontSize: 12, lineHeight: "18px" },
  proxyActions: { display: "flex", gap: 8, alignItems: "center", justifyContent: "flex-end", marginTop: 2 },
  modalOverlay: {
    position: "fixed",
    inset: 0,
    zIndex: 1e3,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
    background: "var(--dsw-alias-bg-mask-1, #0006)",
    backdropFilter: "var(--dsw-mask-blur, none)"
  },
  modal: {
    width: 460,
    maxWidth: "100%",
    maxHeight: "90vh",
    overflowY: "auto",
    boxSizing: "border-box",
    display: "flex",
    flexDirection: "column",
    gap: 12,
    padding: "16px 18px",
    borderRadius: "var(--dsw-radius-panel, 28px)",
    background: "var(--dsw-alias-bg-layer-2)",
    border: 0,
    boxShadow: "var(--dsw-elevation-prominent)"
  },
  modalHeader: { display: "flex", alignItems: "center", gap: 8 },
  modalTitle: { fontWeight: 500, fontSize: 16, lineHeight: "24px", color: "var(--dsw-alias-label-primary)" },
  warnBanner: {
    display: "flex",
    flexDirection: "column",
    gap: 4,
    marginTop: 4,
    padding: "10px 12px",
    borderRadius: "var(--dsw-radius-lg, 12px)",
    border: "0.5px solid var(--dsw-alias-state-warn-label, #d97706)",
    background: "color-mix(in srgb, var(--dsw-alias-state-warn-label, #d97706) 8%, transparent)"
  },
  warnBannerTitle: {
    fontSize: 12,
    lineHeight: "18px",
    fontWeight: 600,
    color: "var(--dsw-alias-state-warn-label, #b45309)"
  },
  warnBannerBody: {
    margin: 0,
    fontSize: 12,
    lineHeight: "18px",
    color: "var(--dsw-alias-label-secondary)"
  }
};
function dotColor(status) {
  if (status?.busy === true)
    return "var(--dsw-alias-state-warn-label)";
  if ((status?.accounts.length ?? 0) > 0)
    return "var(--dsw-alias-state-success-primary)";
  return "var(--dsw-alias-label-dimmed)";
}
function diagBadgeClass2(tone) {
  if (tone === "error" || tone === "warn" || tone === "info")
    return `dsh-codex-badge dsh-codex-badge-diag-${tone}`;
  return "dsh-codex-badge";
}
function hasAccount(status) {
  return (status?.accounts.length ?? 0) > 0;
}
function GoogleOAuthSettings({ status, rpc, t, refresh }) {
  const [open, setOpen] = (0, import_react12.useState)(false);
  const [clientId, setClientId] = (0, import_react12.useState)("");
  const [clientSecret, setClientSecret] = (0, import_react12.useState)("");
  const [busy, setBusy] = (0, import_react12.useState)(false);
  const [error, setError] = (0, import_react12.useState)("");
  const dialog = (0, import_react12.useRef)(null);
  const title = (0, import_react12.useId)();
  (0, import_react12.useEffect)(() => {
    if (open)
      dialog.current?.showModal();
    else
      dialog.current?.close();
  }, [open]);
  const close = () => {
    setClientSecret("");
    setOpen(false);
  };
  const save = async (clear = false) => {
    setBusy(true);
    setError("");
    try {
      await callSubscriptionsAuth(rpc, "setGoogleOAuth", {
        provider: "google-ai-ultra",
        ...clear ? { clear: true } : { clientId, ...clientSecret.trim() ? { clientSecret } : {} }
      });
      close();
      await refresh();
    } catch (error2) {
      setError(messageOf2(error2));
    } finally {
      setBusy(false);
    }
  };
  const sourceLabels = {
    settings: "googleOAuthSourceSettings",
    config: "googleOAuthSourceConfig",
    env: "googleOAuthSourceEnv",
    default: "googleOAuthSourceDefault"
  };
  const source = status?.oauthSource;
  const canKeepSecret = status?.oauthClientSecretSet && clientId.trim() === status.oauthClientId;
  return (0, import_jsx_runtime13.jsxs)(import_jsx_runtime13.Fragment, { children: [status?.oauthError && (0, import_jsx_runtime13.jsx)("p", { role: "alert", style: styles6.errorLine, children: status.oauthError }), (0, import_jsx_runtime13.jsxs)("details", { className: "dsh-google-oauth-details", children: [(0, import_jsx_runtime13.jsxs)("summary", { className: "dsh-google-oauth-summary", children: [(0, import_jsx_runtime13.jsx)("span", { children: translateCodexCopy(t, "googleOAuthDetailsSummary") }), status?.oauthConfigured && source && (0, import_jsx_runtime13.jsx)("span", { className: "dsh-codex-badge dsh-codex-badge-muted", children: t(sourceLabels[source]) })] }), (0, import_jsx_runtime13.jsxs)("div", { className: "dsh-google-oauth-body", children: [(0, import_jsx_runtime13.jsx)("p", { style: styles6.warnBannerBody, children: t("googleOAuthNotice") }), (0, import_jsx_runtime13.jsxs)("div", { style: styles6.actions, children: [(0, import_jsx_runtime13.jsx)("a", { href: "https://ai.dev/ultra", target: "_blank", rel: "noreferrer", children: t("googlePlans") }), (0, import_jsx_runtime13.jsx)("a", { href: "https://ai.google.dev/gemini-api/terms#unpaid-services", target: "_blank", rel: "noreferrer", children: t("googleTerms") })] }), (0, import_jsx_runtime13.jsxs)("div", { style: styles6.actions, children: [status?.oauthConfigured && source && (0, import_jsx_runtime13.jsx)("span", { style: styles6.statusLine, children: t("googleOAuthConfigured", { source: t(sourceLabels[source]) }) }), (0, import_jsx_runtime13.jsx)("button", { type: "button", "aria-haspopup": "dialog", disabled: status?.busy === true, onClick: () => {
    setClientId(status?.oauthClientId ?? "");
    setClientSecret("");
    setError("");
    setOpen(true);
  }, children: t("googleOAuthEdit") })] })] })] }), (0, import_jsx_runtime13.jsx)("dialog", { ref: dialog, className: "subscriptions-reset-dialog", "aria-labelledby": title, onCancel: (event) => {
    event.preventDefault();
    if (!busy)
      close();
  }, onClose: close, style: { ...styles6.modal, display: open ? "flex" : "none", margin: "auto", color: "var(--dsw-alias-label-primary)" }, children: open && (0, import_jsx_runtime13.jsxs)("form", { style: { display: "grid", gap: 12, width: "100%" }, onSubmit: (event) => {
    event.preventDefault();
    void save();
  }, children: [(0, import_jsx_runtime13.jsx)("h3", { id: title, style: styles6.modalTitle, children: t("googleOAuthTitle") }), (0, import_jsx_runtime13.jsx)("p", { style: styles6.statusLine, children: t("googleOAuthOverrideHelp") }), (0, import_jsx_runtime13.jsxs)("label", { style: { ...styles6.statusLine, display: "grid", gap: 4 }, children: [t("googleOAuthClientId"), (0, import_jsx_runtime13.jsx)("input", { type: "text", value: clientId, onChange: (event) => setClientId(event.target.value), style: styles6.manualInput, autoComplete: "off", spellCheck: false, disabled: busy })] }), (0, import_jsx_runtime13.jsxs)("label", { style: { ...styles6.statusLine, display: "grid", gap: 4 }, children: [t("googleOAuthClientSecret"), (0, import_jsx_runtime13.jsx)("input", { type: "password", value: clientSecret, onChange: (event) => setClientSecret(event.target.value), style: styles6.manualInput, autoComplete: "new-password", disabled: busy, placeholder: canKeepSecret ? t("googleOAuthKeepSecret") : void 0 })] }), error && (0, import_jsx_runtime13.jsx)("p", { role: "alert", style: styles6.errorLine, children: error }), (0, import_jsx_runtime13.jsxs)("div", { className: "dsh-subscription-dialog-actions", style: styles6.actions, children: [(status?.oauthClientId || status?.oauthClientSecretSet) && (0, import_jsx_runtime13.jsx)("button", { type: "button", disabled: busy, onClick: () => {
    void save(true);
  }, children: t("googleOAuthClear") }), (0, import_jsx_runtime13.jsx)("button", { type: "button", disabled: busy, onClick: close, children: t("cancel") }), (0, import_jsx_runtime13.jsx)("button", { className: "dsh-subscription-primary", type: "submit", disabled: busy, children: t("googleOAuthSave") })] })] }) })] });
}
function ClientVersionTag({ clientVersion, t }) {
  if (clientVersion === void 0)
    return null;
  return (0, import_jsx_runtime13.jsx)("span", { style: styles6.clientVersion, title: t("clientVersionHint"), children: t("clientVersion", { version: clientVersion.version, source: t(CLIENT_VERSION_SOURCES[clientVersion.source]) }) });
}
function statusText(t, status) {
  if (status === void 0)
    return t("checking");
  if (status.busy)
    return t("loginInProgress");
  if (status.accounts.length > 0)
    return t("loggedInCount", { count: status.accounts.length });
  return t("notLoggedIn");
}
function usageWindowLabel(t, window2) {
  const base = window2.kind === "session" ? t("usageSession") : window2.kind === "weekly" ? t("usageWeekly") : t("usageWindow");
  return window2.scope !== void 0 && window2.scope !== "" ? `${base} · ${window2.scope}` : base;
}
function usageBarColor(usedPercent) {
  if (!Number.isFinite(usedPercent))
    return "var(--dsw-alias-label-dimmed)";
  if (usedPercent >= 95)
    return "var(--dsw-alias-state-error-primary)";
  if (usedPercent >= 80)
    return "var(--dsw-alias-state-warn-label)";
  return "var(--dsw-alias-state-success-primary)";
}
function proxyStatusText(t, proxy, loadError) {
  if (loadError !== void 0)
    return t("proxyLoadFailed", { message: loadError });
  if (proxy === void 0)
    return t("proxyLoading");
  if (proxy.error !== void 0)
    return t("proxyStatusError", { message: proxy.error });
  if (proxy.enabled)
    return t("proxyStatusEnabled", { url: proxy.url });
  return t("proxyStatusNone");
}
function messageColor(tone) {
  return tone === "error" ? "var(--dsw-alias-state-error-primary)" : "var(--dsw-alias-state-success-primary)";
}
function modelDefaultsSignature(statuses) {
  return PROVIDERS.map(({ id }) => `${id}:${(statuses[id]?.accounts ?? []).map((account) => account.key).sort().join(",")}`).join("|");
}
function SubscriptionsSection(props) {
  const quotaMode = useQuotaDisplayMode();
  const quotaNow = useQuotaClock();
  const displayPref = useProviderCardDisplay();
  const [order, setOrder] = (0, import_react12.useState)(() => {
    try {
      const ids2 = JSON.parse(localStorage.getItem("model-deck.provider-order"));
      return Array.isArray(ids2) ? ids2 : [];
    } catch {
      return [];
    }
  });
  const drag = (0, import_react12.useRef)(null);
  const displayPanelId = (0, import_react12.useId)();
  const accountsSectionId = (0, import_react12.useId)();
  const [displayPanelOpen, setDisplayPanelOpen] = (0, import_react12.useState)(false);
  const [displayStorageWarn, setDisplayStorageWarn] = (0, import_react12.useState)(() => isProviderCardStorageUnavailable());
  const [expandedAccounts, setExpandedAccounts] = (0, import_react12.useState)({});
  const toggleAccountGroup = (0, import_react12.useCallback)((groupKey) => {
    setExpandedAccounts((prev) => ({ ...prev, [groupKey]: !prev[groupKey] }));
  }, []);
  const { rpc, embedded = false, modelDeck, preferencesOpen = false, preferencesId, onClosePreferences, onAccountsChange, accountsTabId, accountsPanelId, accountsHidden = false } = props;
  const t = props.t ?? fallbackTranslate3;
  const [statuses, setStatuses] = (0, import_react12.useState)({});
  const cardRefs = (0, import_react12.useRef)({});
  const focusToRestore = (0, import_react12.useRef)(null);
  const lastAccountsSigRef = (0, import_react12.useRef)(void 0);
  const codexRevision = (0, import_react12.useRef)();
  (0, import_react12.useEffect)(() => {
    const current = statuses.codex;
    if (!current || current.busy || !modelDeck?.refreshCatalog) return;
    const signature = JSON.stringify(current.accounts.map((a) => [a.key, a.expiresAt, a.isDefault]));
    if (signature === codexRevision.current) return;
    if (codexRevision.current === void 0 || !current.accounts.length) {
      codexRevision.current = signature;
      return;
    }
    const timer = setTimeout(() => {
      codexRevision.current = signature;
      void modelDeck.refreshCatalog("codex").catch(() => {
      });
    }, 1200);
    return () => clearTimeout(timer);
  }, [statuses.codex, modelDeck]);
  (0, import_react12.useLayoutEffect)(() => {
    const previous = focusToRestore.current;
    focusToRestore.current = null;
    if (!previous || document.activeElement !== document.body && document.activeElement !== previous.element)
      return;
    if (previous.element.isConnected)
      previous.element.focus();
    else
      cardRefs.current[previous.provider]?.focus();
  }, [statuses]);
  const sortedProviders = sortedSubscriptionProviders(statuses);
  const [actionErrors, setErrors] = (0, import_react12.useState)({});
  const [pollError, setPollError] = (0, import_react12.useState)();
  const errors = pollError ? { ...Object.fromEntries(PROVIDERS.map(({ id }) => [id, pollError])), ...actionErrors } : actionErrors;
  const statusSequence = (0, import_react12.useRef)(0);
  const appliedSequence = (0, import_react12.useRef)(0);
  const [manualDrafts, setManualDrafts] = (0, import_react12.useState)({
    codex: "",
    claude: "",
    grok: "",
    copilot: "",
    "google-ai-ultra": ""
  });
  const [deviceCodes, setDeviceCodes] = (0, import_react12.useState)({});
  const [copiedCode, setCopiedCode] = (0, import_react12.useState)(void 0);
  const [usages, setUsages] = (0, import_react12.useState)({});
  const [usageErrors, setUsageErrors] = (0, import_react12.useState)({});
  const [usageLoading, setUsageLoading] = (0, import_react12.useState)({});
  const [resetConfirmation, setResetConfirmation] = (0, import_react12.useState)();
  const [resetBusy, setResetBusy] = (0, import_react12.useState)(false);
  const [resetAcknowledged, setResetAcknowledged] = (0, import_react12.useState)(false);
  const [resetMessage, setResetMessage] = (0, import_react12.useState)("");
  const [resetAccount, setResetAccount] = (0, import_react12.useState)();
  const resetDialogRef = (0, import_react12.useRef)(null);
  (0, import_react12.useEffect)(() => {
    if (resetConfirmation)
      resetDialogRef.current?.showModal();
    else
      resetDialogRef.current?.close();
  }, [resetConfirmation]);
  const resetInflight = (0, import_react12.useRef)(false);
  const mountedRef = (0, import_react12.useRef)(true);
  const pollersRef = (0, import_react12.useRef)(/* @__PURE__ */ new Map());
  const usageInflightRef = (0, import_react12.useRef)(/* @__PURE__ */ new Set());
  const [proxy, setProxy] = (0, import_react12.useState)(void 0);
  const [proxyLoadError, setProxyLoadError] = (0, import_react12.useState)(void 0);
  const [proxyOpen, setProxyOpen] = (0, import_react12.useState)(false);
  const [managedProvider, setManagedProvider] = (0, import_react12.useState)();
  const [proxyEnabled, setProxyEnabled] = (0, import_react12.useState)(false);
  const [proxyUrl, setProxyUrl] = (0, import_react12.useState)("");
  const [proxyUsername, setProxyUsername] = (0, import_react12.useState)("");
  const [proxyPassword, setProxyPassword] = (0, import_react12.useState)("");
  const [proxyClearPassword, setProxyClearPassword] = (0, import_react12.useState)(false);
  const [proxyBypass, setProxyBypass] = (0, import_react12.useState)("");
  const [proxySaving, setProxySaving] = (0, import_react12.useState)(false);
  const [proxyTesting, setProxyTesting] = (0, import_react12.useState)(false);
  const [proxyMessage, setProxyMessage] = (0, import_react12.useState)(void 0);
  const [proxyTestResult, setProxyTestResult] = (0, import_react12.useState)(void 0);
  const setProviderError = (0, import_react12.useCallback)((provider, message) => {
    if (!mountedRef.current)
      return;
    setErrors((prev) => {
      const next = { ...prev };
      if (message === void 0)
        delete next[provider];
      else
        next[provider] = message;
      return next;
    });
  }, []);
  const stopPolling = (0, import_react12.useCallback)((provider) => {
    const poller = pollersRef.current.get(provider);
    if (poller !== void 0) {
      clearInterval(poller);
      pollersRef.current.delete(provider);
    }
  }, []);
  const refresh = (0, import_react12.useCallback)(async () => {
    if (rpc === void 0)
      return;
    const seq = ++statusSequence.current;
    let response;
    try {
      response = await callSubscriptionsAuth(rpc, "status", {});
    } catch (error) {
      if (mountedRef.current && seq > appliedSequence.current) {
        appliedSequence.current = seq;
        setPollError(messageOf2(error));
      }
      return;
    }
    if (!mountedRef.current || seq <= appliedSequence.current)
      return;
    appliedSequence.current = seq;
    setPollError(void 0);
    const focused = document.activeElement;
    const provider = focused instanceof HTMLElement ? focused.closest("[data-subscription-provider]")?.dataset.subscriptionProvider : void 0;
    focusToRestore.current = focused instanceof HTMLElement && provider ? { element: focused, provider } : null;
    setStatuses(response.providers);
    const accountsSig = modelDefaultsSignature(response.providers);
    if (lastAccountsSigRef.current !== void 0 && lastAccountsSigRef.current !== accountsSig) {
      onAccountsChange?.();
    }
    lastAccountsSigRef.current = accountsSig;
    for (const { id } of PROVIDERS) {
      const status = response.providers[id];
      if (status && !status.busy) {
        stopPolling(id);
        setDeviceCodes((prev) => {
          if (prev[id] === void 0)
            return prev;
          const next = { ...prev };
          delete next[id];
          return next;
        });
      }
    }
  }, [rpc, stopPolling, onAccountsChange]);
  const startPolling = (0, import_react12.useCallback)((provider) => {
    if (pollersRef.current.has(provider))
      return;
    pollersRef.current.set(provider, setInterval(() => {
      void refresh();
    }, POLL_INTERVAL_MS));
  }, [refresh]);
  (0, import_react12.useEffect)(() => {
    mountedRef.current = true;
    void refresh().then(() => {
      if (!mountedRef.current)
        return;
      setStatuses((current) => {
        for (const { id } of PROVIDERS) {
          if (current[id]?.busy === true)
            startPolling(id);
        }
        return current;
      });
    });
    return () => {
      mountedRef.current = false;
      appliedSequence.current = ++statusSequence.current;
      for (const poller of pollersRef.current.values())
        clearInterval(poller);
      pollersRef.current.clear();
    };
  }, [refresh, startPolling]);
  const loadUsage = (0, import_react12.useCallback)(async (provider, account, force = false) => {
    const key = `${provider}:${account}`;
    if (rpc === void 0 || usageInflightRef.current.has(key))
      return;
    usageInflightRef.current.add(key);
    setUsageLoading((prev) => ({ ...prev, [key]: true }));
    try {
      const usage = await callSubscriptionsAuth(rpc, "usage", { provider, account, ...force ? { force: true } : {} });
      if (!mountedRef.current)
        return;
      setUsages((prev) => ({ ...prev, [key]: usage }));
      setUsageErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    } catch (error) {
      if (mountedRef.current)
        setUsageErrors((prev) => ({ ...prev, [key]: messageOf2(error) }));
    } finally {
      usageInflightRef.current.delete(key);
      if (mountedRef.current)
        setUsageLoading((prev) => ({ ...prev, [key]: false }));
    }
  }, [rpc]);
  (0, import_react12.useEffect)(() => {
    if (!rpc)
      return;
    const sync = (key, usage) => {
      const live = PROVIDERS.some(({ id }) => statuses[id]?.accounts.some((account) => `${id}:${account.key}` === key));
      if (!live)
        return;
      setUsages((previous) => ({ ...previous, [key]: usage }));
      if (!usage.refreshFailed)
        setUsageErrors((previous) => {
          const next = { ...previous };
          delete next[key];
          return next;
        });
    };
    const focus = () => {
      for (const { id } of PROVIDERS)
        for (const account of statuses[id]?.accounts ?? []) {
          const key = `${id}:${account.key}`;
          const usage = readUsageCache(rpc, key);
          if (usage)
            sync(key, usage);
        }
    };
    const unsubscribe = subscribeUsage(rpc, sync);
    focus();
    window.addEventListener("focus", focus);
    return () => {
      unsubscribe();
      window.removeEventListener("focus", focus);
    };
  }, [rpc, statuses]);
  async function prepareReset(account) {
    if (!rpc || resetInflight.current)
      return;
    resetInflight.current = true;
    setResetBusy(true);
    setResetAccount(account);
    setResetConfirmation(void 0);
    setResetMessage("");
    try {
      const result = await callSubscriptionsAuth(rpc, "prepareReset", { account });
      setResetAcknowledged(false);
      setResetConfirmation({ ...result, account });
    } catch (error) {
      setResetMessage(messageOf2(error));
    } finally {
      resetInflight.current = false;
      setResetBusy(false);
    }
  }
  async function consumeReset() {
    if (!rpc || !resetConfirmation || !resetAcknowledged || resetInflight.current)
      return;
    const { account, ticket } = resetConfirmation;
    resetInflight.current = true;
    setResetBusy(true);
    setResetConfirmation(void 0);
    try {
      await callSubscriptionsAuth(rpc, "consumeReset", { account, ticket });
      setResetMessage(t("resetUseSuccess"));
    } catch (error) {
      setResetMessage(messageOf2(error));
    } finally {
      await loadUsage("codex", account, true);
      resetInflight.current = false;
      setResetBusy(false);
    }
  }
  (0, import_react12.useEffect)(() => {
    const live = /* @__PURE__ */ new Set();
    for (const { id } of PROVIDERS) {
      if (id === "google-ai-ultra")
        continue;
      for (const account of statuses[id]?.accounts ?? []) {
        const key = `${id}:${account.key}`;
        live.add(key);
        if (usages[key] === void 0 && usageErrors[key] === void 0)
          void loadUsage(id, account.key);
      }
    }
    setUsages((prev) => dropStale(prev, live));
    setUsageErrors((prev) => dropStale(prev, live));
  }, [statuses, usages, usageErrors, loadUsage]);
  const login = (0, import_react12.useCallback)(async (provider, method) => {
    if (rpc === void 0)
      return;
    setProviderError(provider, void 0);
    try {
      const response = await callSubscriptionsAuth(rpc, "login", {
        provider,
        ...method === void 0 ? {} : { method }
      });
      if (typeof response.authorizeUrl === "string" && response.authorizeUrl === "") {
        await refresh();
        return;
      }
      if (typeof response.authorizeUrl !== "string") {
        throw new SubscriptionsAuthError(t("loginMissingUrl"));
      }
      if (!mountedRef.current)
        return;
      appliedSequence.current = ++statusSequence.current;
      setStatuses((prev) => ({
        ...prev,
        [provider]: { accounts: prev[provider]?.accounts ?? [], ...prev[provider], busy: true }
      }));
      if (typeof response.userCode === "string" && response.userCode.length > 0) {
        setDeviceCodes((prev) => ({ ...prev, [provider]: { userCode: response.userCode, verificationUrl: response.authorizeUrl } }));
      } else {
        window.open(response.authorizeUrl, "_blank", "noopener");
      }
      startPolling(provider);
    } catch (error) {
      setProviderError(provider, messageOf2(error));
    }
  }, [rpc, t, setProviderError, startPolling]);
  const cancel = (0, import_react12.useCallback)(async (provider) => {
    if (rpc === void 0)
      return;
    stopPolling(provider);
    try {
      await callSubscriptionsAuth(rpc, "cancel", { provider });
    } catch (error) {
      setProviderError(provider, messageOf2(error));
    }
    await refresh();
  }, [rpc, stopPolling, setProviderError, refresh]);
  const submitManual = (0, import_react12.useCallback)(async (provider) => {
    if (rpc === void 0)
      return;
    const input = manualDrafts[provider].trim();
    if (input === "")
      return;
    setProviderError(provider, void 0);
    try {
      await callSubscriptionsAuth(rpc, "manual", { provider, input });
      if (mountedRef.current)
        setManualDrafts((prev) => ({ ...prev, [provider]: "" }));
    } catch (error) {
      setProviderError(provider, messageOf2(error));
    }
    await refresh();
  }, [rpc, manualDrafts, setProviderError, refresh]);
  const logout = (0, import_react12.useCallback)(async (provider, account, display, name, revoke = false) => {
    if (rpc === void 0)
      return;
    if (!window.confirm(t(revoke ? "googleDisconnectConfirm" : "logoutAccountConfirm", { provider: name, account: display })))
      return;
    setProviderError(provider, void 0);
    try {
      const result = await callSubscriptionsAuth(rpc, "logout", { provider, account, ...revoke ? { revoke } : {} });
      if (result.warning)
        setProviderError(provider, t("googleDisconnectWarning"));
    } catch (error) {
      setProviderError(provider, messageOf2(error));
    }
    await refresh();
  }, [rpc, t, setProviderError, refresh]);
  const switching = (0, import_react12.useRef)(/* @__PURE__ */ new Set());
  const [defaultPending, setDefaultPending] = (0, import_react12.useState)({});
  const setDefault = (0, import_react12.useCallback)(async (provider, account) => {
    if (!rpc || switching.current.has(provider)) return;
    switching.current.add(provider);
    setDefaultPending((curr) => ({ ...curr, [provider]: true }));
    setProviderError(provider, void 0);
    try {
      await callSubscriptionsAuth(rpc, "setDefault", { provider, account });
      if (mountedRef.current) await refresh();
    } catch (error) {
      setProviderError(provider, messageOf2(error));
    } finally {
      switching.current.delete(provider);
      if (mountedRef.current)
        setDefaultPending((curr) => ({ ...curr, [provider]: false }));
    }
  }, [rpc, setProviderError, refresh]);
  const copyDeviceCode = (0, import_react12.useCallback)((provider, userCode) => {
    void navigator.clipboard?.writeText(userCode).then(() => {
      if (!mountedRef.current)
        return;
      setCopiedCode(provider);
      setTimeout(() => {
        if (mountedRef.current) {
          setCopiedCode((current) => current === provider ? void 0 : current);
        }
      }, 1500);
    }).catch(() => void 0);
  }, []);
  (0, import_react12.useEffect)(() => {
    if (rpc === void 0)
      return;
    let alive = true;
    void callSubscriptionsAuth(rpc, "proxyGet", {}).then((view) => {
      if (!alive)
        return;
      setProxy(view);
      setProxyLoadError(void 0);
    }).catch((error) => {
      if (alive)
        setProxyLoadError(messageOf2(error));
    });
    return () => {
      alive = false;
    };
  }, [rpc]);
  (0, import_react12.useEffect)(() => {
    if (!proxyOpen)
      return;
    const onKey = (event) => {
      if (event.key === "Escape")
        setProxyOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [proxyOpen]);
  (0, import_react12.useEffect)(() => {
    if (!preferencesOpen || proxyOpen || managedProvider !== void 0 || resetConfirmation !== void 0 || onClosePreferences === void 0)
      return;
    const onKey = (event) => {
      if (event.key === "Escape")
        onClosePreferences();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [preferencesOpen, proxyOpen, managedProvider, resetConfirmation, onClosePreferences]);
  (0, import_react12.useEffect)(() => {
    if (!displayPanelOpen || accountsHidden || proxyOpen || managedProvider !== void 0 || resetConfirmation !== void 0)
      return;
    const onKey = (event) => {
      if (event.key === "Escape")
        setDisplayPanelOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [displayPanelOpen, accountsHidden, proxyOpen, managedProvider, resetConfirmation]);
  const handleShowProvider = (0, import_react12.useCallback)((provider) => {
    const res = showProviderCard(provider, displayPref);
    setDisplayStorageWarn(!res.saved);
  }, [displayPref]);
  const handleHideProvider = (0, import_react12.useCallback)((provider) => {
    const res = hideProviderCard(provider, displayPref);
    setDisplayStorageWarn(!res.saved);
  }, [displayPref]);
  const handleShowAllProviders = (0, import_react12.useCallback)(() => {
    const res = showAllProviderCards();
    setDisplayStorageWarn(!res.saved);
  }, []);
  const handleResetAutoProviders = (0, import_react12.useCallback)(() => {
    const res = resetProviderCardDisplay();
    setDisplayStorageWarn(!res.saved);
  }, []);
  const openProxyDialog = (0, import_react12.useCallback)(() => {
    if (proxy === void 0)
      return;
    setProxyEnabled(proxy.enabled);
    setProxyUrl(proxy.url);
    setProxyUsername(proxy.username ?? "");
    setProxyPassword("");
    setProxyClearPassword(false);
    setProxyBypass(proxy.bypass.join(", "));
    setProxyMessage(void 0);
    setProxyTestResult(void 0);
    setProxyOpen(true);
  }, [proxy]);
  const saveProxy = (0, import_react12.useCallback)(async () => {
    if (rpc === void 0)
      return;
    setProxySaving(true);
    setProxyMessage(void 0);
    try {
      const view = await callSubscriptionsAuth(rpc, "proxySet", {
        enabled: proxyEnabled,
        url: proxyUrl.trim(),
        username: proxyUsername,
        ...proxyClearPassword ? { password: null } : proxyPassword !== "" ? { password: proxyPassword } : {},
        bypass: proxyBypass.split(/[,\n]/).map((entry) => entry.trim()).filter((entry) => entry !== "")
      });
      setProxy(view);
      setProxyLoadError(void 0);
      setProxyMessage({ tone: "success", text: t("proxySaved") });
      setProxyOpen(false);
    } catch (error) {
      setProxyMessage({ tone: "error", text: t("proxySaveFailed", { message: messageOf2(error) }) });
    } finally {
      setProxySaving(false);
    }
  }, [rpc, proxyEnabled, proxyUrl, proxyUsername, proxyPassword, proxyClearPassword, proxyBypass, t]);
  const testProxy = (0, import_react12.useCallback)(async () => {
    if (rpc === void 0 || proxyTesting)
      return;
    setProxyTesting(true);
    setProxyTestResult(void 0);
    try {
      setProxyTestResult(await callSubscriptionsAuth(rpc, "proxyTest", {
        proxy: {
          url: proxyUrl.trim(),
          ...proxyUsername.trim() !== "" ? { username: proxyUsername.trim() } : {},
          ...proxyPassword !== "" ? { password: proxyPassword } : {}
        }
      }));
    } catch (error) {
      setProxyTestResult({ ok: false, viaProxy: false, error: messageOf2(error) });
    } finally {
      setProxyTesting(false);
    }
  }, [rpc, proxyTesting, proxyUrl, proxyUsername, proxyPassword]);
  const proxyCardNode = (0, import_jsx_runtime13.jsxs)("div", { className: "dsh-subscription-settings-card", style: { ...styles6.card, padding: "14px 16px", gap: 8 }, children: [(0, import_jsx_runtime13.jsxs)("div", { style: styles6.cardHeader, children: [(0, import_jsx_runtime13.jsx)("span", { style: {
    ...styles6.dot,
    background: proxy?.enabled === true ? "var(--dsw-alias-state-success-primary)" : "var(--dsw-alias-label-dimmed)"
  } }), (0, import_jsx_runtime13.jsx)("span", { style: styles6.name, children: t("proxyTitle") }), (0, import_jsx_runtime13.jsx)("button", { type: "button", style: { marginLeft: "auto", flexShrink: 0 }, disabled: proxy === void 0, onClick: openProxyDialog, children: t("proxyConfigure") })] }), (0, import_jsx_runtime13.jsx)("p", { style: styles6.statusLine, children: proxyStatusText(t, proxy, proxyLoadError) })] });
  const preferencesNode = (0, import_jsx_runtime13.jsxs)("section", { id: preferencesId, className: "dsh-subscriptions-preferences-panel", "aria-label": t("preferencesTitle"), children: [(0, import_jsx_runtime13.jsxs)("div", { className: "dsh-subscriptions-preferences-header", children: [(0, import_jsx_runtime13.jsx)("h2", { className: "dsh-subscriptions-preferences-title", children: t("preferencesTitle") }), onClosePreferences !== void 0 && (0, import_jsx_runtime13.jsx)("button", { type: "button", className: "dsh-subscription-quiet", onClick: onClosePreferences, children: t("preferencesClose") })] }), (0, import_jsx_runtime13.jsxs)("div", { className: "dsh-subscriptions-preferences-grid", children: [(0, import_jsx_runtime13.jsx)(UsageBadgeDisplaySetting, { t }), rpc !== void 0 && proxyCardNode] })] });
  const outerClassName = embedded ? "dsh-subscriptions-settings dsh-subscriptions-settings-embedded" : "dsh-subscriptions-settings";
  const outerStyle = embedded && accountsPanelId !== void 0 ? { color: "var(--dsw-alias-label-primary)" } : embedded ? { ...styles6.section, maxWidth: "none", width: "100%" } : styles6.section;
  const wrapAccountsPanel = (content) => {
    if (accountsPanelId === void 0)
      return content;
    return (0, import_jsx_runtime13.jsxs)("div", { id: accountsPanelId, role: "tabpanel", "aria-labelledby": accountsTabId, "data-subscriptions-tabpanel": "accounts", className: "dsh-subscriptions-accounts-panel", hidden: accountsHidden, children: [content, props.accountExtras] });
  };
  if (rpc === void 0) {
    return (0, import_jsx_runtime13.jsxs)("div", { className: outerClassName, style: outerStyle, children: [(0, import_jsx_runtime13.jsx)("style", { children: providerSettingsCss }), preferencesOpen && preferencesNode, wrapAccountsPanel((0, import_jsx_runtime13.jsx)("p", { style: styles6.intro, children: t("unavailable") }))] });
  }
  const partition = partitionSubscriptionProviders(sortedProviders, statuses, errors, deviceCodes, displayPref);
  const lockReasonLabel = (reason) => {
    if (reason === "connected")
      return translateCodexCopy(t, "displayLockedConnected");
    if (reason === "busy")
      return translateCodexCopy(t, "displayLockedBusy");
    if (reason === "error")
      return translateCodexCopy(t, "displayLockedError");
    return "";
  };
  const renderAccountDetailRow = (id, name, account) => {
    const usageKey = `${id}:${account.key}`;
    const usage = usages[usageKey];
    const shownWindows = usage?.windows ?? [];
    const usageError = usageErrors[usageKey];
    const safeUsageError = id === "codex" && usageError !== void 0 ? redactDiagnosticText(usageError) ?? usageError : usageError;
    const display = account.account ?? account.key;
    const codexInfo = id === "codex" ? extractCodexAccountInfo(account, void 0, usage, t) : void 0;
    const meta = codexInfo ?? codexAccountMeta(account, usage);
    const confirmDisplay = id === "codex" ? formatCodexConfirmLabel(account, usage, t) : display;
    const sortedCredits = [...usage?.resetCredits ?? []].sort((a, b) => (a.expiresAt ?? Infinity) - (b.expiresAt ?? Infinity));
    const balance = id === "codex" ? creditBalanceText(usage?.credits, t) : void 0;
    const resetCount = sortedCredits.length === 1 ? t("resetCreditAvailable") : t("resetCreditsAvailable", { count: sortedCredits.length });
    const nextReset = sortedCredits.find((c) => c.expiresAt === void 0 || c.expiresAt > Date.now());
    const resetBlock = usage ? resetActionBlock(usage) : "resetUseRefresh";
    const resetDisabled = resetBusy || resetBlock !== void 0;
    const isLoadingUsage = usageLoading[usageKey] === true;
    const codexDiag = id === "codex" ? classifyCodexQuotaDiagnostic({ usage, error: usageError, loading: isLoadingUsage }) : void 0;
    const showUsage = id === "codex" || usage !== void 0 || usageError !== void 0 || isLoadingUsage;
    const isDefault = id === "codex" ? codexInfo.isDefault === true : account.isDefault === true;
    const showSetDefaultAction = id === "codex" && codexInfo.isDefault === false;
    const visibleDiags = id === "codex" ? codexInfo.diagnostics.filter((diag) => diag.tone === "error" || diag.retryable) : [];
    const collapsedDiags = id === "codex" ? codexInfo.diagnostics.filter((diag) => diag.tone !== "error" && !diag.retryable) : [];
    return (0, import_jsx_runtime13.jsxs)("div", { "data-account-key": account.key, className: "dsh-subscription-account-row", style: { ...styles6.accountRow, minWidth: 0, maxWidth: "100%", boxSizing: "border-box" }, children: [(0, import_jsx_runtime13.jsxs)("div", { className: "dsh-subscription-account-header", style: styles6.accountHeader, children: [(0, import_jsx_runtime13.jsx)("button", { type: "button", style: styles6.starButton, title: isDefault ? t("defaultBadge") : t("setDefault"), disabled: !!defaultPending[id], onClick: () => {
      if (!isDefault)
        void setDefault(id, account.key);
    }, children: isDefault ? "★" : "☆" }), (0, import_jsx_runtime13.jsxs)("div", { className: "dsh-subscription-account-identity", children: [(0, import_jsx_runtime13.jsx)("span", { style: { ...styles6.accountName, minWidth: 0, overflowWrap: "anywhere", wordBreak: "break-word" }, children: id === "codex" ? codexInfo.label || display : display }), id === "codex" ? (0, import_jsx_runtime13.jsxs)("span", { className: "dsh-codex-badges", children: [codexInfo.isDefault !== void 0 && (0, import_jsx_runtime13.jsx)("span", { className: codexInfo.isDefault ? "dsh-codex-badge dsh-codex-badge-default" : "dsh-codex-badge dsh-codex-badge-muted", children: translateCodexCopy(t, codexInfo.isDefault ? "codexAccountDefault" : "codexAccountNonDefault") }), codexInfo.plan !== void 0 && (0, import_jsx_runtime13.jsx)("span", { className: "dsh-codex-badge dsh-codex-badge-plan", children: codexInfo.plan }), codexInfo.workspaceHint !== void 0 && (0, import_jsx_runtime13.jsx)("span", { className: "dsh-codex-badge dsh-codex-badge-workspace", "aria-label": t("codexWorkspaceTagAria", { hint: codexInfo.workspaceHint }), title: t("codexWorkspaceTagAria", { hint: codexInfo.workspaceHint }), children: t("codexWorkspaceTag", { hint: codexInfo.workspaceHint }) })] }) : (0, import_jsx_runtime13.jsxs)(import_jsx_runtime13.Fragment, { children: [account.plan !== void 0 && (0, import_jsx_runtime13.jsx)("span", { style: styles6.usagePlan, children: account.plan }), meta.workspaceHint !== void 0 && (0, import_jsx_runtime13.jsx)("span", { className: "dsh-codex-badge dsh-codex-badge-workspace", "aria-label": t("codexWorkspaceTagAria", { hint: meta.workspaceHint }), title: t("codexWorkspaceTagAria", { hint: meta.workspaceHint }), children: t("codexWorkspaceTag", { hint: meta.workspaceHint }) })] }), account.expiresAt !== void 0 && (0, import_jsx_runtime13.jsx)("span", { style: styles6.statusLine, children: t("accountExpires", { date: new Date(account.expiresAt).toLocaleString() }) })] }), (0, import_jsx_runtime13.jsxs)("div", { className: "dsh-subscription-account-actions", children: [showSetDefaultAction && (0, import_jsx_runtime13.jsx)("button", { type: "button", "data-codex-set-default": "true", disabled: !!defaultPending[id], onClick: () => {
      void setDefault(id, account.key);
    }, children: t("setDefault") }), (0, import_jsx_runtime13.jsx)("button", { type: "button", style: { flexShrink: 0 }, onClick: () => {
      void logout(id, account.key, confirmDisplay, name);
    }, children: t("logout") }), id === "google-ai-ultra" && (0, import_jsx_runtime13.jsx)("button", { type: "button", onClick: () => {
      void logout(id, account.key, display, name, true);
    }, children: t("googleDisconnect") })] })] }), id === "codex" && (0, import_jsx_runtime13.jsxs)("div", { className: "dsh-codex-account-meta", children: [(0, import_jsx_runtime13.jsx)("span", { className: "dsh-codex-meta-item", children: codexInfo.email !== void 0 ? translateCodexCopy(t, "codexAccountEmail", { email: codexInfo.email }) : translateCodexCopy(t, "codexAccountEmailMissing") }), (0, import_jsx_runtime13.jsx)("span", { className: "dsh-codex-meta-item", children: codexInfo.rawPlan !== void 0 ? translateCodexCopy(t, "codexAccountPlan", { plan: codexInfo.rawPlan }) : translateCodexCopy(t, "codexAccountPlanUnknown") }), codexInfo.workspaceHint !== void 0 && (0, import_jsx_runtime13.jsx)("span", { className: "dsh-codex-meta-item", children: t("codexWorkspaceTag", { hint: codexInfo.workspaceHint }) })] }), visibleDiags.length > 0 && (0, import_jsx_runtime13.jsx)("div", { className: "dsh-codex-account-diags", children: visibleDiags.map((diag, diagIndex) => (0, import_jsx_runtime13.jsxs)("div", { className: `dsh-codex-account-diag dsh-codex-account-diag-${diag.tone}`, role: diag.tone === "error" ? "alert" : "note", "data-codex-account-diagnostic": diag.code, children: [(0, import_jsx_runtime13.jsx)("span", { children: diag.text }), diag.retryable && (0, import_jsx_runtime13.jsx)("button", { type: "button", "data-codex-retry-account": "true", onClick: () => {
      void refresh();
      if (diag.code === "usage-failed")
        void loadUsage(id, account.key, true);
    }, children: translateCodexCopy(t, "codexStatusRetry") })] }, `${diag.code}-${diagIndex}`)) }), showUsage && (0, import_jsx_runtime13.jsxs)("div", { style: styles6.usage, children: [(0, import_jsx_runtime13.jsxs)("div", { style: { ...styles6.usageHeader, flexWrap: "wrap", minWidth: 0 }, children: [(0, import_jsx_runtime13.jsx)("span", { style: styles6.usageTitle, children: t("usageTitle") }), usage?.plan !== void 0 && (0, import_jsx_runtime13.jsx)("span", { style: styles6.usagePlan, children: t("usagePlan", { plan: id === "codex" ? meta.plan ?? usage.plan : usage.plan }) }), codexDiag && (0, import_jsx_runtime13.jsx)("span", { className: diagBadgeClass2(codexDiag.tone), "data-codex-diag-badge": codexDiag.category, children: t(codexDiag.labelKey) }), usage?.supported !== false && (0, import_jsx_runtime13.jsx)(ProviderRefreshButton, { label: t("usageRefresh"), disabled: isLoadingUsage, onClick: () => {
      void loadUsage(id, account.key, true);
    } })] }), usage && (0, import_jsx_runtime13.jsx)(UsageFreshness, { usage, t }), usage === void 0 && safeUsageError === void 0 && (0, import_jsx_runtime13.jsx)("p", { style: styles6.statusLine, children: t("usageLoading") }), safeUsageError !== void 0 && (0, import_jsx_runtime13.jsxs)("div", { role: "alert", className: "dsh-codex-error-row", children: [(0, import_jsx_runtime13.jsx)("span", { style: styles6.errorLine, children: t("usageError", { message: safeUsageError }) }), (0, import_jsx_runtime13.jsx)("button", { type: "button", "data-codex-retry-usage": "true", disabled: isLoadingUsage, onClick: () => {
      void loadUsage(id, account.key, true);
    }, children: t("usageRetry") })] }), shownWindows.map((window2, index) => {
      const percent = quotaPercent(window2.usedPercent, quotaMode);
      return (0, import_jsx_runtime13.jsxs)("div", { style: styles6.usageRow, children: [(0, import_jsx_runtime13.jsxs)("div", { style: { ...styles6.usageMeta, flexWrap: "wrap", minWidth: 0 }, children: [(0, import_jsx_runtime13.jsx)("span", { children: usageWindowLabel(t, window2) }), (0, import_jsx_runtime13.jsxs)("span", { style: { color: usageBarColor(window2.usedPercent), fontVariantNumeric: "tabular-nums" }, children: [quotaText(window2.usedPercent, quotaMode, t), window2.resetsAt !== void 0 && ` · ${t("usageResets", { date: new Date(window2.resetsAt).toLocaleString() })}${window2.resetsAt <= quotaNow ? ` · ${t("quotaExpiredWindow")}` : ""}`] })] }), (0, import_jsx_runtime13.jsx)("div", { style: styles6.usageTrack, "aria-hidden": true, children: (0, import_jsx_runtime13.jsx)("div", { style: { ...styles6.usageFill, width: `${percent ?? 0}%`, background: usageBarColor(window2.usedPercent) } }) })] }, index);
    }), id === "codex" && (balance !== void 0 || usage?.resetCredits !== void 0 || resetAccount === account.key && !!resetMessage) && (0, import_jsx_runtime13.jsxs)("div", { className: "subscriptions-credit-summary", style: styles6.statusLine, children: [sortedCredits.length > 0 ? (0, import_jsx_runtime13.jsxs)("details", { className: "subscriptions-reset-credits", children: [(0, import_jsx_runtime13.jsxs)("summary", { children: [balance !== void 0 && (0, import_jsx_runtime13.jsx)("span", { children: balance }), (0, import_jsx_runtime13.jsxs)("span", { className: "subscriptions-reset-count", children: [(0, import_jsx_runtime13.jsx)("span", { children: resetCount }), (0, import_jsx_runtime13.jsxs)("span", { className: "subscriptions-reset-disclosure", children: [(0, import_jsx_runtime13.jsx)("span", { className: "subscriptions-reset-expand", children: t("modelsExpand") }), (0, import_jsx_runtime13.jsx)("span", { className: "subscriptions-reset-collapse", children: t("modelsCollapse") }), (0, import_jsx_runtime13.jsx)("svg", { "aria-hidden": "true", width: "12", height: "12", viewBox: "0 0 16 16", children: (0, import_jsx_runtime13.jsx)("path", { d: "m4 6 4 4 4-4", fill: "none", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round", strokeLinejoin: "round" }) })] })] })] }), (0, import_jsx_runtime13.jsx)("div", { className: "subscriptions-reset-list", children: sortedCredits.map((credit, index) => (0, import_jsx_runtime13.jsxs)("div", { className: "subscriptions-reset-row", children: [(0, import_jsx_runtime13.jsx)("span", { children: credit.expiresAt === void 0 ? t("resetCreditExpiryUnknown") : t("resetCreditExpires", { date: new Date(credit.expiresAt).toLocaleString() }) }), credit === nextReset && (0, import_jsx_runtime13.jsx)("button", { type: "button", "aria-disabled": resetDisabled, title: t(resetBusy ? "resetUseChecking" : resetBlock ?? "resetUseReady"), style: {
      height: 22,
      minHeight: 22,
      padding: "0 7px",
      opacity: resetDisabled ? 0.35 : 1,
      cursor: resetDisabled ? "not-allowed" : "pointer"
    }, onClick: () => {
      if (!resetDisabled)
        void prepareReset(account.key);
    }, children: resetBusy && resetAccount === account.key ? t("resetUseChecking") : t("resetUseButton") })] }, credit.id ?? index)) })] }) : (balance !== void 0 || usage?.resetCredits !== void 0) && (0, import_jsx_runtime13.jsxs)("div", { className: "subscriptions-credit-line", children: [balance !== void 0 && (0, import_jsx_runtime13.jsx)("span", { children: balance }), usage?.resetCredits !== void 0 && (0, import_jsx_runtime13.jsx)("span", { className: "subscriptions-reset-count", children: resetCount })] }), resetAccount === account.key && resetMessage && (0, import_jsx_runtime13.jsx)("p", { role: "status", style: styles6.statusLine, children: resetMessage })] }), id === "codex" && usage?.resetCreditsError !== void 0 && (0, import_jsx_runtime13.jsx)("p", { style: styles6.errorLine, children: t("resetCreditsError", { message: redactDiagnosticText(usage.resetCreditsError) ?? usage.resetCreditsError }) })] }), id === "codex" && codexInfo.workspaces.length > 0 && (0, import_jsx_runtime13.jsxs)("details", { className: "dsh-codex-workspaces", "data-codex-known-workspaces": "true", children: [(0, import_jsx_runtime13.jsx)("summary", { className: "dsh-codex-workspaces-summary", children: (0, import_jsx_runtime13.jsx)("span", { className: "dsh-codex-workspaces-title", children: translateCodexCopy(t, "codexKnownWorkspacesCount", { count: codexInfo.workspaces.length }) }) }), (0, import_jsx_runtime13.jsxs)("div", { className: "dsh-codex-workspaces-body", children: [(0, import_jsx_runtime13.jsx)("small", { className: "dsh-subscription-hint", children: translateCodexCopy(t, "codexKnownWorkspacesNote") }), (0, import_jsx_runtime13.jsx)("ul", { className: "dsh-codex-workspace-list", children: codexInfo.workspaces.map((ws, wsIndex) => (0, import_jsx_runtime13.jsxs)("li", { className: "dsh-codex-workspace-item", "data-codex-workspace-item": "true", children: [(0, import_jsx_runtime13.jsx)("span", { className: "dsh-codex-workspace-title", children: ws.title ?? translateCodexCopy(t, "codexKnownWorkspaceUntitled") }), (0, import_jsx_runtime13.jsxs)("span", { className: "dsh-codex-badges", children: [ws.role !== void 0 && (0, import_jsx_runtime13.jsx)("span", { className: "dsh-codex-badge dsh-codex-badge-muted", "data-codex-workspace-role": "true", children: translateCodexCopy(t, "codexKnownWorkspaceRole", { role: ws.role }) }), ws.isDefault !== void 0 && (0, import_jsx_runtime13.jsx)("span", { className: ws.isDefault ? "dsh-codex-badge dsh-codex-badge-default" : "dsh-codex-badge dsh-codex-badge-muted", "data-codex-workspace-default": String(ws.isDefault), children: translateCodexCopy(t, ws.isDefault ? "codexKnownWorkspaceDefault" : "codexKnownWorkspaceNonDefault") })] })] }, ws.hint ?? `ws-${wsIndex}`)) })] })] }), id === "codex" && codexDiag && (0, import_jsx_runtime13.jsxs)("details", { className: "dsh-codex-diagnostics", "data-codex-diag-category": codexDiag.category, children: [(0, import_jsx_runtime13.jsxs)("summary", { children: [(0, import_jsx_runtime13.jsx)("span", { children: t("codexDiagToggle") }), (0, import_jsx_runtime13.jsx)("span", { className: diagBadgeClass2(codexDiag.tone), children: t(codexDiag.labelKey) })] }), (0, import_jsx_runtime13.jsxs)("div", { className: "dsh-codex-diag-body", children: [collapsedDiags.length > 0 && (0, import_jsx_runtime13.jsx)("div", { className: "dsh-codex-account-diags", children: collapsedDiags.map((diag, diagIndex) => (0, import_jsx_runtime13.jsx)("div", { className: `dsh-codex-account-diag dsh-codex-account-diag-${diag.tone}`, role: "note", "data-codex-account-diagnostic": diag.code, children: (0, import_jsx_runtime13.jsx)("span", { children: diag.text }) }, `${diag.code}-${diagIndex}`)) }), (0, import_jsx_runtime13.jsxs)("div", { className: "dsh-codex-diag-row", children: [(0, import_jsx_runtime13.jsxs)("span", { style: styles6.statusLine, children: [t("codexDiagStatusLabel"), "：", t(codexDiag.labelKey)] }), (0, import_jsx_runtime13.jsx)("button", { type: "button", disabled: isLoadingUsage, onClick: () => {
      void loadUsage("codex", account.key, true);
    }, children: isLoadingUsage ? t("codexDiagRefreshing") : t("codexDiagRefresh") })] }), (0, import_jsx_runtime13.jsx)("p", { style: styles6.statusLine, children: t(codexDiag.summaryKey) }), codexDiag.detail !== void 0 && (0, import_jsx_runtime13.jsxs)("div", { style: { display: "flex", flexDirection: "column", gap: 4 }, children: [(0, import_jsx_runtime13.jsx)("span", { style: styles6.statusLine, children: t("codexDiagDetailLabel") }), (0, import_jsx_runtime13.jsx)("p", { className: "dsh-codex-diag-detail", children: codexDiag.detail })] }), (0, import_jsx_runtime13.jsx)("p", { style: styles6.statusLine, children: t(codexDiag.inferenceNoteKey) })] })] })] }, account.key);
  };
  const agy = props.agy;
  const ids = partition.visible.map((p) => p.id);
  if (agy) ids.push("deck-agy");
  const codebuddy = props.codebuddy;
  const buddyId = "deck-codebuddy";
  let buddyCard;
  if (typeof codebuddy?.render === "function") {
    try {
      buddyCard = codebuddy.render({ handle: handle(buddyId, "CodeBuddy CLI"), styles: styles6, usageBarColor, cardRef(node) {
        if (node) cardRefs.current[buddyId] = node;
        else delete cardRefs.current[buddyId];
      } });
    } catch {
    }
    if (buddyCard?.props?.["data-provider-id"] === buddyId) ids.push(buddyId);
    else buddyCard = null;
  }
  const connected = (id) => id === buddyId ? !!codebuddy.connected : id === "deck-agy" ? !!agy.connected : hasAccount(statuses[id]);
  const rank = (id) => order.includes(id) ? order.indexOf(id) : order.length + Number(!connected(id));
  ids.sort((a, b) => rank(a) - rank(b));
  function handle(id, name) {
    const index = () => ids.indexOf(id);
    const title = name + (agy?.en ? " · Drag or use ↑ ↓ to reorder" : " · 上下拖动或按 ↑ ↓ 排序");
    function move(to, button) {
      const from = index();
      if (to < 0 || to >= ids.length || to === from) return;
      const next = ids.slice();
      next.splice(from, 1);
      next.splice(to, 0, id);
      const saved = next.concat(order.filter((key) => !ids.includes(key) && (key === buddyId || key === "deck-agy" || PROVIDERS.some((p) => p.id === key))));
      setOrder(saved);
      try {
        localStorage.setItem("model-deck.provider-order", JSON.stringify(saved));
      } catch {
        setDisplayStorageWarn(true);
      }
      requestAnimationFrame(() => button.focus());
    }
    return (0, import_jsx_runtime13.jsx)("button", {
      type: "button",
      title,
      "aria-label": title,
      "data-provider-handle": id,
      style: { font: "inherit", color: "inherit", ...styles6.name, cursor: "grab", touchAction: "none", padding: 0, border: 0, background: "transparent" },
      onKeyDown(e) {
        if (!["ArrowUp", "ArrowDown"].includes(e.key)) return;
        e.preventDefault();
        e.stopPropagation();
        move(index() + (e.key === "ArrowUp" ? -1 : 1), e.currentTarget);
      },
      onPointerDown(e) {
        if (e.button !== 0) return;
        e.currentTarget.setPointerCapture?.(e.pointerId);
        drag.current = e.pointerId;
      },
      onLostPointerCapture() {
        drag.current = null;
      },
      onPointerCancel() {
        drag.current = null;
      },
      onPointerUp(e) {
        if (drag.current !== e.pointerId) return;
        drag.current = null;
        const grid = e.currentTarget.closest(".dsh-subscriptions-providers-grid");
        const cards = [...grid.children];
        const to = cards.findIndex((card) => e.clientY <= card.getBoundingClientRect().bottom);
        move(to < 0 ? cards.length - 1 : to, e.currentTarget);
      },
      children: name
    });
  }
  const providerCards = partition.visible.map(({ id, name }) => {
    const status = statuses[id];
    const busy = status?.busy === true;
    const deviceCode = deviceCodes[id];
    const accounts = status?.accounts ?? [];
    const providerMeta = partition.metaById[id];
    const canHideCard = providerMeta?.locked !== true;
    const codexSameEmail = id === "codex" && hasSameEmailWorkspaces(accounts);
    const codexSameEmailCount = codexSameEmail ? sameEmailWorkspaceCount(accounts) : 0;
    const accountGroups = id === "codex" ? groupCodexAccountsByEmail(accounts) : accounts.map((account) => ({
      id: `account:${account.key}`,
      emailKey: void 0,
      maskedEmail: void 0,
      accounts: [account],
      hasDefault: account.isDefault === true
    }));
    return (0, import_jsx_runtime13.jsxs)("article", { ref: (node) => {
      if (node)
        cardRefs.current[id] = node;
      else
        delete cardRefs.current[id];
    }, "data-provider-id": id, "data-subscription-provider": id, className: "dsh-subscription-settings-card dsh-subscription-provider-card", style: styles6.card, tabIndex: -1, children: [(0, import_jsx_runtime13.jsxs)("div", { className: "dsh-subscription-provider-header", children: [(0, import_jsx_runtime13.jsxs)("div", { className: "dsh-subscription-provider-identity", children: [(0, import_jsx_runtime13.jsxs)("div", { style: { ...styles6.cardHeader, flexWrap: "wrap" }, children: [(0, import_jsx_runtime13.jsx)("span", { style: { ...styles6.dot, background: dotColor(status) } }), handle(id, status?.displayName || name), status?.displayName && (0, import_jsx_runtime13.jsx)("small", { style: styles6.statusLine, children: name }), (0, import_jsx_runtime13.jsx)(ClientVersionTag, { clientVersion: status?.clientVersion, t })] }), (0, import_jsx_runtime13.jsx)("p", { style: styles6.statusLine, children: statusText(t, status) })] }), (0, import_jsx_runtime13.jsxs)("div", { className: "dsh-subscription-provider-actions", children: [!busy && accounts.length === 0 && (0, import_jsx_runtime13.jsx)("button", { type: "button", onClick: () => {
      void login(id);
    }, children: t("login") }), !busy && accounts.length > 0 && id === "claude" && (0, import_jsx_runtime13.jsxs)(import_jsx_runtime13.Fragment, { children: [(0, import_jsx_runtime13.jsxs)("div", { className: "dsh-subscription-add-account", children: [(0, import_jsx_runtime13.jsx)(SettingHelp, { title: t("addAccountOAuth"), hint: t("addAccountHint"), t }), (0, import_jsx_runtime13.jsxs)("button", { type: "button", onClick: () => {
      void login(id, "oauth");
    }, children: [(0, import_jsx_runtime13.jsx)(ProviderActionIcon, { icon: "add" }), t("addAccountOAuth")] })] }), (0, import_jsx_runtime13.jsx)("button", { type: "button", onClick: () => {
      void login(id, "keychain");
    }, children: t("addAccountKeychain") })] }), !busy && accounts.length > 0 && id === "codex" && (0, import_jsx_runtime13.jsxs)("div", { className: "dsh-subscription-add-account", children: [(0, import_jsx_runtime13.jsx)(SettingHelp, { title: t("codexAddWorkspace"), hint: t("codexAddWorkspaceHint"), t }), (0, import_jsx_runtime13.jsxs)("button", { type: "button", "data-codex-add-workspace": "true", onClick: () => {
      void login(id);
    }, children: [(0, import_jsx_runtime13.jsx)(ProviderActionIcon, { icon: "add" }), t("codexAddWorkspace")] })] }), !busy && accounts.length > 0 && id !== "claude" && id !== "codex" && (0, import_jsx_runtime13.jsxs)("div", { className: "dsh-subscription-add-account", children: [(0, import_jsx_runtime13.jsx)(SettingHelp, { title: t("addAccount"), hint: t("addAccountHint"), t }), (0, import_jsx_runtime13.jsxs)("button", { type: "button", onClick: () => {
      void login(id);
    }, children: [(0, import_jsx_runtime13.jsx)(ProviderActionIcon, { icon: "add" }), t("addAccount")] })] }), !busy && (0, import_jsx_runtime13.jsxs)("button", { type: "button", "aria-haspopup": "dialog", onClick: () => setManagedProvider({ id, name }), children: [(0, import_jsx_runtime13.jsx)(ProviderActionIcon, { icon: "manage" }), t("accountsManage")] }), canHideCard && (0, import_jsx_runtime13.jsx)("button", { type: "button", className: "dsh-subscription-quiet", "data-hide-provider-card": id, title: translateCodexCopy(t, "displayHideCardTitle"), onClick: () => handleHideProvider(id), children: translateCodexCopy(t, "displayHideCard") }), busy && (0, import_jsx_runtime13.jsx)("button", { type: "button", onClick: () => {
      void cancel(id);
    }, children: t("cancel") })] })] }), (0, import_jsx_runtime13.jsx)(ProviderVisibilitySwitch, { provider: id, bridge: modelDeck, t }), id === "google-ai-ultra" && (0, import_jsx_runtime13.jsx)(GoogleOAuthSettings, { status, rpc, t, refresh }), status?.detail !== void 0 && status.detail !== "" && (0, import_jsx_runtime13.jsx)("p", { style: styles6.statusLine, children: id === "codex" ? redactDiagnosticText(status.detail) ?? status.detail : status.detail }), errors[id] !== void 0 && (0, import_jsx_runtime13.jsxs)("div", { role: "alert", className: "dsh-codex-error-row", children: [(0, import_jsx_runtime13.jsx)("span", { style: styles6.errorLine, children: id === "codex" ? redactDiagnosticText(errors[id]) ?? errors[id] : errors[id] }), (0, import_jsx_runtime13.jsx)("button", { type: "button", "data-codex-retry-status": "true", onClick: () => {
      setProviderError(id, void 0);
      void refresh();
    }, children: translateCodexCopy(t, "codexStatusRetry") })] }), accountGroups.map((group) => {
      const groupKey = `${id}:${group.id}`;
      const isExpanded = expandedAccounts[groupKey] === true;
      const bodyId = `${accountsSectionId}-acct-${groupKey.replace(/[^A-Za-z0-9_-]/g, "_")}`;
      const isMultiCodexGroup = id === "codex" && group.accounts.length > 1;
      let summaryTitle;
      if (id === "codex") {
        if (group.maskedEmail !== void 0) {
          summaryTitle = group.maskedEmail;
        } else {
          const single = group.accounts[0];
          const singleInfo = extractCodexAccountInfo(single, void 0, usages[`codex:${single.key}`], t);
          const rawExplicitLabel = typeof single.accountLabel === "string" && single.accountLabel.trim() || typeof single.label === "string" && single.label.trim() || typeof single.account === "string" && single.account.trim() || "";
          summaryTitle = rawExplicitLabel !== "" ? maskEmailInText(rawExplicitLabel) ?? translateCodexCopy(t, "accountSummaryNoEmail") : singleInfo.workspaceHint !== void 0 ? `${translateCodexCopy(t, "accountSummaryNoEmail")} · ${t("codexWorkspaceTag", { hint: singleInfo.workspaceHint })}` : translateCodexCopy(t, "accountSummaryNoEmail");
        }
      } else {
        const single = group.accounts[0];
        const rawDisplay = typeof single.account === "string" && single.account.trim() || single.key || "";
        summaryTitle = maskEmailInText(rawDisplay) ?? translateCodexCopy(t, "accountSummaryNoEmail");
      }
      const summaryPlans = [];
      const seenPlans = /* @__PURE__ */ new Set();
      for (const acct of group.accounts) {
        const acctUsage = usages[`${id}:${acct.key}`];
        const planText = id === "codex" ? extractCodexAccountInfo(acct, void 0, acctUsage, t).plan : formatCodexPlan(acct.plan ?? acctUsage?.plan) ?? acct.plan ?? acctUsage?.plan;
        if (typeof planText === "string" && planText.trim() !== "") {
          const norm = planText.trim().toLowerCase();
          if (!seenPlans.has(norm)) {
            seenPlans.add(norm);
            summaryPlans.push(planText.trim());
          }
        }
      }
      const anomalySummary = summarizeAccountAnomalies({
        provider: id,
        accounts: group.accounts,
        usages,
        usageErrors,
        t
      });
      return (0, import_jsx_runtime13.jsxs)("div", { className: "dsh-subscription-account-group", "data-account-group": group.id, "data-codex-email-group": isMultiCodexGroup ? "true" : void 0, "data-account-count": group.accounts.length, "data-expanded": isExpanded ? "true" : "false", children: [accountToggle(group, groupKey, bodyId, isExpanded, summaryTitle, isMultiCodexGroup, summaryPlans, anomalySummary), isExpanded && (0, import_jsx_runtime13.jsx)("div", { id: bodyId, className: "dsh-subscription-account-details", "data-account-group-body": group.id, children: group.accounts.map((account) => renderAccountDetailRow(id, name, account)) })] }, group.id);
    }), id === "codex" && (0, import_jsx_runtime13.jsxs)("details", { className: "dsh-codex-workspace-guide", open: busy ? true : void 0, children: [(0, import_jsx_runtime13.jsx)("summary", { className: "dsh-codex-workspace-guide-summary", children: codexSameEmail ? translateCodexCopy(t, "codexSameEmailSummary", { count: codexSameEmailCount }) : translateCodexCopy(t, "codexWorkspaceGuideSummary") }), (0, import_jsx_runtime13.jsxs)("div", { role: "note", className: "dsh-codex-workspace-guide-body", children: [codexSameEmail && (0, import_jsx_runtime13.jsx)("span", { style: { fontWeight: 500, color: "var(--dsw-alias-label-primary)" }, children: t("codexSameEmailNotice", { count: codexSameEmailCount }) }), (0, import_jsx_runtime13.jsx)("span", { children: busy ? t("codexWorkspaceLoginBusyHint") : t("codexWorkspaceGuidanceBody") }), accounts.length > 0 && (0, import_jsx_runtime13.jsx)("span", { children: translateCodexCopy(t, "codexDefaultPriorityNote") })] })] }), busy && deviceCode !== void 0 && (0, import_jsx_runtime13.jsxs)("div", { style: styles6.deviceCode, children: [(0, import_jsx_runtime13.jsx)("span", { style: styles6.statusLine, children: t("deviceCodePrompt") }), (0, import_jsx_runtime13.jsx)("span", { style: styles6.deviceCodeText, children: deviceCode.userCode }), (0, import_jsx_runtime13.jsxs)("div", { style: styles6.actions, children: [(0, import_jsx_runtime13.jsx)("button", { type: "button", onClick: () => {
      copyDeviceCode(id, deviceCode.userCode);
    }, children: copiedCode === id ? t("deviceCodeCopied") : t("deviceCodeCopy") }), (0, import_jsx_runtime13.jsx)("button", { type: "button", onClick: () => {
      window.open(deviceCode.verificationUrl, "_blank", "noopener");
    }, children: t("deviceCodeOpenPage") })] })] }), busy && deviceCode === void 0 && (0, import_jsx_runtime13.jsxs)("details", { style: styles6.manual, children: [(0, import_jsx_runtime13.jsx)("summary", { children: t("manualSummary") }), (0, import_jsx_runtime13.jsxs)("div", { style: styles6.manualRow, children: [(0, import_jsx_runtime13.jsx)("input", { style: styles6.manualInput, value: manualDrafts[id], placeholder: t(id === "google-ai-ultra" ? "googleCallbackHint" : "manualPlaceholder"), onChange: (event) => setManualDrafts((prev) => ({ ...prev, [id]: event.target.value })) }), (0, import_jsx_runtime13.jsx)("button", { type: "button", onClick: () => {
      void submitManual(id);
    }, children: t("submit") })] })] })] }, id);
  });
  const displayToolbarNode = (0, import_jsx_runtime13.jsxs)("div", { className: "dsh-subscriptions-toolbar", children: [(0, import_jsx_runtime13.jsx)("span", { className: "dsh-subscriptions-toolbar-summary", children: partition.hasAnyConnected ? translateCodexCopy(t, "displayConnectedSummary", { count: partition.connectedCount }) : translateCodexCopy(t, "displayAllUnboundSummary") }), (0, import_jsx_runtime13.jsxs)("div", { className: "dsh-subscriptions-toolbar-actions", children: [partition.isCustomPreference && (0, import_jsx_runtime13.jsx)("button", { type: "button", className: "dsh-subscription-quiet", "data-display-action": "reset-auto", onClick: handleResetAutoProviders, children: translateCodexCopy(t, "displayResetAuto") }), (0, import_jsx_runtime13.jsx)("button", { type: "button", className: "dsh-subscriptions-display-toggle", "data-subscriptions-display-toggle": "true", "aria-expanded": displayPanelOpen, "aria-controls": displayPanelId, onClick: () => setDisplayPanelOpen((open2) => !open2), children: translateCodexCopy(t, "displayManage") })] })] });
  const displayPanelNode = displayPanelOpen && (0, import_jsx_runtime13.jsxs)("section", { id: displayPanelId, className: "dsh-subscriptions-display-panel", "data-subscriptions-display-panel": "true", "aria-label": translateCodexCopy(t, "displayManageTitle"), children: [(0, import_jsx_runtime13.jsxs)("div", { className: "dsh-subscriptions-display-header", children: [(0, import_jsx_runtime13.jsx)("strong", { children: translateCodexCopy(t, "displayManageTitle") }), (0, import_jsx_runtime13.jsxs)("div", { className: "dsh-subscriptions-display-header-actions", children: [(0, import_jsx_runtime13.jsx)("button", { type: "button", "data-display-action": "show-all", onClick: handleShowAllProviders, children: translateCodexCopy(t, "displayShowAll") }), (0, import_jsx_runtime13.jsx)("button", { type: "button", "data-display-action": "reset-auto", onClick: handleResetAutoProviders, children: translateCodexCopy(t, "displayResetAuto") }), (0, import_jsx_runtime13.jsx)("button", { type: "button", className: "dsh-subscription-quiet", onClick: () => setDisplayPanelOpen(false), children: t("preferencesClose") })] })] }), (0, import_jsx_runtime13.jsx)("p", { className: "dsh-subscription-hint", children: translateCodexCopy(t, "displayManageHint") }), displayStorageWarn && (0, import_jsx_runtime13.jsx)("p", { role: "status", className: "dsh-subscription-hint", "data-display-storage-warning": "true", children: translateCodexCopy(t, "displayStorageFallback") }), (0, import_jsx_runtime13.jsx)("div", { className: "dsh-subscriptions-display-list", children: sortedProviders.map(({ id, name }) => {
    const status = statuses[id];
    const meta = partition.metaById[id];
    const label = status?.displayName || name;
    return (0, import_jsx_runtime13.jsxs)("div", { className: "dsh-subscriptions-display-row", "data-display-row": id, children: [(0, import_jsx_runtime13.jsxs)("div", { className: "dsh-subscriptions-display-identity", children: [(0, import_jsx_runtime13.jsx)("span", { style: { ...styles6.dot, background: dotColor(status) } }), (0, import_jsx_runtime13.jsx)("span", { className: "dsh-subscriptions-display-name", children: label }), meta?.locked && (0, import_jsx_runtime13.jsx)("span", { className: meta.lockReason === "error" ? "dsh-codex-badge dsh-codex-badge-diag-error" : meta.lockReason === "busy" ? "dsh-codex-badge dsh-codex-badge-diag-warn" : "dsh-codex-badge dsh-codex-badge-muted", children: lockReasonLabel(meta.lockReason) })] }), (0, import_jsx_runtime13.jsxs)("div", { className: "dsh-subscriptions-display-controls", children: [!meta?.locked && (0, import_jsx_runtime13.jsx)("button", { type: "button", "data-display-login": id, onClick: () => {
      void login(id);
    }, children: t("login") }), (0, import_jsx_runtime13.jsx)("button", { type: "button", "data-display-toggle-provider": id, "aria-pressed": meta?.visible === true, disabled: meta?.locked === true, onClick: () => {
      if (meta?.locked)
        return;
      if (meta?.visible)
        handleHideProvider(id);
      else
        handleShowProvider(id);
    }, children: meta?.visible ? translateCodexCopy(t, "displayVisibleState") : translateCodexCopy(t, "displayHiddenState") })] })] }, id);
  }) })] });
  const emptyStateNode = partition.statusLoaded && !partition.hasAnyConnected && !(buddyCard && codebuddy.connected) && (0, import_jsx_runtime13.jsxs)("section", { className: "dsh-subscriptions-empty-banner", "data-subscriptions-empty-state": "true", "aria-label": translateCodexCopy(t, "emptyStateTitle"), children: [(0, import_jsx_runtime13.jsxs)("div", { className: "dsh-subscriptions-empty-copy", children: [(0, import_jsx_runtime13.jsx)("strong", { children: translateCodexCopy(t, "emptyStateTitle") }), (0, import_jsx_runtime13.jsx)("span", { className: "dsh-subscription-hint", children: translateCodexCopy(t, "emptyStateBody") })] }), (0, import_jsx_runtime13.jsx)("div", { className: "dsh-subscriptions-empty-actions", children: sortedProviders.map(({ id, name }) => {
    const status = statuses[id];
    const busy = status?.busy === true;
    return (0, import_jsx_runtime13.jsx)("button", { type: "button", "data-empty-login": id, disabled: busy, onClick: () => {
      void login(id);
    }, children: status?.displayName || name }, id);
  }) })] });
  const moreProvidersNode = partition.hidden.length > 0 && (0, import_jsx_runtime13.jsxs)("details", { className: "dsh-subscriptions-more-providers", "data-more-providers": "true", children: [(0, import_jsx_runtime13.jsxs)("summary", { className: "dsh-subscriptions-more-summary", children: [(0, import_jsx_runtime13.jsx)("span", { className: "dsh-subscriptions-more-title", children: translateCodexCopy(t, "displayMoreProviders", { count: partition.hidden.length }) }), (0, import_jsx_runtime13.jsx)("span", { className: "dsh-subscriptions-more-preview", children: partition.hidden.map(({ id, name }) => statuses[id]?.displayName || name).join(" · ") })] }), (0, import_jsx_runtime13.jsxs)("div", { className: "dsh-subscriptions-more-body", children: [displayStorageWarn && (0, import_jsx_runtime13.jsx)("p", { role: "status", className: "dsh-subscription-hint", "data-display-storage-warning": "true", children: translateCodexCopy(t, "displayStorageFallback") }), (0, import_jsx_runtime13.jsx)("div", { className: "dsh-subscriptions-more-list", children: partition.hidden.map(({ id, name }) => {
    const status = statuses[id];
    return (0, import_jsx_runtime13.jsxs)("div", { className: "dsh-subscriptions-more-item", "data-more-provider": id, children: [(0, import_jsx_runtime13.jsxs)("div", { className: "dsh-subscriptions-more-identity", children: [(0, import_jsx_runtime13.jsx)("span", { style: { ...styles6.dot, background: dotColor(status) } }), (0, import_jsx_runtime13.jsx)("span", { className: "dsh-subscriptions-more-name", children: status?.displayName || name }), (0, import_jsx_runtime13.jsx)("small", { className: "dsh-subscription-hint", children: statusText(t, status) })] }), (0, import_jsx_runtime13.jsxs)("div", { className: "dsh-subscriptions-more-actions", children: [(0, import_jsx_runtime13.jsx)("button", { type: "button", "data-more-login": id, onClick: () => {
      void login(id);
    }, children: t("login") }), (0, import_jsx_runtime13.jsx)("button", { type: "button", "data-more-show": id, onClick: () => handleShowProvider(id), children: translateCodexCopy(t, "displayShowCard") })] })] }, id);
  }) }), (0, import_jsx_runtime13.jsxs)("div", { className: "dsh-subscriptions-more-footer", children: [(0, import_jsx_runtime13.jsx)("button", { type: "button", "data-more-show-all": "true", onClick: handleShowAllProviders, children: translateCodexCopy(t, "displayShowAll") }), partition.isCustomPreference && (0, import_jsx_runtime13.jsx)("button", { type: "button", className: "dsh-subscription-quiet", "data-more-reset-auto": "true", onClick: handleResetAutoProviders, children: translateCodexCopy(t, "displayResetAuto") })] })] })] });
  const resetTargetAccount = resetConfirmation ? statuses.codex?.accounts.find((a) => a.key === resetConfirmation.account) : void 0;
  function accountToggle(group, groupKey, bodyId, isExpanded, summaryTitle, isMultiCodexGroup = false, summaryPlans = [], anomalySummary) {
    return (0, import_jsx_runtime13.jsxs)("button", { type: "button", className: "dsh-subscription-account-summary", "data-account-toggle": group.id, "aria-expanded": isExpanded, "aria-controls": bodyId, onClick: () => toggleAccountGroup(groupKey), children: [(0, import_jsx_runtime13.jsxs)("span", { className: "dsh-subscription-account-summary-main", children: [(0, import_jsx_runtime13.jsx)("span", { className: "dsh-subscription-account-summary-name", children: summaryTitle }), (0, import_jsx_runtime13.jsxs)("span", { className: "dsh-codex-badges", children: [isMultiCodexGroup && (0, import_jsx_runtime13.jsx)("span", { className: "dsh-codex-badge dsh-codex-badge-muted", "data-codex-auth-count": group.accounts.length, children: translateCodexCopy(t, "codexGroupAuthCount", { count: group.accounts.length }) }), summaryPlans.map((planLabel, pIdx) => (0, import_jsx_runtime13.jsx)("span", { className: "dsh-codex-badge dsh-codex-badge-plan", "data-account-summary-plan": "true", children: planLabel }, `${planLabel}-${pIdx}`)), group.hasDefault && (0, import_jsx_runtime13.jsx)("span", { className: "dsh-codex-badge dsh-codex-badge-default", "data-account-summary-default": "true", children: t("defaultBadge") }), anomalySummary && (0, import_jsx_runtime13.jsx)("span", { className: diagBadgeClass2(anomalySummary.tone), "data-account-anomaly-summary": anomalySummary.code, children: anomalySummary.text })] })] }), (0, import_jsx_runtime13.jsxs)("span", { className: "dsh-subscription-account-summary-chevron", "aria-hidden": "true", children: [isExpanded ? t("modelsCollapse") : t("modelsExpand"), (0, import_jsx_runtime13.jsx)("svg", { width: "12", height: "12", viewBox: "0 0 16 16", children: (0, import_jsx_runtime13.jsx)("path", { d: "m4 6 4 4 4-4", fill: "none", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round", strokeLinejoin: "round" }) })] })] });
  }
  const open = expandedAccounts["deck-agy"] === true;
  const agyBody = `${accountsSectionId}-agy`;
  if (agy) providerCards.push((0, import_jsx_runtime13.jsxs)("section", {
    "data-agy-card": "",
    "data-provider-id": "deck-agy",
    className: "dsh-subscription-settings-card dsh-subscription-provider-card",
    style: { ...styles6.card, minWidth: 0, overflowWrap: "anywhere" },
    children: [
      (0, import_jsx_runtime13.jsxs)("div", { className: "dsh-subscription-provider-header", children: [
        (0, import_jsx_runtime13.jsxs)("div", { className: "dsh-subscription-provider-identity", children: [
          (0, import_jsx_runtime13.jsxs)("div", { style: { ...styles6.cardHeader, flexWrap: "wrap" }, children: [
            (0, import_jsx_runtime13.jsx)("span", { "aria-hidden": true, style: { ...styles6.dot, background: agy.connected ? "var(--dsw-alias-state-success-primary)" : "var(--dsw-alias-label-dimmed)" } }),
            handle("deck-agy", "Antigravity CLI"),
            (0, import_jsx_runtime13.jsx)("small", { style: styles6.statusLine, children: agy.version })
          ] }),
          (0, import_jsx_runtime13.jsx)("p", { role: "status", style: styles6.statusLine, children: agy.status }),
          agy.scanning && (0, import_jsx_runtime13.jsx)("p", { role: "status", style: { margin: 0, fontSize: 12, lineHeight: "18px", color: "var(--dsw-alias-label-secondary)" }, children: agy.scanning })
        ] }),
        (0, import_jsx_runtime13.jsxs)("div", { className: "dsh-subscription-provider-actions", children: [
          agy.headerExtra,
          (0, import_jsx_runtime13.jsxs)("button", {
            type: "button",
            "data-agy-manage": "",
            "aria-haspopup": "dialog",
            onClick: () => setManagedProvider({ id: "deck-agy" }),
            children: [(0, import_jsx_runtime13.jsx)(ProviderActionIcon, { icon: "manage" }), t("accountsManage")]
          })
        ] })
      ] }),
      (0, import_jsx_runtime13.jsxs)("div", { className: "dsh-subscription-account-group", "data-account-group": "deck-agy", "data-expanded": String(open), children: [
        accountToggle({ id: "deck-agy" }, "deck-agy", agyBody, open, agy.email || (agy.en ? "Default local account" : "本机默认账号")),
        open && (0, import_jsx_runtime13.jsx)("div", { id: agyBody, className: "dsh-subscription-account-details", children: agy.rows.map(({ name, remaining, date }, index) => {
          const used = 100 - remaining;
          const color = usageBarColor(used);
          return (0, import_jsx_runtime13.jsxs)("div", { style: styles6.usageRow, children: [
            (0, import_jsx_runtime13.jsxs)("div", { style: { ...styles6.usageMeta, flexWrap: "wrap", minWidth: 0 }, children: [
              (0, import_jsx_runtime13.jsx)("span", { children: name }),
              (0, import_jsx_runtime13.jsxs)("span", { style: { color, fontVariantNumeric: "tabular-nums" }, children: [
                quotaText(used, quotaMode, t),
                date && ` · ${t("usageResets", { date })}`
              ] })
            ] }),
            (0, import_jsx_runtime13.jsx)("div", { style: styles6.usageTrack, "aria-hidden": true, children: (0, import_jsx_runtime13.jsx)("div", { style: { ...styles6.usageFill, width: `${quotaPercent(used, quotaMode)}%`, background: color } }) })
          ] }, index);
        }) })
      ] }),
      agy.oar,
      agy.visibility(t)
    ]
  }, "deck-agy"));
  if (buddyCard) providerCards.push(buddyCard);
  providerCards.sort((a, b) => ids.indexOf(a.props["data-provider-id"]) - ids.indexOf(b.props["data-provider-id"]));
  const accountsContent = (0, import_jsx_runtime13.jsxs)(import_jsx_runtime13.Fragment, { children: [displayToolbarNode, displayPanelNode, emptyStateNode, providerCards.length > 0 && (0, import_jsx_runtime13.jsx)("section", { className: "dsh-subscriptions-providers-grid", style: { gridTemplateColumns: "minmax(0, 1fr)" }, "aria-label": t("providerTabs"), children: providerCards }), moreProvidersNode] });
  return (0, import_jsx_runtime13.jsxs)("div", { className: outerClassName, style: outerStyle, children: [(0, import_jsx_runtime13.jsx)("style", { children: providerSettingsCss }), preferencesOpen && preferencesNode, wrapAccountsPanel(accountsContent), managedProvider?.id === "deck-agy" ? agy?.editor(() => setManagedProvider(void 0), t) : managedProvider && (0, import_jsx_runtime13.jsx)(ProviderAccountManager, { provider: managedProvider.id, name: managedProvider.name, rpc, t, statusAccounts: statuses[managedProvider.id]?.accounts, onAddWorkspace: managedProvider.id === "codex" ? () => {
    void login("codex");
  } : void 0, onRefreshStatus: refresh, accountsVersion: JSON.stringify((statuses[managedProvider.id]?.accounts ?? []).map((account) => account.key).sort()), onClose: () => {
    setManagedProvider(void 0);
    void refresh();
    onAccountsChange?.();
  } }), (0, import_jsx_runtime13.jsx)("style", { children: ".subscriptions-reset-dialog::backdrop { background: var(--dsw-alias-bg-mask-1, #0006); backdrop-filter: var(--dsw-mask-blur, none); }" }), (0, import_jsx_runtime13.jsx)("dialog", { ref: resetDialogRef, className: "subscriptions-reset-dialog", "aria-labelledby": "subscriptions-reset-title", onCancel: () => setResetConfirmation(void 0), onClose: () => setResetConfirmation(void 0), style: { ...styles6.modal, display: resetConfirmation ? "flex" : "none", margin: "auto", color: "var(--dsw-alias-label-primary)" }, children: resetConfirmation && (0, import_jsx_runtime13.jsxs)(import_jsx_runtime13.Fragment, { children: [(0, import_jsx_runtime13.jsx)("h3", { id: "subscriptions-reset-title", style: { ...styles6.modalTitle, margin: 0 }, children: t("resetUseConfirmTitle") }), (0, import_jsx_runtime13.jsx)("p", { style: { ...styles6.statusLine, overflowWrap: "anywhere" }, children: resetTargetAccount ? formatCodexConfirmLabel(resetTargetAccount, usages[`codex:${resetTargetAccount.key}`], t) : resetConfirmation.account }), (0, import_jsx_runtime13.jsxs)("div", { style: { ...styles6.usageMeta, gap: 12 }, children: [(0, import_jsx_runtime13.jsx)("span", { children: t("usageWeekly") }), (0, import_jsx_runtime13.jsxs)("strong", { children: [Math.round(resetConfirmation.weeklyUsedPercent), "%"] })] }), (0, import_jsx_runtime13.jsx)("div", { style: styles6.usageMeta, children: (0, import_jsx_runtime13.jsx)("span", { children: resetConfirmation.creditExpiresAt === void 0 ? t("resetCreditExpiryUnknown") : t("resetCreditExpires", { date: new Date(resetConfirmation.creditExpiresAt).toLocaleString() }) }) }), (0, import_jsx_runtime13.jsx)("p", { style: { ...styles6.statusLine, margin: "4px 0" }, children: t("resetUseWarning") }), (0, import_jsx_runtime13.jsxs)("label", { style: { display: "flex", gap: 8, alignItems: "flex-start", fontSize: 12 }, children: [(0, import_jsx_runtime13.jsx)("input", { type: "checkbox", checked: resetAcknowledged, onChange: (e) => setResetAcknowledged(e.target.checked) }), t("resetUseAcknowledge")] }), (0, import_jsx_runtime13.jsxs)("div", { className: "dsh-subscription-dialog-actions", style: { ...styles6.actions, justifyContent: "flex-end", marginTop: 8 }, children: [(0, import_jsx_runtime13.jsx)("button", { type: "button", autoFocus: true, onClick: () => setResetConfirmation(void 0), children: t("cancel") }), (0, import_jsx_runtime13.jsx)("button", { type: "button", className: "dsh-subscription-primary", style: { opacity: resetAcknowledged ? 1 : 0.35, cursor: resetAcknowledged ? "pointer" : "not-allowed" }, disabled: !resetAcknowledged || resetBusy, onClick: () => {
    void consumeReset();
  }, children: t("resetUseConfirm") })] })] }) }), proxyOpen && (0, import_jsx_runtime13.jsx)("div", { style: styles6.modalOverlay, onClick: () => setProxyOpen(false), children: (0, import_jsx_runtime13.jsxs)("div", { style: styles6.modal, onClick: (event) => event.stopPropagation(), children: [(0, import_jsx_runtime13.jsxs)("div", { style: styles6.modalHeader, children: [(0, import_jsx_runtime13.jsx)("span", { style: styles6.modalTitle, children: t("proxyDialogTitle") }), (0, import_jsx_runtime13.jsx)("button", { type: "button", style: { marginLeft: "auto" }, onClick: () => setProxyOpen(false), children: t("proxyDialogClose") })] }), (0, import_jsx_runtime13.jsxs)("label", { style: styles6.proxyCheck, children: [(0, import_jsx_runtime13.jsx)("input", { type: "checkbox", checked: proxyEnabled, onChange: (event) => setProxyEnabled(event.target.checked) }), (0, import_jsx_runtime13.jsx)("span", { children: t("proxyEnabled") })] }), (0, import_jsx_runtime13.jsxs)("label", { style: styles6.proxyField, children: [(0, import_jsx_runtime13.jsx)("span", { style: styles6.proxyLabel, children: t("proxyUrl") }), (0, import_jsx_runtime13.jsx)("input", { style: styles6.proxyInput, value: proxyUrl, placeholder: t("proxyUrlPlaceholder"), onChange: (event) => setProxyUrl(event.target.value) }), (0, import_jsx_runtime13.jsx)("p", { style: styles6.proxyHint, children: t("proxyUrlHint") })] }), (0, import_jsx_runtime13.jsxs)("label", { style: styles6.proxyField, children: [(0, import_jsx_runtime13.jsx)("span", { style: styles6.proxyLabel, children: t("proxyUsername") }), (0, import_jsx_runtime13.jsx)("input", { style: styles6.proxyInput, value: proxyUsername, placeholder: t("proxyUsernamePlaceholder"), onChange: (event) => setProxyUsername(event.target.value) })] }), (0, import_jsx_runtime13.jsxs)("div", { style: styles6.proxyField, children: [(0, import_jsx_runtime13.jsx)("span", { style: styles6.proxyLabel, children: t("proxyPassword") }), (0, import_jsx_runtime13.jsx)("input", { type: "password", style: styles6.proxyInput, value: proxyPassword, placeholder: t("proxyPasswordPlaceholder"), onChange: (event) => setProxyPassword(event.target.value) }), (0, import_jsx_runtime13.jsxs)("label", { style: styles6.proxyCheck, children: [(0, import_jsx_runtime13.jsx)("input", { type: "checkbox", checked: proxyClearPassword, onChange: (event) => setProxyClearPassword(event.target.checked) }), (0, import_jsx_runtime13.jsx)("span", { children: t("proxyClearPassword") })] })] }), (0, import_jsx_runtime13.jsxs)("label", { style: styles6.proxyField, children: [(0, import_jsx_runtime13.jsx)("span", { style: styles6.proxyLabel, children: t("proxyBypass") }), (0, import_jsx_runtime13.jsx)("input", { style: styles6.proxyInput, value: proxyBypass, placeholder: t("proxyBypassPlaceholder"), onChange: (event) => setProxyBypass(event.target.value) }), (0, import_jsx_runtime13.jsx)("p", { style: styles6.proxyHint, children: t("proxyBypassHint") })] }), (0, import_jsx_runtime13.jsx)("p", { style: styles6.proxyHint, children: t("proxyNote") }), proxyMessage !== void 0 && (0, import_jsx_runtime13.jsx)("p", { style: { ...styles6.proxyMessage, color: messageColor(proxyMessage.tone) }, children: proxyMessage.text }), proxyTestResult !== void 0 && (0, import_jsx_runtime13.jsx)("p", { style: {
    ...styles6.proxyMessage,
    color: proxyTestResult.ok ? "var(--dsw-alias-state-success-primary)" : "var(--dsw-alias-state-error-primary)"
  }, children: proxyTestResult.ok ? proxyTestResult.viaProxy ? t("proxyTestOk", { status: String(proxyTestResult.status), ms: String(proxyTestResult.latencyMs) }) : t("proxyTestOkDirect", { status: String(proxyTestResult.status), ms: String(proxyTestResult.latencyMs) }) : t("proxyTestFail", { message: proxyTestResult.error ?? "" }) }), (0, import_jsx_runtime13.jsxs)("div", { className: "dsh-subscription-dialog-actions", style: styles6.proxyActions, children: [(0, import_jsx_runtime13.jsx)("button", { type: "button", disabled: proxyTesting, onClick: () => {
    void testProxy();
  }, children: proxyTesting ? t("proxyTesting") : t("proxyTest") }), (0, import_jsx_runtime13.jsx)("button", { type: "button", className: "dsh-subscription-primary", disabled: proxySaving, onClick: () => {
    void saveProxy();
  }, children: proxySaving ? t("proxySaving") : t("proxySave") }), (0, import_jsx_runtime13.jsx)("button", { type: "button", onClick: () => setProxyOpen(false), children: t("proxyCancel") })] })] }) })] });
}

// vendor/subscriptions/lib/client/SpeedSelect.js
function createSpeedLoader(connection, models, sessionId) {
  return async () => {
    const directories = models();
    const directory = directories?.directoryFor(sessionId);
    const current = (await directory?.load())?.current ?? null;
    const state = await callSubscriptionsAuth(connection.rpc, "speed", {
      sessionId,
      ...current?.provider === "codex" ? { model: current.model } : {}
    });
    const visible = current !== null && current.provider === "codex" && state.fastModels.includes(current.model);
    const latest = (await directory?.load())?.current ?? null;
    if (latest?.provider !== current?.provider || latest?.model !== current?.model) {
      throw new Error("Model changed while loading speed");
    }
    return { visible, tier: state.tier, ...visible && current ? { model: current.model } : {} };
  };
}
function createSpeedSetter(connection, sessionId, models) {
  return async (tier, displayedModel) => {
    try {
      const directories = models?.();
      const current = directories === void 0 ? null : (await directories.directoryFor(sessionId).load()).current;
      if (models !== void 0 && current?.provider !== "codex")
        return false;
      if (displayedModel !== void 0 && current?.model !== displayedModel)
        return false;
      await callSubscriptionsAuth(connection.rpc, "setSpeed", {
        sessionId,
        tier,
        ...current?.provider === "codex" ? { model: current.model } : {}
      });
      return true;
    } catch {
      return false;
    }
  };
}
function fallbackTranslate4(key) {
  return en[key];
}
var TIERS = ["standard", "fast"];
var POLL_INTERVAL_MS2 = 3e3;
function SpeedSelect({ loadSpeed, setSpeed, t }) {
  const translate = t ?? fallbackTranslate4;
  const [state, setState] = (0, import_react13.useState)(null);
  const [open, setOpen] = (0, import_react13.useState)(false);
  const [busy, setBusy] = (0, import_react13.useState)(false);
  const rootRef = (0, import_react13.useRef)(null);
  const loadRef = (0, import_react13.useRef)(loadSpeed);
  loadRef.current = loadSpeed;
  const generation = (0, import_react13.useRef)(0);
  const mounted = (0, import_react13.useRef)(false);
  const refresh = async () => {
    if (!mounted.current)
      return;
    const id = ++generation.current;
    try {
      const loaded = await loadRef.current?.();
      if (loaded && id === generation.current)
        setState(loaded);
    } catch {
    }
  };
  (0, import_react13.useEffect)(() => {
    if (loadRef.current === void 0)
      return;
    mounted.current = true;
    let cancelled = false;
    let inflight = false;
    const reload2 = () => {
      const load = loadRef.current;
      if (load === void 0 || inflight || cancelled)
        return;
      inflight = true;
      void refresh().finally(() => {
        inflight = false;
      });
    };
    reload2();
    const timer = setInterval(reload2, POLL_INTERVAL_MS2);
    return () => {
      mounted.current = false;
      ++generation.current;
      cancelled = true;
      clearInterval(timer);
    };
  }, []);
  (0, import_react13.useEffect)(() => {
    if (!open)
      return;
    const closeOutside = (event) => {
      if (!rootRef.current?.contains(event.target))
        setOpen(false);
    };
    document.addEventListener("mousedown", closeOutside);
    return () => {
      document.removeEventListener("mousedown", closeOutside);
    };
  }, [open]);
  if (loadSpeed === void 0 || setSpeed === void 0 || state === null || !state.visible) {
    return null;
  }
  const choose = (tier) => {
    if (busy)
      return;
    if (tier === state.tier) {
      setOpen(false);
      return;
    }
    setBusy(true);
    void setSpeed(tier, state.model).then((ok) => {
      if (!mounted.current)
        return;
      setBusy(false);
      if (ok)
        setOpen(false);
      void refresh();
    }, () => {
      if (mounted.current) {
        setBusy(false);
        void refresh();
      }
    });
  };
  const show = () => {
    setOpen(true);
    void refresh();
  };
  const tierName = (tier) => translate(tier === "fast" ? "speedFast" : "speedStandard");
  const tierDescription = (tier) => translate(tier === "fast" ? "speedFastDescription" : "speedStandardDescription");
  const triggerLabel = `${translate("speed")} · ${tierName(state.tier)}`;
  return (0, import_jsx_runtime14.jsxs)("div", { ref: rootRef, className: "dsh-subscription-speed", style: styles7.root, onKeyDown: (event) => {
    if (event.key === "Escape" && open) {
      event.preventDefault();
      setOpen(false);
    }
  }, children: [(0, import_jsx_runtime14.jsx)("style", { children: subscriptionChromeCss }), open && (0, import_jsx_runtime14.jsx)("div", { style: styles7.menu, role: "menu", "aria-label": translate("speed"), children: TIERS.map((tier) => (0, import_jsx_runtime14.jsxs)("button", { type: "button", role: "menuitemradio", "aria-checked": tier === state.tier, style: styles7.item, disabled: busy, onClick: () => {
    choose(tier);
  }, children: [(0, import_jsx_runtime14.jsx)("span", { style: styles7.itemCheck, children: tier === state.tier ? "✓" : "" }), (0, import_jsx_runtime14.jsxs)("span", { style: styles7.itemText, children: [(0, import_jsx_runtime14.jsx)("span", { style: styles7.itemName, children: tierName(tier) }), (0, import_jsx_runtime14.jsx)("span", { style: styles7.itemDescription, children: tierDescription(tier) })] })] }, tier)) }), (0, import_jsx_runtime14.jsx)("button", { type: "button", style: styles7.trigger, "aria-haspopup": "menu", "aria-expanded": open, title: triggerLabel, disabled: busy, onClick: () => {
    if (open)
      setOpen(false);
    else
      show();
  }, children: triggerLabel })] });
}
var styles7 = {
  root: { position: "relative", display: "inline-flex" },
  trigger: {
    border: "0.5px solid var(--dsw-alias-border-l3)",
    borderRadius: "var(--dsw-radius-sm, 8px)",
    background: "var(--dsh-subscription-speed-hover, transparent)",
    color: "var(--dsw-alias-label-secondary)",
    font: "inherit",
    fontSize: 12,
    lineHeight: "18px",
    padding: "2px 8px",
    cursor: "pointer",
    whiteSpace: "nowrap"
  },
  menu: {
    position: "absolute",
    bottom: "100%",
    right: 0,
    marginBottom: 4,
    minWidth: 180,
    padding: 4,
    zIndex: 20,
    background: "var(--dsw-specific-menu, var(--dsw-alias-bg-layer-2))",
    border: 0,
    boxShadow: "var(--dsw-elevation-prominent)",
    borderRadius: "var(--dsw-radius-lg, 16px)",
    display: "flex",
    flexDirection: "column",
    gap: 2
  },
  item: {
    display: "flex",
    alignItems: "flex-start",
    gap: 6,
    width: "100%",
    border: "none",
    borderRadius: "var(--dsw-radius-sm, 8px)",
    background: "var(--dsh-subscription-speed-hover, transparent)",
    padding: "6px 8px",
    cursor: "pointer",
    font: "inherit",
    textAlign: "left"
  },
  itemCheck: {
    width: 14,
    flexShrink: 0,
    fontSize: 12,
    lineHeight: "18px",
    color: "var(--dsw-alias-label-primary)"
  },
  itemText: { display: "flex", flexDirection: "column" },
  itemName: { fontSize: 12, lineHeight: "18px", color: "var(--dsw-alias-label-primary)" },
  itemDescription: { fontSize: 11, lineHeight: "16px", color: "var(--dsw-alias-label-tertiary)" }
};

// vendor/subscriptions/lib/client/SubscriptionUsageBadge.js
var import_jsx_runtime15 = require("react/jsx-runtime");
var import_react15 = require("react");
var import_react_dom2 = require("react-dom");

// vendor/subscriptions/lib/client/use-badge-position.js
var import_react14 = require("react");
function badgePosition(anchor, panel, viewport, gap, margin) {
  const clamp = (value, max) => Math.max(margin, Math.min(value, Math.max(margin, max)));
  const above = anchor.top - gap - panel.height;
  const preferredTop = above >= margin ? above : anchor.bottom + gap;
  return {
    left: clamp(anchor.left, viewport.width - margin - panel.width),
    top: clamp(preferredTop, viewport.height - margin - panel.height)
  };
}
function useBadgePosition(open, anchorRef, panelRef, gap, margin) {
  const [position, setPosition] = (0, import_react14.useState)(null);
  (0, import_react14.useLayoutEffect)(() => {
    if (!open) {
      setPosition(null);
      return;
    }
    const anchor = anchorRef.current;
    const panel = panelRef.current;
    if (anchor === null || panel === null)
      return;
    const place = () => {
      const next = badgePosition(anchor.getBoundingClientRect(), panel.getBoundingClientRect(), { width: window.innerWidth, height: window.innerHeight }, gap, margin);
      setPosition((previous) => previous?.left === next.left && previous.top === next.top ? previous : next);
    };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    const observer = typeof ResizeObserver === "undefined" ? void 0 : new ResizeObserver(place);
    observer?.observe(anchor);
    observer?.observe(panel);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
      observer?.disconnect();
    };
  }, [open, anchorRef, panelRef, gap, margin]);
  return position;
}

// vendor/subscriptions/lib/client/SubscriptionUsageBadge.js
function usageBadgeIcon(icons) {
  return hostIcon(icons, "DataOutline");
}
var UsageBadgeIcon = usageBadgeIcon(primitives_exports);
var USAGE_POLL_INTERVAL_MS = 15 * 6e4;
var MODEL_POLL_INTERVAL_MS = 3e3;
var PANEL_GAP = 8;
var PANEL_MARGIN = 12;
function accountWindowExhausted(account) {
  return account.windows.some((window2) => window2.scope === void 0 && Number.isFinite(window2.usedPercent) && window2.usedPercent >= 100);
}
function accountHasSpendableCredits(account) {
  const credits = account.usage?.credits;
  if (credits === void 0 || credits.overageLimitReached === true)
    return false;
  if (credits.unlimited)
    return true;
  if (credits.balance !== void 0) {
    const balance = Number(credits.balance);
    return Number.isFinite(balance) && balance > 0;
  }
  return credits.hasCredits;
}
function CodexExhaustionNotice({ display, translate }) {
  if (display.provider !== "codex" || display.accounts.length === 0 || !display.accounts.every(accountWindowExhausted))
    return null;
  const key = display.accounts.some(accountHasSpendableCredits) ? "usageBadgeCodexCreditsFallback" : "usageBadgeAllCodexExhausted";
  return (0, import_jsx_runtime15.jsx)("p", { role: "status", children: translate(key) });
}
function pillAccountOf(d) {
  return d.accounts.find((a) => a.isDefault) ?? d.accounts[0];
}
function enabledBadgeRoster(providers) {
  const roster = [];
  for (const provider of Object.keys(providers)) {
    if (provider === "google-ai-ultra")
      continue;
    const status = providers[provider];
    for (const account of accountsOf(status))
      roster.push({ provider, account });
  }
  return roster;
}
var PROVIDER_NAMES = {
  codex: "Codex",
  claude: "Claude",
  grok: "Grok",
  copilot: "Copilot",
  "google-ai-ultra": "Google AI Ultra"
};
function createCurrentModelReader(models, sessionId) {
  return async () => {
    const directories = models();
    if (directories === void 0)
      return void 0;
    const { current } = await directories.directoryFor(sessionId).load();
    return current ?? void 0;
  };
}
function windowLabel(w) {
  if (w.resetsAt === void 0) {
    if (w.scope !== void 0 && w.scope !== "")
      return w.scope;
    switch (w.kind) {
      case "session":
        return "5h";
      case "weekly":
        return "Wk";
      default:
        return "W";
    }
  }
  const ms = Math.max(0, w.resetsAt - Date.now());
  const minutes = Math.floor(ms / 6e4);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  if (days > 0)
    return `${days}d ${hours % 24}h`;
  if (hours > 0)
    return `${hours}h ${minutes % 60}m`;
  return `${Math.max(1, minutes)}m`;
}
function prioritizeWindows(windows, model) {
  return model === void 0 ? [...windows] : [
    ...windows.filter((w) => w.scope === model),
    ...windows.filter((w) => w.scope !== model)
  ];
}
var WINDOW_PREVIEW_LIMIT = 4;
function previewWindows(windows, model) {
  const ordered = prioritizeWindows(windows, model);
  return { shown: ordered.slice(0, WINDOW_PREVIEW_LIMIT), hidden: ordered.slice(WINDOW_PREVIEW_LIMIT) };
}
function compactWindows(windows) {
  const rank = (w) => w.kind === "session" ? 0 : w.kind === "weekly" ? 1 : 2;
  return [...windows].sort((a, b) => rank(a) - rank(b));
}
function compactPercentages(windows, t, mode) {
  return compactWindows(windows).slice(0, 2).map((w) => quotaText(w.usedPercent, mode, t)).join(" / ");
}
function compactSegment(d, t = fallbackTranslate5, mode = "used") {
  if (d.accounts.length > 1)
    return `${d.name} · ${t("quotaSignedIn", { count: d.accounts.length })}`;
  const account = pillAccountOf(d);
  if (!account)
    return `${d.name} · ${t("quotaUnknown")}`;
  const windows = account.windows;
  if (windows.length === 0)
    return `${d.name} · ${quotaUnavailableText(account.usage, account.loadFailed === true, t) ?? t("usageNoWindows")}`;
  return `${d.name} · ${compactPercentages(windows, t, mode)}`;
}
function retainSubscriptionSelection(previous, current) {
  if (current === void 0)
    return previous;
  return Object.hasOwn(PROVIDER_NAMES, current.provider) ? current : void 0;
}
function collapsedDisplays(displays, current) {
  const match = displays.find((d) => d.provider === current);
  return match === void 0 ? [] : [match];
}
function expandedDisplays(displays, current) {
  const match = displays.find((d) => d.provider === current);
  return match === void 0 ? displays : [match, ...displays.filter((d) => d !== match)];
}
function accountsOf(status) {
  if (status === void 0 || status.accounts.length === 0)
    return [];
  return [...status.accounts].sort((a, b) => Number(b.isDefault) - Number(a.isDefault));
}
function fallbackTranslate5(key, params) {
  return en[key].replace(/\{(\w+)\}/g, (_, name) => String(params?.[name] ?? ""));
}
function usageWindowLabel2(t, window2) {
  const base = window2.kind === "session" ? t("usageSession") : window2.kind === "weekly" ? t("usageWeekly") : t("usageWindow");
  return window2.scope !== void 0 && window2.scope !== "" ? `${base} · ${window2.scope}` : base;
}
function SubscriptionUsageBadge({ rpc, currentModel, openSubscriptions, t }) {
  const translate = t ?? fallbackTranslate5;
  const [displays, setDisplays] = (0, import_react15.useState)([]);
  const [selection, setSelection] = (0, import_react15.useState)(void 0);
  const [lastSubscription, setLastSubscription] = (0, import_react15.useState)(void 0);
  const displayMode = useUsageBadgeMode();
  const quotaMode = useQuotaDisplayMode();
  useQuotaClock();
  const current = selection?.provider;
  const badgeSelection = retainSubscriptionSelection(lastSubscription, selection);
  const [open, setOpen] = (0, import_react15.useState)(false);
  const [hover, setHover] = (0, import_react15.useState)(false);
  const inflightRef = (0, import_react15.useRef)(false);
  const cacheSyncRequested = (0, import_react15.useRef)(false);
  const mountedRef = (0, import_react15.useRef)(true);
  const rootRef = (0, import_react15.useRef)(null);
  const panelRef = (0, import_react15.useRef)(null);
  const seatRef = (0, import_react15.useRef)(null);
  const currentRef = (0, import_react15.useRef)(currentModel);
  currentRef.current = currentModel;
  const lastKnownRef = (0, import_react15.useRef)(/* @__PURE__ */ new Map());
  const failedAccountsRef = (0, import_react15.useRef)(/* @__PURE__ */ new Set());
  const namesRevision = (0, import_react15.useRef)(0);
  const recentNames = (0, import_react15.useRef)(/* @__PURE__ */ new Map());
  const statusRef = (0, import_react15.useRef)();
  const refresh = (0, import_react15.useCallback)(async (cacheOnly = false) => {
    if (rpc === void 0)
      return;
    if (inflightRef.current) {
      if (cacheOnly)
        cacheSyncRequested.current = true;
      return;
    }
    inflightRef.current = true;
    const revision = namesRevision.current;
    try {
      const statusResp = cacheOnly ? statusRef.current : await callSubscriptionsAuth(rpc, "status", {});
      if (!statusResp)
        return;
      statusRef.current = statusResp;
      if (!mountedRef.current)
        return;
      const roster = enabledBadgeRoster(statusResp.providers);
      const keyOf = (provider, account) => `${provider}:${account.key}`;
      const lastKnown = lastKnownRef.current;
      const failedAccounts = failedAccountsRef.current;
      const live = new Set(roster.map(({ provider, account }) => keyOf(provider, account)));
      for (const key of failedAccounts)
        if (!live.has(key))
          failedAccounts.delete(key);
      for (const key of lastKnown.keys()) {
        if (!live.has(key))
          lastKnown.delete(key);
      }
      if (roster.length === 0) {
        setDisplays([]);
        return;
      }
      const results = await Promise.allSettled(roster.map(async ({ provider, account }) => {
        const usage = cacheOnly ? readUsageCache(rpc, keyOf(provider, account)) : await callSubscriptionsAuth(rpc, "usage", { provider, account: account.key });
        if (!usage)
          throw new Error("No cached quota");
        return { provider, account, usage };
      }));
      if (!mountedRef.current)
        return;
      for (const [index, result] of results.entries()) {
        const { provider, account } = roster[index];
        const key = keyOf(provider, account);
        if (result.status === "fulfilled") {
          lastKnown.set(key, result.value.usage);
          failedAccounts.delete(key);
        } else {
          if (!cacheOnly)
            failedAccounts.add(key);
          const previous = lastKnown.get(key);
          if (previous)
            lastKnown.set(key, { ...previous, stale: true, refreshFailed: true });
        }
      }
      const byProvider = /* @__PURE__ */ new Map();
      for (const { provider, account } of roster) {
        const key = keyOf(provider, account);
        const usage = lastKnown.get(key);
        const windows = usage?.windows ?? [];
        const plan = usage?.plan ?? account.plan;
        const workspaceHint = sanitizeWorkspaceHint(account.workspaceHint);
        const row = {
          key: account.key,
          loadFailed: failedAccounts.has(key),
          ...usage === void 0 ? {} : { usage },
          isDefault: account.isDefault,
          ...account.account === void 0 ? {} : { account: account.account },
          ...plan === void 0 ? {} : { plan: provider === "codex" ? formatCodexPlan(plan) ?? plan : plan },
          ...workspaceHint === void 0 ? {} : { workspaceHint },
          // Filter only the display row, not lastKnown: restoring visibility
          // must also work when the next usage request fails and uses the cache.
          windows
        };
        const display = byProvider.get(provider);
        if (display === void 0)
          byProvider.set(provider, { provider, name: statusResp.providers[provider]?.displayName || PROVIDER_NAMES[provider], accounts: [row] });
        else
          display.accounts.push(row);
      }
      setDisplays([...byProvider.values()].map((row) => {
        const saved = recentNames.current.get(row.provider);
        return saved && saved.revision > revision ? { ...row, name: saved.name } : row;
      }));
    } catch {
      for (const key of lastKnownRef.current.keys())
        failUsage(rpc, key);
      if (mountedRef.current)
        setDisplays((previous) => previous.map((display) => ({
          ...display,
          accounts: display.accounts.map((account) => ({
            ...account,
            ...account.usage ? { usage: { ...account.usage, stale: true, refreshFailed: true } } : {}
          }))
        })));
    } finally {
      inflightRef.current = false;
      if (cacheSyncRequested.current && mountedRef.current) {
        cacheSyncRequested.current = false;
        queueMicrotask(() => {
          void refresh(true);
        });
      }
    }
  }, [rpc]);
  (0, import_react15.useEffect)(() => {
    if (!rpc || displayMode === "hidden")
      return;
    const sync = () => {
      void refresh(true);
    };
    const unsubscribe = subscribeUsage(rpc, sync);
    window.addEventListener("focus", sync);
    return () => {
      unsubscribe();
      window.removeEventListener("focus", sync);
    };
  }, [rpc, displayMode, refresh]);
  (0, import_react15.useEffect)(() => {
    const update = (event) => {
      const { provider, displayName } = event.detail;
      recentNames.current.set(provider, { revision: ++namesRevision.current, name: displayName || PROVIDER_NAMES[provider] });
      setDisplays((current2) => current2.map((row) => row.provider === provider ? { ...row, name: displayName || PROVIDER_NAMES[provider] } : row));
    };
    window.addEventListener(DISPLAY_NAME_CHANGED, update);
    return () => {
      window.removeEventListener(DISPLAY_NAME_CHANGED, update);
    };
  }, []);
  (0, import_react15.useEffect)(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);
  (0, import_react15.useEffect)(() => {
    if (displayMode === "hidden")
      return;
    void refresh();
    const timer = setInterval(() => {
      void refresh();
    }, USAGE_POLL_INTERVAL_MS);
    return () => {
      clearInterval(timer);
    };
  }, [refresh, displayMode]);
  (0, import_react15.useEffect)(() => {
    if (currentRef.current === void 0)
      return;
    let cancelled = false;
    let inflight = false;
    const reload2 = () => {
      const read = currentRef.current;
      if (read === void 0 || inflight)
        return;
      inflight = true;
      void read().then((model) => {
        if (cancelled)
          return;
        setLastSubscription((previous) => retainSubscriptionSelection(previous, model));
        setSelection(model);
      }, () => {
      }).finally(() => {
        inflight = false;
      });
    };
    reload2();
    const timer = setInterval(reload2, MODEL_POLL_INTERVAL_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);
  const pos = useBadgePosition(open, rootRef, panelRef, PANEL_GAP, PANEL_MARGIN);
  useDismissOnOutsidePointer(rootRef, open, setOpen, panelRef);
  (0, import_react15.useEffect)(() => {
    if (!open)
      return;
    const onKeyDown = (event) => {
      if (event.key === "Escape")
        setOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);
  const [statsRow, setStatsRow] = (0, import_react15.useState)(null);
  (0, import_react15.useEffect)(() => {
    const seat2 = seatRef.current;
    if (seat2 === null)
      return;
    const scope = statsScopeOf(seat2);
    if (scope === null)
      return;
    const find = () => scope.querySelector("[data-composer-stats]");
    setStatsRow(find());
    const observer = new MutationObserver(() => {
      setStatsRow(find());
    });
    observer.observe(scope, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
    };
  }, []);
  const seat = (0, import_jsx_runtime15.jsx)("span", { ref: seatRef, style: styles8.seat, "aria-hidden": true });
  const collapsed = collapsedDisplays(displays, badgeSelection?.provider);
  const visible = displayMode !== "hidden" && collapsed.length > 0;
  (0, import_react15.useEffect)(() => {
    if (!visible)
      setOpen(false);
  }, [visible]);
  if (!visible)
    return seat;
  const label = compactSegment(collapsed[0], translate, quotaMode);
  const expanded = expandedDisplays(displays, badgeSelection?.provider);
  const title = translate("usageBadgeTitle");
  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (next)
      void refresh();
  };
  const pill = (0, import_jsx_runtime15.jsxs)("span", { ref: rootRef, style: styles8.anchor, children: [(0, import_jsx_runtime15.jsx)("style", { children: subscriptionChromeCss }), (0, import_jsx_runtime15.jsxs)("button", { type: "button", className: "dsh-subscription-usage-pill", style: { ...styles8.pill, ...hover || open ? styles8.pillActive : {} }, "aria-haspopup": "dialog", "aria-expanded": open, "aria-label": `${title} · ${label}`, title, onMouseEnter: () => {
    setHover(true);
  }, onMouseLeave: () => {
    setHover(false);
  }, onClick: toggle, children: [(0, import_jsx_runtime15.jsx)(UsageBadgeIcon, {}), (0, import_jsx_runtime15.jsx)("span", { style: styles8.label, children: label })] }), open && (0, import_react_dom2.createPortal)((0, import_jsx_runtime15.jsxs)("div", { ref: panelRef, role: "dialog", "aria-label": title, className: "dsh-subscription-usage-panel", style: { ...styles8.panel, ...pos ?? MEASURE_STYLE }, children: [(0, import_jsx_runtime15.jsxs)("div", { style: styles8.title, children: [(0, import_jsx_runtime15.jsxs)("span", { style: styles8.titleLabel, children: [(0, import_jsx_runtime15.jsx)(UsageBadgeIcon, {}), title] }), openSubscriptions !== void 0 && (0, import_jsx_runtime15.jsx)("button", { type: "button", className: "dsh-subscription-usage-open-page", style: styles8.openPageButton, onClick: () => {
    setOpen(false);
    openSubscriptions();
  }, children: translate("openSubscriptionsPage") })] }), (0, import_jsx_runtime15.jsx)("div", { style: styles8.titleRule, "aria-hidden": true }), expanded.map((d, index) => (0, import_jsx_runtime15.jsxs)("section", { style: index === 0 ? void 0 : styles8.section, children: [(0, import_jsx_runtime15.jsxs)("div", { style: styles8.providerRow, children: [(0, import_jsx_runtime15.jsxs)("span", { style: styles8.providerName, children: [d.name, d.provider === current && (0, import_jsx_runtime15.jsx)("span", { style: styles8.currentTag, children: translate("usageBadgeCurrent") })] }), d.accounts.length === 1 && (0, import_jsx_runtime15.jsx)(AccountMeta, { account: d.accounts[0], translate })] }), (0, import_jsx_runtime15.jsx)("p", { style: { ...styles8.providerMeta, whiteSpace: "normal", overflow: "visible" }, children: translate("quotaAccountsHint") }), (0, import_jsx_runtime15.jsx)(CodexExhaustionNotice, { display: d, translate }), d.accounts.map((account, accountIndex) => (0, import_jsx_runtime15.jsxs)("div", { style: accountIndex === 0 ? void 0 : styles8.accountBlock, children: [d.accounts.length > 1 && (0, import_jsx_runtime15.jsx)("div", { style: styles8.accountRow, children: (0, import_jsx_runtime15.jsx)(AccountMeta, { account, translate }) }), (0, import_jsx_runtime15.jsx)(UsageFreshness, { usage: account.usage, failed: account.loadFailed === true, t: translate }), d.provider === "codex" && creditBalanceText(account.usage?.credits, translate) !== void 0 && (0, import_jsx_runtime15.jsx)("p", { style: styles8.providerMeta, children: creditBalanceText(account.usage?.credits, translate) }), !!account.usage?.windows?.length && (0, import_jsx_runtime15.jsx)(AccountWindows, { windows: account.windows, model: d.provider === badgeSelection?.provider ? badgeSelection.model : void 0, translate, mode: quotaMode }, `${d.provider}:${badgeSelection?.model ?? ""}`)] }, account.key))] }, d.provider))] }), document.body)] });
  return (0, import_jsx_runtime15.jsxs)(import_jsx_runtime15.Fragment, { children: [seat, statsRow !== null && statsRow.isConnected ? (0, import_react_dom2.createPortal)(pill, statsRow) : pill] });
}
function statsScopeOf(seat) {
  let node = seat.parentElement;
  for (let depth = 0; node !== null && depth < 4; depth++) {
    if (node.querySelector("[data-composer-stats]") !== null)
      return node;
    node = node.parentElement;
  }
  return seat.parentElement;
}
function AccountMeta({ account, translate }) {
  const hint = sanitizeWorkspaceHint(account.workspaceHint);
  const parts = [
    account.account ?? account.key,
    account.plan === void 0 ? void 0 : translate("usagePlan", { plan: account.plan }),
    hint === void 0 ? void 0 : translate("codexWorkspaceTag", { hint })
  ].filter((part) => part !== void 0 && part !== "");
  return (0, import_jsx_runtime15.jsxs)("span", { style: styles8.providerMeta, title: parts.join(" · "), children: [account.isDefault && (0, import_jsx_runtime15.jsx)("span", { style: styles8.defaultStar, "aria-label": translate("quotaDefaultAccount"), title: translate("quotaDefaultAccount"), children: "★ " }), parts.join(" · ")] });
}
function AccountWindows({ windows, model, translate, mode }) {
  if (windows.length === 0)
    return (0, import_jsx_runtime15.jsx)("p", { style: styles8.providerMeta, children: translate("usageNoWindows") });
  const { shown, hidden } = previewWindows(windows, model);
  const rows = (items) => (0, import_jsx_runtime15.jsx)("dl", { style: styles8.details, children: items.map((w, i) => (0, import_jsx_runtime15.jsx)(WindowRow, { label: `${usageWindowLabel2(translate, w)}${model !== void 0 && w.scope === model ? ` · ${translate("usageBadgeCurrent")}` : ""}`, window: w, translate, mode }, i)) });
  return (0, import_jsx_runtime15.jsxs)(import_jsx_runtime15.Fragment, { children: [rows(shown), hidden.length > 0 && (0, import_jsx_runtime15.jsxs)("details", { style: styles8.moreWindows, children: [(0, import_jsx_runtime15.jsx)("summary", { style: styles8.moreSummary, children: translate("usageBadgeMoreWindows", { count: hidden.length }) }), rows(hidden)] })] });
}
function WindowRow({ label, window: w, translate, mode }) {
  const selectedMode = useQuotaDisplayMode();
  const quotaMode = mode ?? selectedMode;
  const percent = quotaPercent(w.usedPercent, quotaMode);
  return (0, import_jsx_runtime15.jsxs)(import_jsx_runtime15.Fragment, { children: [(0, import_jsx_runtime15.jsx)("dt", { style: styles8.dt, children: label }), (0, import_jsx_runtime15.jsxs)("dd", { style: { ...styles8.dd, color: usageBarColor(w.usedPercent) }, children: [quotaText(w.usedPercent, quotaMode, translate), w.resetsAt !== void 0 && (0, import_jsx_runtime15.jsxs)("span", { style: styles8.reset, children: [" · ", w.resetsAt <= Date.now() ? translate("quotaExpiredWindow") : windowLabel(w)] })] }), (0, import_jsx_runtime15.jsx)("div", { style: styles8.bar, "aria-hidden": true, children: (0, import_jsx_runtime15.jsx)("div", { style: { ...styles8.barFill, width: `${percent ?? 0}%`, background: usageBarColor(w.usedPercent) } }) })] });
}
var MEASURE_STYLE = { visibility: "hidden", left: 0, top: 0 };
var styles8 = {
  seat: { display: "none" },
  anchor: { minWidth: 0, maxWidth: "100%", display: "inline-flex" },
  // Mirrors the host StatsPills pill so the badge reads as a sibling of the
  // shipped time/token pills.
  pill: {
    boxSizing: "border-box",
    maxWidth: "100%",
    color: "var(--dsw-alias-label-tertiary)",
    font: "inherit",
    fontSize: "calc(var(--dsh-content-font-size-secondary, 13px) - 1px)",
    fontVariantNumeric: "tabular-nums",
    lineHeight: "calc(20px + var(--dsh-content-font-delta-secondary, 0px))",
    whiteSpace: "nowrap",
    background: "transparent",
    border: "none",
    borderRadius: 999,
    alignItems: "center",
    gap: 6,
    padding: "1px 8px",
    display: "inline-flex",
    cursor: "pointer"
  },
  pillActive: {
    background: "var(--dsw-alias-interactive-bg-hover)",
    color: "var(--dsw-alias-label-secondary)"
  },
  label: { textOverflow: "ellipsis", minWidth: 0, overflow: "hidden" },
  // Mirrors the host stat-dialog panel.
  panel: {
    position: "fixed",
    zIndex: 1100,
    boxSizing: "border-box",
    background: "var(--dsw-specific-menu)",
    width: "max-content",
    minWidth: "min(300px, 100vw - 24px)",
    maxWidth: "min(440px, 100vw - 24px)",
    maxHeight: "min(560px, 100dvh - 24px)",
    overflowY: "auto",
    overscrollBehavior: "contain",
    boxShadow: "var(--dsw-elevation-prominent)",
    color: "var(--dsw-alias-label-secondary)",
    cursor: "default",
    border: 0,
    borderRadius: "var(--dsw-radius-lg, 16px)",
    padding: 16,
    fontSize: 12,
    lineHeight: "18px"
  },
  title: {
    color: "var(--dsw-alias-label-primary)",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 16,
    marginBottom: 8,
    fontWeight: 500
  },
  titleLabel: { alignItems: "center", gap: 6, minWidth: 0, display: "inline-flex" },
  openPageButton: {
    font: "inherit",
    fontSize: 11,
    lineHeight: "18px",
    padding: "1px 8px",
    borderRadius: 6,
    border: "0.5px solid var(--dsw-alias-border-l2)",
    background: "transparent",
    color: "var(--dsw-alias-label-secondary)",
    cursor: "pointer",
    flexShrink: 0
  },
  titleRule: { borderTop: "0.5px solid var(--dsw-alias-border-l2)", marginBottom: 10 },
  section: { marginTop: 12, paddingTop: 10, borderTop: "0.5px solid var(--dsw-alias-border-l2)" },
  providerRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "baseline",
    gap: 16,
    marginBottom: 6
  },
  providerName: { color: "var(--dsw-alias-label-primary)", fontWeight: 500, display: "inline-flex", alignItems: "center", gap: 6 },
  currentTag: {
    fontSize: 10,
    lineHeight: "14px",
    fontWeight: 400,
    padding: "0 5px",
    borderRadius: 7,
    color: "var(--dsw-alias-label-secondary)",
    background: "var(--dsw-alias-interactive-bg-hover)"
  },
  providerMeta: {
    color: "var(--dsw-alias-label-tertiary)",
    minWidth: 0,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap"
  },
  // Same star and color as the default-account marker in Settings → 订阅.
  defaultStar: { color: "var(--dsw-alias-state-warn-label)" },
  accountBlock: { marginTop: 8 },
  accountRow: { display: "flex", marginBottom: 4 },
  details: {
    color: "var(--dsw-alias-label-tertiary)",
    display: "grid",
    gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)",
    gap: "4px 16px",
    margin: 0
  },
  moreWindows: { marginTop: 8 },
  moreSummary: { cursor: "pointer", color: "var(--dsw-alias-label-secondary)", marginBottom: 8 },
  dt: { minWidth: 0, margin: 0, overflowWrap: "anywhere" },
  dd: {
    minWidth: 0,
    margin: 0,
    color: "var(--dsw-alias-label-secondary)",
    fontVariantNumeric: "tabular-nums",
    textAlign: "right",
    overflowWrap: "anywhere"
  },
  reset: { color: "var(--dsw-alias-label-tertiary)" },
  bar: {
    gridColumn: "1 / -1",
    height: 4,
    borderRadius: 2,
    overflow: "hidden",
    background: "var(--dsw-alias-border-l2)",
    marginBottom: 2
  },
  barFill: { height: "100%", borderRadius: 2 }
};

// vendor/subscriptions/lib/client/fast-command.js
function fastCommandDescription(t) {
  return () => t();
}

// vendor/subscriptions/lib/client/SubscriptionNavIcon.js
var import_jsx_runtime16 = require("react/jsx-runtime");
function SubscriptionNavIcon({ size }) {
  return (0, import_jsx_runtime16.jsxs)("svg", { "aria-hidden": "true", width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.7", strokeLinecap: "round", strokeLinejoin: "round", children: [(0, import_jsx_runtime16.jsx)("rect", { x: "3", y: "5", width: "18", height: "14", rx: "2.5" }), (0, import_jsx_runtime16.jsx)("path", { d: "M3 9h18M7 15h4" })] });
}

// vendor/subscriptions/lib/client/SubscriptionsPage.js
var import_jsx_runtime22 = require("react/jsx-runtime");
var import_react21 = require("react");

// vendor/subscriptions/lib/client/UsageDashboard.js
var import_jsx_runtime21 = require("react/jsx-runtime");
var import_react20 = require("react");

// vendor/subscriptions/lib/client/usage-dashboard-styles.js
var usageDashboardCss = `
.dsh-usage-dashboard {
  --dsh-heat-0: var(--dsw-alias-bg-layer-2, #eef1f5);
  --dsh-heat-1: #cde3ff;
  --dsh-heat-2: #8bc0ff;
  --dsh-heat-3: #4c8dff;
  --dsh-heat-4: #1f5eff;
  --dsh-tok-input: #3b82f6;
  --dsh-tok-output: #10b981;
  --dsh-tok-cache-read: #8b5cf6;
  --dsh-tok-cache-write: #f59e0b;
  --dsh-provider-codex: #10a37f;
  --dsh-provider-claude: #d97757;
  --dsh-provider-grok: #7c6cff;

  box-sizing: border-box;
  width: 100%;
  height: 100%;
  overflow-x: hidden;
  overflow-y: auto;
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
  font-family: inherit;
  font-size: 13px;
  line-height: 1.5;
  color-scheme: light;
  padding: calc(28px + var(--dsh-frame-top-clearance, 0px)) 28px 44px calc(28px + var(--dsh-frame-leading-clearance, 0px));
}
.dsh-usage-dashboard.dsh-usage-dashboard-embedded {
  height: auto;
  overflow: visible;
  background: transparent;
  padding: 0;
}
.dsh-subscriptions-page {
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  overflow-x: hidden;
  overflow-y: auto;
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
  font-family: inherit;
  font-size: 13px;
  line-height: 1.5;
  color-scheme: light;
  padding: calc(28px + var(--dsh-frame-top-clearance, 0px)) 28px 44px calc(28px + var(--dsh-frame-leading-clearance, 0px));
}
body[data-ds-dark-theme] .dsh-subscriptions-page {
  color-scheme: dark;
}
.dsh-subscriptions-page *,
.dsh-subscriptions-page *::before,
.dsh-subscriptions-page *::after {
  box-sizing: border-box;
}
.dsh-subscriptions-page [hidden] {
  display: none !important;
}
.dsh-subscriptions-page-inner {
  max-width: 1120px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 18px;
  min-width: 0;
}
.dsh-subscriptions-page-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px 16px;
  border-bottom: 0.5px solid var(--dsw-alias-border-l2);
  padding-bottom: 10px;
}
.dsh-subscriptions-page-brand {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 15px;
  font-weight: 600;
  line-height: 22px;
  color: var(--dsw-alias-label-primary);
}
.dsh-subscriptions-page-tabs {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px;
  padding: 3px;
  border-radius: var(--dsw-radius-lg, 10px);
  border: 0.5px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-layer-1));
  max-width: 100%;
  min-width: 0;
}
.dsh-subscriptions-page-tab {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 28px;
  padding: 0 12px;
  border: 0.5px solid transparent;
  border-radius: var(--dsw-radius-md, 7px);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 13px;
  font-weight: 500;
  line-height: 20px;
  cursor: pointer;
  white-space: nowrap;
  transition: color 120ms ease, background-color 120ms ease, border-color 120ms ease;
}
.dsh-subscriptions-page-tab:hover:not([aria-selected="true"]) {
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-interactive-bg-hover, rgba(128, 128, 128, 0.08));
}
.dsh-subscriptions-page-tab[aria-selected="true"] {
  background: var(--dsw-alias-card-fill, var(--dsw-alias-bg-base));
  border-color: var(--dsw-alias-border-l2);
  color: var(--dsw-alias-label-primary);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.06);
}
.dsh-subscriptions-page-tab:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary, #3b82f6));
  outline-offset: 2px;
}
.dsh-subscriptions-page-actions {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-left: auto;
}
.dsh-subscriptions-accounts-panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 100%;
  min-width: 0;
}
.dsh-subscriptions-usage-panel {
  width: 100%;
  min-width: 0;
}
.dsh-subscriptions-prefs-toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  padding: 0;
  border: 0.5px solid var(--dsw-alias-border-l3, var(--dsw-alias-border-l2));
  border-radius: var(--dsw-radius-md, 8px);
  background: var(--dsw-alias-card-fill, var(--dsw-alias-bg-layer-1));
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  cursor: pointer;
  transition: color 120ms ease, background-color 120ms ease, border-color 120ms ease;
}
.dsh-subscriptions-prefs-toggle:hover {
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-interactive-bg-hover, rgba(128, 128, 128, 0.08));
}
.dsh-subscriptions-prefs-toggle[aria-expanded="true"] {
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-interactive-bg-active, var(--dsw-alias-bg-layer-2));
  border-color: var(--dsw-alias-state-business-primary, var(--dsw-alias-label-primary));
}
.dsh-subscriptions-prefs-toggle:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary, #3b82f6));
  outline-offset: 2px;
}
.dsh-subscriptions-preferences-panel {
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-xl, 16px);
  background: var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-layer-1));
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}
.dsh-subscriptions-preferences-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.dsh-subscriptions-preferences-title {
  margin: 0;
  font-size: 14px;
  line-height: 20px;
  font-weight: 600;
  color: var(--dsw-alias-label-primary);
}
.dsh-subscriptions-preferences-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr));
  gap: 14px;
  align-items: start;
  min-width: 0;
}
.dsh-subscriptions-providers-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr));
  gap: 14px;
  align-items: start;
  min-width: 0;
}
.dsh-subscription-provider-card {
  min-width: 0;
}
.dsh-subscriptions-page .dsh-subscription-tabs-shell {
  --tabs-surface: var(--dsw-alias-bg-base);
}
.dsh-subscriptions-settings-embedded {
  display: contents;
}
.dsh-subscriptions-page .dsh-subscription-settings-card {
  border: 0.5px solid var(--dsw-alias-border-l2) !important;
  border-radius: var(--dsw-radius-xl, 16px) !important;
  background: var(--dsw-alias-card-fill, var(--dsw-alias-bg-layer-1)) !important;
  padding: 14px 16px !important;
}
body[data-ds-dark-theme] .dsh-usage-dashboard {
  --dsh-heat-0: rgba(255, 255, 255, 0.055);
  --dsh-heat-1: #16335b;
  --dsh-heat-2: #1f4f94;
  --dsh-heat-3: #3374d6;
  --dsh-heat-4: #60a5fa;
  --dsh-tok-input: #60a5fa;
  --dsh-tok-output: #34d399;
  --dsh-tok-cache-read: #a78bfa;
  --dsh-tok-cache-write: #fbbf24;
  color-scheme: dark;
}
.dsh-usage-dashboard *,
.dsh-usage-dashboard *::before,
.dsh-usage-dashboard *::after {
  box-sizing: border-box;
}
.dsh-usage-container {
  max-width: 1120px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 18px;
  min-width: 0;
}
.dsh-usage-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px 16px;
}
.dsh-usage-title-group {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}
.dsh-usage-title {
  margin: 0;
  font-size: 22px;
  line-height: 30px;
  font-weight: 600;
  letter-spacing: -0.015em;
  color: var(--dsw-alias-label-primary);
}
.dsh-usage-subtitle {
  margin: 0;
  font-size: 13px;
  line-height: 20px;
  color: var(--dsw-alias-label-tertiary);
}
.dsh-usage-header-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.dsh-usage-updated {
  font-size: 12px;
  color: var(--dsw-alias-label-caption, var(--dsw-alias-label-tertiary));
  font-variant-numeric: tabular-nums;
  margin-right: 4px;
}
.dsh-usage-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 32px;
  padding: 0 12px;
  border: 0.5px solid var(--dsw-alias-border-l3, var(--dsw-alias-border-l2));
  border-radius: var(--dsw-radius-md, 8px);
  background: var(--dsw-alias-card-fill, var(--dsw-alias-bg-layer-1));
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 12px;
  font-weight: 500;
  line-height: 18px;
  cursor: pointer;
  transition: background-color 120ms ease, border-color 120ms ease, opacity 120ms ease;
}
.dsh-usage-btn:hover:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-2));
}
.dsh-usage-btn:active:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-active, var(--dsw-alias-bg-layer-2));
}
.dsh-usage-btn:disabled {
  opacity: 0.45;
  cursor: default;
}
.dsh-usage-btn:focus-visible,
.dsh-usage-select:focus-visible,
.dsh-usage-pill:focus-visible,
.dsh-usage-heat-cell:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary, #3b82f6));
  outline-offset: 2px;
}
.dsh-usage-btn-danger {
  color: var(--dsw-alias-state-error-primary, #d92d20);
}
.dsh-usage-btn-quiet {
  border-color: transparent;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
}

/* Filter Bar */
.dsh-usage-filters {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px 12px;
  padding: 10px 12px;
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-xl, 16px);
  background: var(--dsw-alias-card-fill, var(--dsw-alias-bg-layer-1));
}
.dsh-usage-filter-right {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  min-width: 0;
}
.dsh-usage-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 28px;
  padding: 0 11px;
  border: 0.5px solid transparent;
  border-radius: 7px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 12px;
  font-weight: 500;
  line-height: 1;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 120ms ease, color 120ms ease, border-color 120ms ease, box-shadow 120ms ease;
}
.dsh-usage-pill:hover:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-2));
  color: var(--dsw-alias-label-primary);
}
.dsh-usage-pill[aria-pressed="true"] {
  background: var(--dsw-alias-card-fill, var(--dsw-alias-bg-layer-1));
  border-color: var(--dsw-alias-border-l3, var(--dsw-alias-border-l2));
  color: var(--dsw-alias-label-primary);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
}
.dsh-usage-pill-badge {
  display: inline-flex;
  align-items: center;
  font-size: 11px;
  font-weight: 400;
  line-height: 1;
  font-variant-numeric: tabular-nums;
  color: var(--dsw-alias-label-tertiary);
}
.dsh-usage-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  flex-shrink: 0;
  align-self: center;
}
.dsh-usage-segmented {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  min-height: 36px;
  padding: 3px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 10px;
  background: var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-base));
  gap: 2px;
}
.dsh-usage-segmented-compact {
  min-height: 30px;
  padding: 2px;
  border-radius: 8px;
}
.dsh-usage-segmented-compact .dsh-usage-pill {
  height: 24px;
  padding: 0 9px;
  border-radius: 6px;
}
.dsh-usage-select {
  min-width: 150px;
  max-width: 260px;
  height: 36px;
  padding: 0 28px 0 11px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 10px;
  background: var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-base));
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 12px;
  font-weight: 500;
  line-height: 1;
  cursor: pointer;
}
.dsh-usage-select option,
.dsh-usage-select optgroup {
  background: var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-layer-1));
  color: var(--dsw-alias-label-primary);
}

/* Banners */
.dsh-usage-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px 12px;
  padding: 10px 14px;
  border-radius: var(--dsw-radius-lg, 12px);
  border: 0.5px solid var(--dsw-alias-border-l2);
  font-size: 12px;
  line-height: 18px;
}
.dsh-usage-banner-error {
  background: rgba(217, 45, 32, 0.08);
  border-color: rgba(217, 45, 32, 0.3);
  color: var(--dsw-alias-state-error-primary, #d92d20);
}
.dsh-usage-banner-warn {
  background: var(--dsw-alias-state-warn-tertiary, rgba(245, 158, 11, 0.1));
  border-color: rgba(245, 158, 11, 0.3);
  color: var(--dsw-alias-label-primary);
}

/* Cards */
.dsh-usage-card {
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-xl, 16px);
  background: var(--dsw-alias-card-fill, var(--dsw-alias-bg-layer-1));
  padding: 16px 18px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
}
.dsh-usage-card-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px 12px;
  min-width: 0;
}
.dsh-usage-card-title {
  margin: 0;
  font-size: 14px;
  line-height: 20px;
  font-weight: 600;
  color: var(--dsw-alias-label-primary);
}
.dsh-usage-card-subtitle {
  margin: 2px 0 0;
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-label-tertiary);
}

/* KPI Grid */
.dsh-usage-kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}
.dsh-usage-kpi-card {
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-xl, 16px);
  background: var(--dsw-alias-card-fill, var(--dsw-alias-bg-layer-1));
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}
.dsh-usage-kpi-label {
  font-size: 12px;
  line-height: 16px;
  color: var(--dsw-alias-label-tertiary);
  font-weight: 500;
}
.dsh-usage-kpi-value {
  font-size: 24px;
  line-height: 30px;
  font-weight: 600;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
  color: var(--dsw-alias-label-primary);
  overflow-wrap: anywhere;
}
.dsh-usage-kpi-sub {
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-label-tertiary);
  font-variant-numeric: tabular-nums;
  display: flex;
  flex-wrap: wrap;
  gap: 2px 8px;
}
.dsh-usage-split-bar {
  display: flex;
  height: 5px;
  border-radius: 999px;
  overflow: hidden;
  background: var(--dsw-alias-bg-layer-2);
  gap: 1px;
  margin-top: 2px;
}

/* Heatmap */
.dsh-usage-heatmap-body {
  display: grid;
  grid-template-columns: minmax(0, auto) minmax(260px, 1fr);
  gap: 18px 24px;
  align-items: start;
}
.dsh-usage-heatmap-scroll {
  overflow-x: auto;
  padding-bottom: 4px;
  max-width: 100%;
}
.dsh-usage-heatmap-inner {
  display: inline-flex;
  flex-direction: column;
  gap: 4px;
}
.dsh-usage-heatmap-months {
  display: grid;
  grid-auto-flow: column;
  gap: 3px;
  padding-left: 30px;
  height: 16px;
  font-size: 11px;
  line-height: 16px;
  color: var(--dsw-alias-label-tertiary);
}
.dsh-usage-heatmap-month-label {
  white-space: nowrap;
  overflow: visible;
}
.dsh-usage-heatmap-matrix {
  display: flex;
  gap: 6px;
  align-items: flex-start;
}
.dsh-usage-heatmap-weekdays {
  display: grid;
  grid-template-rows: repeat(7, 14px);
  gap: 3px;
  width: 24px;
  font-size: 10px;
  line-height: 14px;
  color: var(--dsw-alias-label-tertiary);
  text-align: right;
  user-select: none;
}
.dsh-usage-heatmap-weeks {
  display: flex;
  gap: 3px;
}
.dsh-usage-heatmap-col {
  display: grid;
  grid-template-rows: repeat(7, 14px);
  gap: 3px;
}
.dsh-usage-heat-cell {
  width: 14px;
  height: 14px;
  padding: 0;
  border: 0.5px solid rgba(128, 128, 128, 0.14);
  border-radius: 3px;
  cursor: pointer;
  transition: transform 90ms ease, outline-color 90ms ease;
}
.dsh-usage-heat-cell:hover {
  transform: scale(1.16);
}
.dsh-usage-heat-cell[data-empty="true"] {
  visibility: hidden;
  pointer-events: none;
}
.dsh-usage-heat-cell[data-level="0"] { background: var(--dsh-heat-0); }
.dsh-usage-heat-cell[data-level="1"] { background: var(--dsh-heat-1); }
.dsh-usage-heat-cell[data-level="2"] { background: var(--dsh-heat-2); }
.dsh-usage-heat-cell[data-level="3"] { background: var(--dsh-heat-3); }
.dsh-usage-heat-cell[data-level="4"] { background: var(--dsh-heat-4); }
.dsh-usage-heat-cell[aria-pressed="true"] {
  outline: 2px solid var(--dsw-alias-label-primary);
  outline-offset: 1px;
}
.dsh-usage-heat-legend {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  color: var(--dsw-alias-label-tertiary);
}
.dsh-usage-heat-swatch {
  width: 11px;
  height: 11px;
  border-radius: 2.5px;
  border: 0.5px solid rgba(128, 128, 128, 0.14);
}
.dsh-usage-day-inspector {
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-lg, 12px);
  background: var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-base));
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
}
.dsh-usage-day-inspector-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.dsh-usage-day-models {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.dsh-usage-day-model-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  font-size: 12px;
  min-width: 0;
}
.dsh-usage-day-model-name {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  overflow-wrap: anywhere;
  color: var(--dsw-alias-label-primary);
}
.dsh-usage-day-model-val {
  flex-shrink: 0;
  font-variant-numeric: tabular-nums;
  font-weight: 500;
  color: var(--dsw-alias-label-secondary);
}

/* Charts Row */
.dsh-usage-charts-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.45fr) minmax(0, 1fr);
  gap: 16px;
}
.dsh-usage-legend {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  font-size: 11px;
  color: var(--dsw-alias-label-tertiary);
}
.dsh-usage-legend-item {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}
.dsh-usage-legend-swatch {
  width: 8px;
  height: 8px;
  border-radius: 2px;
  flex-shrink: 0;
}
.dsh-usage-chart-wrap {
  position: relative;
  width: 100%;
  min-width: 0;
}
.dsh-usage-chart-svg {
  display: block;
  width: 100%;
  height: auto;
  overflow: visible;
}
.dsh-usage-tooltip {
  position: absolute;
  top: 6px;
  z-index: 10;
  pointer-events: none;
  min-width: 175px;
  max-width: 240px;
  padding: 9px 11px;
  border-radius: var(--dsw-radius-md, 10px);
  background: var(--dsw-alias-tooltip-bg, var(--dsw-alias-bg-layer-2));
  color: var(--dsw-alias-tooltip-label, var(--dsw-alias-label-primary));
  border: 0.5px solid var(--dsw-alias-border-l2);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.18);
  font-size: 11px;
  line-height: 16px;
  font-variant-numeric: tabular-nums;
}
.dsh-usage-tooltip-row {
  display: flex;
  justify-content: space-between;
  gap: 10px;
}

/* Distribution Bars */
.dsh-usage-dist-list {
  display: flex;
  flex-direction: column;
  gap: 11px;
  min-width: 0;
}
.dsh-usage-dist-row {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}
.dsh-usage-dist-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  min-width: 0;
}
.dsh-usage-dist-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  overflow-wrap: anywhere;
  font-size: 12px;
  font-weight: 500;
  color: var(--dsw-alias-label-primary);
}
.dsh-usage-dist-val {
  flex-shrink: 0;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  color: var(--dsw-alias-label-secondary);
}
.dsh-usage-dist-track {
  height: 7px;
  border-radius: 999px;
  background: var(--dsw-alias-bg-layer-2);
  overflow: hidden;
  display: flex;
}
.dsh-usage-dist-sub {
  font-size: 11px;
  line-height: 16px;
  color: var(--dsw-alias-label-tertiary);
  font-variant-numeric: tabular-nums;
}

/* Quota Cycles Dual-Axis Combo Chart */
.dsh-usage-cycle-controls {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.dsh-usage-cycles-legend-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px 16px;
}
.dsh-usage-legend-line {
  display: inline-block;
  width: 14px;
  height: 2px;
  border-radius: 2px;
  background: var(--dsw-alias-label-primary);
  opacity: 0.85;
  flex-shrink: 0;
}
.dsh-usage-legend-hollow {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  border: 1.5px solid var(--dsw-alias-label-tertiary);
  background: transparent;
  flex-shrink: 0;
}
.dsh-usage-legend-active-bar {
  display: inline-block;
  width: 9px;
  height: 9px;
  border-radius: 2px;
  border: 1.5px solid var(--dsw-alias-state-success-primary, #10b981);
  background: rgba(16, 185, 129, 0.25);
  flex-shrink: 0;
}
.dsh-usage-active-strip {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}
.dsh-usage-active-strip-label {
  font-size: 11px;
  font-weight: 500;
  color: var(--dsw-alias-label-tertiary);
  margin-right: 2px;
  white-space: nowrap;
}
.dsh-usage-active-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 28px;
  max-width: 100%;
  padding: 0 10px;
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: 999px;
  background: var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-base));
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 11.5px;
  line-height: 1;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 120ms ease, border-color 120ms ease, box-shadow 120ms ease;
}
.dsh-usage-active-pill:hover {
  background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-2));
  border-color: var(--dsw-alias-border-l3, var(--dsw-alias-border-l2));
}
.dsh-usage-active-pill[aria-pressed="true"] {
  border-color: var(--dsw-alias-state-business-primary, var(--dsw-alias-label-primary));
  background: var(--dsw-alias-interactive-bg-active, var(--dsw-alias-bg-layer-2));
  box-shadow: 0 0 0 1px var(--dsw-alias-state-business-primary, transparent);
}
.dsh-usage-active-pill:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary, #3b82f6));
  outline-offset: 2px;
}
.dsh-usage-active-pill-kind {
  color: var(--dsw-alias-label-tertiary);
  font-weight: 400;
}
.dsh-usage-active-pill-tok {
  font-variant-numeric: tabular-nums;
  font-weight: 600;
}
.dsh-usage-active-pill-pct {
  font-variant-numeric: tabular-nums;
  font-weight: 600;
}
.dsh-usage-active-pill-pct[data-tone="ok"] { color: var(--dsw-alias-state-success-primary, #10b981); }
.dsh-usage-active-pill-pct[data-tone="warn"] { color: var(--dsw-alias-state-warn-primary, #d97706); }
.dsh-usage-active-pill-pct[data-tone="danger"] { color: var(--dsw-alias-state-error-primary, #ef4444); }
.dsh-usage-active-pill-pct[data-tone="na"] { color: var(--dsw-alias-label-tertiary); font-weight: 400; }

.dsh-usage-combo-wrap {
  position: relative;
  width: 100%;
  min-width: 0;
}
.dsh-usage-combo-svg {
  display: block;
  width: 100%;
  height: auto;
  overflow: visible;
}

/* Inline Pinned Cycle Inspector */
.dsh-usage-cycle-inspector {
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-lg, 12px);
  background: var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-base));
  padding: 13px 15px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
}
.dsh-usage-cycle-inspector-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
  gap: 12px 20px;
  align-items: start;
}
.dsh-usage-cycle-inspector-col {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}
.dsh-usage-window-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 6px 8px;
  min-width: 0;
}
.dsh-usage-window-id {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex: 1 1 160px;
  min-width: 0;
  font-size: 12px;
  font-weight: 600;
}
.dsh-usage-window-provider {
  white-space: nowrap;
  flex-shrink: 0;
}
.dsh-usage-window-sep {
  color: var(--dsw-alias-label-tertiary);
  font-weight: 400;
  flex-shrink: 0;
}
.dsh-usage-window-account {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 500;
  color: var(--dsw-alias-label-secondary);
}
.dsh-usage-window-meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px 8px;
}
.dsh-usage-cycle-metrics {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px 16px;
}
.dsh-usage-cycle-metric-label {
  font-size: 11px;
  line-height: 15px;
  color: var(--dsw-alias-label-tertiary);
}
.dsh-usage-cycle-quota-col {
  text-align: right;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 1px;
}
.dsh-usage-cycle-quota-val {
  font-size: 16px;
  line-height: 22px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.dsh-usage-cycle-quota-val[data-tone="ok"] {
  color: var(--dsw-alias-state-success-primary, #10b981);
}
.dsh-usage-cycle-quota-val[data-tone="warn"] {
  color: var(--dsw-alias-state-warn-primary, #d97706);
}
.dsh-usage-cycle-quota-val[data-tone="danger"] {
  color: var(--dsw-alias-state-error-primary, #ef4444);
}
.dsh-usage-cycle-quota-val[data-tone="na"] {
  font-size: 12px;
  font-weight: 500;
  color: var(--dsw-alias-label-tertiary);
}
.dsh-usage-quota-track {
  position: relative;
  height: 7px;
  border-radius: 999px;
  background: var(--dsw-alias-card-fill, var(--dsw-alias-bg-layer-1));
  border: 0.5px solid var(--dsw-alias-border-l2);
  overflow: hidden;
}
.dsh-usage-quota-track[data-na="true"] {
  background: repeating-linear-gradient(
    -45deg,
    transparent,
    transparent 5px,
    rgba(128, 128, 128, 0.1) 5px,
    rgba(128, 128, 128, 0.1) 10px
  );
}
.dsh-usage-quota-fill {
  height: 100%;
  border-radius: 999px;
  transition: width 180ms ease;
}
.dsh-usage-quota-fill[data-tone="ok"] {
  background: var(--dsw-alias-state-success-primary, #10b981);
}
.dsh-usage-quota-fill[data-tone="warn"] {
  background: var(--dsw-alias-state-warn-primary, #f59e0b);
}
.dsh-usage-quota-fill[data-tone="danger"] {
  background: var(--dsw-alias-state-error-primary, #ef4444);
}
.dsh-usage-quota-peak-mark {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 2px;
  background: var(--dsw-alias-label-primary);
  opacity: 0.55;
}
.dsh-usage-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 1px 7px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 500;
  line-height: 18px;
  white-space: nowrap;
  background: var(--dsw-alias-card-fill, var(--dsw-alias-bg-layer-1));
  border: 0.5px solid var(--dsw-alias-border-l2);
  color: var(--dsw-alias-label-secondary);
}
.dsh-usage-badge-open {
  color: var(--dsw-alias-state-success-primary, #10b981);
  border-color: rgba(16, 185, 129, 0.35);
}
.dsh-usage-badge-warn {
  color: var(--dsw-alias-state-warn-primary, #d97706);
  border-color: rgba(245, 158, 11, 0.35);
}
.dsh-usage-window-total {
  font-size: 18px;
  line-height: 24px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--dsw-alias-label-primary);
}
.dsh-usage-window-models {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}
.dsh-usage-model-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  max-width: 100%;
  padding: 2px 7px;
  border-radius: 6px;
  font-size: 11px;
  background: var(--dsw-alias-card-fill, var(--dsw-alias-bg-layer-1));
  border: 0.5px solid var(--dsw-alias-border-l2);
  color: var(--dsw-alias-label-secondary);
  overflow-wrap: anywhere;
}
.dsh-usage-markers {
  margin: 0;
  padding-left: 16px;
  font-size: 11px;
  line-height: 16px;
  color: var(--dsw-alias-label-tertiary);
}

/* Empty State */
.dsh-usage-empty {
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-xl, 16px);
  background: var(--dsw-alias-card-fill, var(--dsw-alias-bg-layer-1));
  padding: 36px 24px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}
.dsh-usage-empty-title {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  color: var(--dsw-alias-label-primary);
}
.dsh-usage-empty-desc {
  margin: 0;
  max-width: 460px;
  font-size: 13px;
  line-height: 20px;
  color: var(--dsw-alias-label-tertiary);
}

@media (max-width: 959px) {
  .dsh-usage-heatmap-body {
    grid-template-columns: minmax(0, 1fr);
  }
  .dsh-usage-charts-grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .dsh-usage-cycle-inspector-grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .dsh-subscriptions-preferences-grid,
  .dsh-subscriptions-providers-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
@media (max-width: 820px) {
  .dsh-usage-dashboard,
  .dsh-subscriptions-page {
    padding: calc(20px + var(--dsh-frame-top-clearance, 0px)) 16px 32px calc(16px + var(--dsh-frame-leading-clearance, 0px));
  }
  .dsh-usage-dashboard.dsh-usage-dashboard-embedded {
    padding: 0;
  }
  .dsh-usage-kpi-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 500px) {
  .dsh-subscriptions-page {
    padding: calc(16px + var(--dsh-frame-top-clearance, 0px)) 12px 28px calc(12px + var(--dsh-frame-leading-clearance, 0px));
  }
  .dsh-subscriptions-page-tabs {
    order: 3;
    width: 100%;
  }
  .dsh-subscriptions-page-tab {
    flex: 1 1 0;
    min-width: 0;
    padding: 0 8px;
  }
  .dsh-subscriptions-page .dsh-subscription-settings-card {
    padding: 12px !important;
  }
  .dsh-usage-kpi-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
`;

// vendor/subscriptions/lib/client/usage-dashboard-state.js
function initialUsageDashboardState() {
  return {
    phase: "loading",
    request: { provider: "all", account: "all", range: "30d" },
    distributionMode: "model",
    load: 0,
    clearErrors: []
  };
}
function reload(state, request) {
  const { error: _error, ...rest } = state;
  return { ...rest, phase: "loading", request, load: state.load + 1 };
}
function usageDashboardReducer(state, action) {
  switch (action.type) {
    case "loaded": {
      const { error: _error, selectedDate, ...rest } = state;
      const keepDate = selectedDate !== void 0 && action.response.heatmap.some((day) => day.date === selectedDate);
      return {
        ...rest,
        ...keepDate ? { selectedDate } : {},
        phase: "shown",
        response: action.response
      };
    }
    case "failed":
      return { ...state, phase: "error", error: action.message };
    case "provider": {
      if (state.request.provider === action.provider && state.request.account === "all")
        return state;
      const next = reload(state, { ...state.request, provider: action.provider, account: "all" });
      return action.provider !== "all" && state.distributionMode === "provider" ? { ...next, distributionMode: "model" } : next;
    }
    case "account": {
      if (state.request.account === action.account)
        return state;
      return reload(state, { ...state.request, account: action.account });
    }
    case "providerAccount": {
      if (state.request.provider === action.provider && state.request.account === action.account)
        return state;
      const next = reload(state, { ...state.request, provider: action.provider, account: action.account });
      return state.distributionMode === "provider" ? { ...next, distributionMode: "model" } : next;
    }
    case "range": {
      if (state.request.range === action.range)
        return state;
      return reload(state, { ...state.request, range: action.range });
    }
    case "resetFilters":
      return reload(state, { provider: "all", account: "all", range: "all" });
    case "distribution":
      return state.distributionMode === action.mode ? state : { ...state, distributionMode: action.mode };
    case "selectDate": {
      const { selectedDate: current, ...rest } = state;
      if (action.date === void 0 || action.date === current)
        return rest;
      return { ...rest, selectedDate: action.date };
    }
    case "refresh":
    case "retry":
      return reload(state, state.request);
    case "cleared": {
      const { selectedDate: _date, ...rest } = reload(state, state.request);
      return { ...rest, clearErrors: action.clearErrors };
    }
  }
}
var CLEAR_CONFIRM_OPEN = { phase: "open" };
function clearConfirmReducer(state, action) {
  switch (action.type) {
    case "confirm":
      return state.phase === "clearing" ? state : { phase: "clearing" };
    case "failed":
      return { phase: "failed", error: action.message };
  }
}

// vendor/subscriptions/lib/client/usage-format.js
var TRACKED_PROVIDERS = [
  { id: "codex", name: "Codex", colorVar: "var(--dsh-provider-codex, #10a37f)" },
  { id: "claude", name: "Claude", colorVar: "var(--dsh-provider-claude, #d97757)" },
  { id: "grok", name: "Grok", colorVar: "var(--dsh-provider-grok, #7c6cff)" }
];
function providerDisplayName(provider) {
  return TRACKED_PROVIDERS.find((entry) => entry.id === provider)?.name ?? provider;
}
function providerAccentColor(provider) {
  return TRACKED_PROVIDERS.find((entry) => entry.id === provider)?.colorVar ?? "var(--dsw-alias-state-business-primary, #3b82f6)";
}
var MARKER_KEYS = {
  "window0-tracking-start": "usageMarkerWindow0TrackingStart",
  "window0-cleared": "usageMarkerWindow0Cleared",
  "window0-pending": "usageMarkerWindow0Pending",
  "since-first-observed": "usageMarkerSinceFirstObserved",
  "since-tracking": "usageMarkerSinceTracking",
  "since-cleared": "usageMarkerSinceCleared",
  "ended-early": "usageMarkerEndedEarly",
  "ended-early-later-usage": "usageMarkerEndedEarlyLaterUsage",
  "reset-not-reported": "usageMarkerResetNotReported",
  "boundaries-unknown": "usageMarkerBoundariesUnknown"
};
var KIND_KEYS = {
  "5h": "usageSession",
  weekly: "usageWeekly",
  monthly: "usageMonthly",
  pending: "usageNotObservedYet"
};
function formatTokens(count) {
  return Math.round(count).toLocaleString();
}
function formatCompactTokens(count) {
  if (!Number.isFinite(count) || count <= 0)
    return "0";
  if (count < 1e3)
    return String(Math.round(count));
  if (count < 1e6) {
    const val2 = count / 1e3;
    return `${val2 >= 100 ? Math.round(val2) : Number(val2.toFixed(1))}K`;
  }
  if (count < 1e9) {
    const val2 = count / 1e6;
    return `${val2 >= 100 ? Math.round(val2) : Number(val2.toFixed(val2 >= 10 ? 1 : 2))}M`;
  }
  const val = count / 1e9;
  return `${val >= 100 ? Math.round(val) : Number(val.toFixed(2))}B`;
}
function formatPercent(share) {
  if (!Number.isFinite(share) || share <= 0)
    return "0%";
  const pct = share * 100;
  if (pct < 0.1)
    return "<0.1%";
  if (pct >= 99.95)
    return "100%";
  return `${pct >= 10 ? pct.toFixed(1) : pct.toFixed(1)}%`;
}
function formatInstant(at) {
  return new Date(at).toLocaleString();
}
var SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function formatShortUtcDate(isoDate) {
  const parts = isoDate.split("-");
  if (parts.length !== 3)
    return isoDate;
  const month = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  if (month < 0 || month > 11 || !Number.isFinite(day))
    return isoDate;
  return `${SHORT_MONTHS[month]} ${day}`;
}
function kindLabel(t, option) {
  const base = t(KIND_KEYS[option.kind]);
  return option.scope === void 0 ? base : `${base} · ${option.scope}`;
}
function pad2(n) {
  return n < 10 ? `0${n}` : String(n);
}
function formatUtcMdHm(ts) {
  const d = new Date(ts);
  return {
    date: `${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`,
    time: `${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}`
  };
}
function formatCycleTimeRange(t, cycle) {
  const startTs = cycle.startsAt ?? cycle.countedFrom;
  const start = formatUtcMdHm(startTs);
  if (cycle.endsAt === void 0) {
    return t("usageRangeOpen", { start: `${start.date} ${start.time} UTC` });
  }
  const end = formatUtcMdHm(cycle.endsAt);
  if (start.date === end.date) {
    return `${start.date} ${start.time} – ${end.time} UTC`;
  }
  return `${start.date} ${start.time} – ${end.date} ${end.time} UTC`;
}
function formatRelativeDuration(ms) {
  if (!Number.isFinite(ms) || ms <= 0)
    return "<1m";
  const totalMinutes = Math.floor(ms / 6e4);
  if (totalMinutes < 1)
    return "<1m";
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor(totalMinutes % (60 * 24) / 60);
  const minutes = totalMinutes % 60;
  if (days > 0)
    return hours > 0 ? `${days}d ${hours}h` : `${days}d`;
  if (hours > 0)
    return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
  return `${minutes}m`;
}
function quotaProgressTone(percent) {
  if (percent >= 90)
    return "danger";
  if (percent >= 70)
    return "warn";
  return "ok";
}
function formatCycleAxisLabel(cycle) {
  const ts = cycle.startsAt ?? cycle.countedFrom;
  const d = new Date(ts);
  const md = `${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
  if (cycle.kind === "5h") {
    return `${md} ${pad2(d.getUTCHours())}h`;
  }
  return md;
}
function computeNiceTicks(maxValue, segments = 4) {
  if (!Number.isFinite(maxValue) || maxValue <= 0)
    return [0, 1];
  const rawStep = maxValue / segments;
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const residual = rawStep / magnitude;
  const niceFactor = residual <= 1 ? 1 : residual <= 2 ? 2 : residual <= 2.5 ? 2.5 : residual <= 5 ? 5 : 10;
  const step = niceFactor * magnitude;
  const top = Math.ceil(maxValue / step) * step;
  const ticks = [];
  for (let v = 0; v <= top + step * 1e-3; v += step) {
    ticks.push(Math.round(v));
  }
  return ticks;
}
function heatmapLevel(tokens, maxTokens) {
  if (!Number.isFinite(tokens) || tokens <= 0 || maxTokens <= 0)
    return 0;
  const ratio = Math.sqrt(tokens / maxTokens);
  if (ratio < 0.28)
    return 1;
  if (ratio < 0.54)
    return 2;
  if (ratio < 0.78)
    return 3;
  return 4;
}
function buildHeatmapWeeks(days) {
  if (days.length === 0)
    return { weeks: [], monthLabels: [], maxTokens: 0 };
  let maxTokens = 0;
  for (const day of days) {
    if (day.totalTokens > maxTokens)
      maxTokens = day.totalTokens;
  }
  const firstParts = days[0].date.split("-").map(Number);
  const firstDow = firstParts.length === 3 ? new Date(Date.UTC(firstParts[0], firstParts[1] - 1, firstParts[2])).getUTCDay() : 0;
  const weeks = [];
  let currentWeek = [];
  for (let pad = 0; pad < firstDow; pad++) {
    currentWeek.push({ level: 0 });
  }
  for (const bucket of days) {
    currentWeek.push({
      date: bucket.date,
      bucket,
      level: heatmapLevel(bucket.totalTokens, maxTokens)
    });
    if (currentWeek.length === 7) {
      weeks.push(currentWeek);
      currentWeek = [];
    }
  }
  if (currentWeek.length > 0) {
    while (currentWeek.length < 7)
      currentWeek.push({ level: 0 });
    weeks.push(currentWeek);
  }
  const monthLabels = [];
  let lastMonth = -1;
  for (let col = 0; col < weeks.length; col++) {
    const firstDated = weeks[col].find((cell) => cell.date !== void 0);
    if (!firstDated?.date)
      continue;
    const month = Number(firstDated.date.split("-")[1]) - 1;
    if (month !== lastMonth && month >= 0 && month < 12) {
      const prev = monthLabels[monthLabels.length - 1];
      if (prev !== void 0 && col - prev.col < 3) {
        if (prev.col === 0) {
          monthLabels[monthLabels.length - 1] = { col, label: SHORT_MONTHS[month] };
        }
      } else {
        monthLabels.push({ col, label: SHORT_MONTHS[month] });
      }
      lastMonth = month;
    }
  }
  return { weeks, monthLabels, maxTokens };
}

// vendor/subscriptions/lib/client/UsageHeatmap.js
var import_jsx_runtime17 = require("react/jsx-runtime");
var import_react16 = require("react");
var WEEKDAY_LABELS = ["", "Mon", "", "Wed", "", "Fri", ""];
function UsageHeatmap({ days, selectedDate, onSelectDate, t }) {
  const [hoveredDate, setHoveredDate] = (0, import_react16.useState)(void 0);
  const grid = (0, import_react16.useMemo)(() => buildHeatmapWeeks(days), [days]);
  const byDate = (0, import_react16.useMemo)(() => {
    const map = /* @__PURE__ */ new Map();
    for (const day of days)
      map.set(day.date, day);
    return map;
  }, [days]);
  const stats = (0, import_react16.useMemo)(() => {
    let activeDays = 0;
    let sum = 0;
    let peak;
    for (const day of days) {
      if (day.totalTokens > 0) {
        activeDays += 1;
        sum += day.totalTokens;
        if (!peak || day.totalTokens > peak.totalTokens)
          peak = day;
      }
    }
    return { activeDays, avgPerActiveDay: activeDays > 0 ? Math.round(sum / activeDays) : 0, peak };
  }, [days]);
  const inspectedDate = selectedDate ?? hoveredDate;
  const inspected = inspectedDate !== void 0 ? byDate.get(inspectedDate) : void 0;
  const monthByCol = (0, import_react16.useMemo)(() => {
    const map = /* @__PURE__ */ new Map();
    for (const entry of grid.monthLabels)
      map.set(entry.col, entry.label);
    return map;
  }, [grid.monthLabels]);
  return (0, import_jsx_runtime17.jsxs)("section", { className: "dsh-usage-card", "aria-label": t("usageHeatmapTitle"), children: [(0, import_jsx_runtime17.jsxs)("div", { className: "dsh-usage-card-header", children: [(0, import_jsx_runtime17.jsxs)("div", { children: [(0, import_jsx_runtime17.jsx)("h2", { className: "dsh-usage-card-title", children: t("usageHeatmapTitle") }), (0, import_jsx_runtime17.jsx)("p", { className: "dsh-usage-card-subtitle", children: t("usageHeatmapSubtitle") })] }), (0, import_jsx_runtime17.jsxs)("div", { className: "dsh-usage-heat-legend", "aria-hidden": "true", children: [(0, import_jsx_runtime17.jsx)("span", { children: t("usageHeatmapLess") }), [0, 1, 2, 3, 4].map((level) => (0, import_jsx_runtime17.jsx)("span", { className: "dsh-usage-heat-swatch", style: { background: `var(--dsh-heat-${level})` } }, level)), (0, import_jsx_runtime17.jsx)("span", { children: t("usageHeatmapMore") })] })] }), (0, import_jsx_runtime17.jsxs)("div", { className: "dsh-usage-heatmap-body", children: [(0, import_jsx_runtime17.jsx)("div", { className: "dsh-usage-heatmap-scroll", children: (0, import_jsx_runtime17.jsxs)("div", { className: "dsh-usage-heatmap-inner", children: [(0, import_jsx_runtime17.jsx)("div", { className: "dsh-usage-heatmap-months", style: { gridTemplateColumns: `repeat(${grid.weeks.length}, 14px)` }, "aria-hidden": "true", children: grid.weeks.map((_, col) => (0, import_jsx_runtime17.jsx)("span", { className: "dsh-usage-heatmap-month-label", children: monthByCol.get(col) ?? "" }, col)) }), (0, import_jsx_runtime17.jsxs)("div", { className: "dsh-usage-heatmap-matrix", children: [(0, import_jsx_runtime17.jsx)("div", { className: "dsh-usage-heatmap-weekdays", "aria-hidden": "true", children: WEEKDAY_LABELS.map((label, idx) => (0, import_jsx_runtime17.jsx)("span", { children: label }, idx)) }), (0, import_jsx_runtime17.jsx)("div", { className: "dsh-usage-heatmap-weeks", role: "grid", "aria-label": t("usageHeatmapTitle"), children: grid.weeks.map((week, col) => (0, import_jsx_runtime17.jsx)("div", { className: "dsh-usage-heatmap-col", role: "row", children: week.map((cell, row) => {
    if (cell.date === void 0 || cell.bucket === void 0) {
      return (0, import_jsx_runtime17.jsx)("span", { className: "dsh-usage-heat-cell", "data-empty": "true", "aria-hidden": "true" }, row);
    }
    const date = cell.date;
    const total = cell.bucket.totalTokens;
    const isSelected = selectedDate === date;
    const label = total > 0 ? `${date}: ${t("usageTokens", { count: formatTokens(total) })}` : `${date}: ${t("usageHeatmapEmptyDay")}`;
    return (0, import_jsx_runtime17.jsx)("button", { type: "button", className: "dsh-usage-heat-cell", "data-level": cell.level, "aria-label": label, "aria-pressed": isSelected, title: label, onMouseEnter: () => setHoveredDate(date), onMouseLeave: () => setHoveredDate((current) => current === date ? void 0 : current), onFocus: () => setHoveredDate(date), onBlur: () => setHoveredDate((current) => current === date ? void 0 : current), onClick: () => onSelectDate(isSelected ? void 0 : date) }, date);
  }) }, col)) })] })] }) }), (0, import_jsx_runtime17.jsx)("aside", { className: "dsh-usage-day-inspector", "aria-live": "polite", children: inspected !== void 0 ? (0, import_jsx_runtime17.jsxs)(import_jsx_runtime17.Fragment, { children: [(0, import_jsx_runtime17.jsxs)("div", { className: "dsh-usage-day-inspector-head", children: [(0, import_jsx_runtime17.jsx)("strong", { style: { fontSize: 13 }, children: (0, import_jsx_runtime17.jsx)("time", { dateTime: inspected.date, children: t("usageHeatmapSelectedDay", { date: inspected.date }) }) }), selectedDate !== void 0 && (0, import_jsx_runtime17.jsx)("button", { type: "button", className: "dsh-usage-btn dsh-usage-btn-quiet", style: { minHeight: 24, padding: "0 8px" }, onClick: () => onSelectDate(void 0), children: t("usageHeatmapClearDay") })] }), inspected.totalTokens === 0 ? (0, import_jsx_runtime17.jsx)("p", { className: "dsh-usage-card-subtitle", style: { margin: 0 }, children: t("usageHeatmapEmptyDay") }) : (0, import_jsx_runtime17.jsxs)(import_jsx_runtime17.Fragment, { children: [(0, import_jsx_runtime17.jsxs)("div", { style: { display: "flex", alignItems: "baseline", gap: 8, flexWrap: "wrap" }, children: [(0, import_jsx_runtime17.jsx)("span", { style: { fontSize: 20, fontWeight: 600, fontVariantNumeric: "tabular-nums" }, children: formatCompactTokens(inspected.totalTokens) }), (0, import_jsx_runtime17.jsx)("span", { className: "dsh-usage-card-subtitle", style: { margin: 0, fontVariantNumeric: "tabular-nums" }, children: t("usageTokens", { count: formatTokens(inspected.totalTokens) }) })] }), (0, import_jsx_runtime17.jsxs)("div", { className: "dsh-usage-kpi-sub", children: [(0, import_jsx_runtime17.jsxs)("span", { children: [t("usageKpiInputShort"), " ", formatCompactTokens(inspected.inputTokens)] }), (0, import_jsx_runtime17.jsxs)("span", { children: [t("usageKpiOutputShort"), " ", formatCompactTokens(inspected.outputTokens)] }), (0, import_jsx_runtime17.jsxs)("span", { children: [t("usageKpiCacheReadShort"), " ", formatCompactTokens(inspected.cacheReadTokens)] }), (0, import_jsx_runtime17.jsxs)("span", { children: [t("usageKpiCacheWriteShort"), " ", formatCompactTokens(inspected.cacheWriteTokens)] }), inspected.reasoningTokens > 0 && (0, import_jsx_runtime17.jsx)("span", { children: t("usageKpiReasoning", { count: formatCompactTokens(inspected.reasoningTokens) }) })] }), Object.keys(inspected.byProvider).length > 0 && (0, import_jsx_runtime17.jsx)("div", { className: "dsh-usage-window-models", children: Object.entries(inspected.byProvider).filter(([, value]) => value > 0).sort((a, b) => b[1] - a[1]).map(([provider, value]) => (0, import_jsx_runtime17.jsxs)("span", { className: "dsh-usage-badge", children: [(0, import_jsx_runtime17.jsx)("span", { className: "dsh-usage-dot", style: { background: providerAccentColor(provider) } }), providerDisplayName(provider), " · ", formatCompactTokens(value)] }, provider)) }), inspected.byModel.length > 0 && (0, import_jsx_runtime17.jsx)("ul", { className: "dsh-usage-day-models", children: inspected.byModel.slice(0, 6).map((entry) => (0, import_jsx_runtime17.jsxs)("li", { className: "dsh-usage-day-model-row", children: [(0, import_jsx_runtime17.jsxs)("span", { className: "dsh-usage-day-model-name", children: [(0, import_jsx_runtime17.jsx)("span", { className: "dsh-usage-dot", style: { background: providerAccentColor(entry.provider) } }), (0, import_jsx_runtime17.jsx)("span", { children: entry.model })] }), (0, import_jsx_runtime17.jsx)("span", { className: "dsh-usage-day-model-val", title: formatTokens(entry.totalTokens), children: formatCompactTokens(entry.totalTokens) })] }, `${entry.provider}:${entry.model}`)) })] })] }) : (0, import_jsx_runtime17.jsxs)(import_jsx_runtime17.Fragment, { children: [(0, import_jsx_runtime17.jsxs)("div", { style: { display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 10 }, children: [(0, import_jsx_runtime17.jsxs)("div", { children: [(0, import_jsx_runtime17.jsx)("div", { className: "dsh-usage-kpi-label", children: t("usageHeatmapActiveDays") }), (0, import_jsx_runtime17.jsx)("div", { style: { fontSize: 16, fontWeight: 600, fontVariantNumeric: "tabular-nums", marginTop: 2 }, children: stats.activeDays })] }), (0, import_jsx_runtime17.jsxs)("div", { children: [(0, import_jsx_runtime17.jsx)("div", { className: "dsh-usage-kpi-label", children: t("usageHeatmapAvgDay") }), (0, import_jsx_runtime17.jsx)("div", { style: { fontSize: 16, fontWeight: 600, fontVariantNumeric: "tabular-nums", marginTop: 2 }, children: formatCompactTokens(stats.avgPerActiveDay) })] }), (0, import_jsx_runtime17.jsxs)("div", { children: [(0, import_jsx_runtime17.jsx)("div", { className: "dsh-usage-kpi-label", children: t("usageHeatmapPeakDay") }), (0, import_jsx_runtime17.jsx)("div", { style: { fontSize: 16, fontWeight: 600, fontVariantNumeric: "tabular-nums", marginTop: 2 }, children: stats.peak ? formatCompactTokens(stats.peak.totalTokens) : "—" }), stats.peak && (0, import_jsx_runtime17.jsx)("div", { className: "dsh-usage-dist-sub", children: stats.peak.date })] })] }), (0, import_jsx_runtime17.jsx)("p", { className: "dsh-usage-card-subtitle", style: { margin: 0 }, children: t("usageHeatmapHint") })] }) })] })] });
}

// vendor/subscriptions/lib/client/UsageCharts.js
var import_jsx_runtime18 = require("react/jsx-runtime");
var import_react17 = require("react");
var CHART_W = 580;
var CHART_H = 224;
var PAD_LEFT = 48;
var PAD_RIGHT = 12;
var PAD_TOP = 12;
var PAD_BOTTOM = 28;
var PLOT_W = CHART_W - PAD_LEFT - PAD_RIGHT;
var PLOT_H = CHART_H - PAD_TOP - PAD_BOTTOM;
function DailyTrendChart({ daily, onSelectDate, t }) {
  const [hoveredIdx, setHoveredIdx] = (0, import_react17.useState)(void 0);
  const { maxVal, ticks, hasData, xTickIndices } = (0, import_react17.useMemo)(() => {
    let max = 0;
    for (const day of daily) {
      if (day.totalTokens > max)
        max = day.totalTokens;
    }
    const niceTicks = computeNiceTicks(max, 4);
    const top = niceTicks[niceTicks.length - 1] ?? 1;
    const indices = [];
    if (daily.length > 0) {
      const target = Math.min(6, daily.length);
      if (target === 1) {
        indices.push(0);
      } else {
        for (let i = 0; i < target; i++) {
          const idx = Math.round(i * (daily.length - 1) / (target - 1));
          if (indices[indices.length - 1] !== idx)
            indices.push(idx);
        }
      }
    }
    return { maxVal: top, ticks: niceTicks, hasData: max > 0, xTickIndices: indices };
  }, [daily]);
  const hovered = hoveredIdx !== void 0 ? daily[hoveredIdx] : void 0;
  const step = daily.length > 0 ? PLOT_W / daily.length : PLOT_W;
  const barWidth = Math.max(2, Math.min(24, step * 0.68));
  return (0, import_jsx_runtime18.jsxs)("section", { className: "dsh-usage-card", "aria-label": t("usageTrendTitle"), children: [(0, import_jsx_runtime18.jsxs)("div", { className: "dsh-usage-card-header", children: [(0, import_jsx_runtime18.jsxs)("div", { children: [(0, import_jsx_runtime18.jsx)("h2", { className: "dsh-usage-card-title", children: t("usageTrendTitle") }), (0, import_jsx_runtime18.jsx)("p", { className: "dsh-usage-card-subtitle", children: t("usageTrendSubtitle") })] }), (0, import_jsx_runtime18.jsxs)("div", { className: "dsh-usage-legend", "aria-hidden": "true", children: [(0, import_jsx_runtime18.jsxs)("span", { className: "dsh-usage-legend-item", children: [(0, import_jsx_runtime18.jsx)("span", { className: "dsh-usage-legend-swatch", style: { background: "var(--dsh-tok-input)" } }), t("usageLegendInput")] }), (0, import_jsx_runtime18.jsxs)("span", { className: "dsh-usage-legend-item", children: [(0, import_jsx_runtime18.jsx)("span", { className: "dsh-usage-legend-swatch", style: { background: "var(--dsh-tok-output)" } }), t("usageLegendOutput")] }), (0, import_jsx_runtime18.jsxs)("span", { className: "dsh-usage-legend-item", children: [(0, import_jsx_runtime18.jsx)("span", { className: "dsh-usage-legend-swatch", style: { background: "var(--dsh-tok-cache-read)" } }), t("usageLegendCacheRead")] }), (0, import_jsx_runtime18.jsxs)("span", { className: "dsh-usage-legend-item", children: [(0, import_jsx_runtime18.jsx)("span", { className: "dsh-usage-legend-swatch", style: { background: "var(--dsh-tok-cache-write)" } }), t("usageLegendCacheWrite")] })] })] }), !hasData ? (0, import_jsx_runtime18.jsx)("p", { className: "dsh-usage-card-subtitle", style: { margin: "24px 0", textAlign: "center" }, children: t("usageTrendEmpty") }) : (0, import_jsx_runtime18.jsxs)("div", { className: "dsh-usage-chart-wrap", onMouseLeave: () => setHoveredIdx(void 0), children: [(0, import_jsx_runtime18.jsxs)("svg", { className: "dsh-usage-chart-svg", viewBox: `0 0 ${CHART_W} ${CHART_H}`, role: "img", "aria-label": t("usageTrendTitle"), children: [ticks.map((tick) => {
    const y = PAD_TOP + PLOT_H - tick / maxVal * PLOT_H;
    return (0, import_jsx_runtime18.jsxs)("g", { children: [(0, import_jsx_runtime18.jsx)("line", { x1: PAD_LEFT, x2: CHART_W - PAD_RIGHT, y1: y, y2: y, stroke: "var(--dsw-alias-border-l2)", strokeWidth: "0.75", strokeDasharray: tick === 0 ? void 0 : "3 3" }), (0, import_jsx_runtime18.jsx)("text", { x: PAD_LEFT - 8, y: y + 3.5, textAnchor: "end", fontSize: "10.5", fill: "var(--dsw-alias-label-tertiary)", style: { fontVariantNumeric: "tabular-nums" }, children: formatCompactTokens(tick) })] }, tick);
  }), daily.map((day, index) => {
    const slotX = PAD_LEFT + index * step;
    const barX = slotX + (step - barWidth) / 2;
    const segments = [
      { key: "input", value: day.inputTokens, color: "var(--dsh-tok-input)" },
      { key: "output", value: day.outputTokens, color: "var(--dsh-tok-output)" },
      { key: "cacheRead", value: day.cacheReadTokens, color: "var(--dsh-tok-cache-read)" },
      { key: "cacheWrite", value: day.cacheWriteTokens, color: "var(--dsh-tok-cache-write)" }
    ];
    let yCursor = PAD_TOP + PLOT_H;
    const isHovered = hoveredIdx === index;
    return (0, import_jsx_runtime18.jsxs)("g", { style: { cursor: onSelectDate ? "pointer" : "default" }, onMouseEnter: () => setHoveredIdx(index), onClick: () => onSelectDate?.(day.date), children: [isHovered && (0, import_jsx_runtime18.jsx)("rect", { x: slotX, y: PAD_TOP, width: step, height: PLOT_H, rx: 3, fill: "var(--dsw-alias-interactive-bg-hover, rgba(128,128,128,0.08))" }), (0, import_jsx_runtime18.jsx)("rect", { x: slotX, y: PAD_TOP, width: step, height: PLOT_H, fill: "transparent" }), segments.map((seg) => {
      if (seg.value <= 0)
        return null;
      const h = Math.max(1, seg.value / maxVal * PLOT_H);
      yCursor -= h;
      return (0, import_jsx_runtime18.jsx)("rect", { x: barX, y: yCursor, width: barWidth, height: h, rx: 1.2, fill: seg.color, opacity: hoveredIdx === void 0 || isHovered ? 0.94 : 0.52 }, seg.key);
    })] }, day.date);
  }), xTickIndices.map((idx) => {
    const day = daily[idx];
    const x = PAD_LEFT + idx * step + step / 2;
    const anchor = idx === 0 ? "start" : idx === daily.length - 1 ? "end" : "middle";
    return (0, import_jsx_runtime18.jsx)("text", { x, y: CHART_H - 6, textAnchor: anchor, fontSize: "10.5", fill: "var(--dsw-alias-label-tertiary)", children: formatShortUtcDate(day.date) }, day.date);
  })] }), hovered !== void 0 && hoveredIdx !== void 0 && (0, import_jsx_runtime18.jsxs)("div", { className: "dsh-usage-tooltip", style: hoveredIdx > daily.length * 0.58 ? { left: 12 } : { right: 12 }, children: [(0, import_jsx_runtime18.jsxs)("div", { style: { fontWeight: 600, marginBottom: 4 }, children: [hovered.date, " (UTC)"] }), (0, import_jsx_runtime18.jsxs)("div", { className: "dsh-usage-tooltip-row", style: { fontWeight: 600, marginBottom: 4 }, children: [(0, import_jsx_runtime18.jsx)("span", { children: t("usageKpiTotal") }), (0, import_jsx_runtime18.jsx)("span", { children: formatTokens(hovered.totalTokens) })] }), (0, import_jsx_runtime18.jsxs)("div", { className: "dsh-usage-tooltip-row", children: [(0, import_jsx_runtime18.jsx)("span", { style: { color: "var(--dsh-tok-input)" }, children: t("usageLegendInput") }), (0, import_jsx_runtime18.jsx)("span", { children: formatTokens(hovered.inputTokens) })] }), (0, import_jsx_runtime18.jsxs)("div", { className: "dsh-usage-tooltip-row", children: [(0, import_jsx_runtime18.jsx)("span", { style: { color: "var(--dsh-tok-output)" }, children: t("usageLegendOutput") }), (0, import_jsx_runtime18.jsx)("span", { children: formatTokens(hovered.outputTokens) })] }), (0, import_jsx_runtime18.jsxs)("div", { className: "dsh-usage-tooltip-row", children: [(0, import_jsx_runtime18.jsx)("span", { style: { color: "var(--dsh-tok-cache-read)" }, children: t("usageLegendCacheRead") }), (0, import_jsx_runtime18.jsx)("span", { children: formatTokens(hovered.cacheReadTokens) })] }), (0, import_jsx_runtime18.jsxs)("div", { className: "dsh-usage-tooltip-row", children: [(0, import_jsx_runtime18.jsx)("span", { style: { color: "var(--dsh-tok-cache-write)" }, children: t("usageLegendCacheWrite") }), (0, import_jsx_runtime18.jsx)("span", { children: formatTokens(hovered.cacheWriteTokens) })] }), hovered.reasoningTokens > 0 && (0, import_jsx_runtime18.jsx)("div", { style: { marginTop: 4, opacity: 0.8 }, children: t("usageKpiReasoning", { count: formatTokens(hovered.reasoningTokens) }) })] })] })] });
}
function TokenProgressBar({ totals, maxTokens }) {
  if (maxTokens <= 0 || totals.totalTokens <= 0) {
    return (0, import_jsx_runtime18.jsx)("div", { className: "dsh-usage-dist-track", "aria-hidden": "true" });
  }
  const widthPct = (value) => `${value / maxTokens * 100}%`;
  return (0, import_jsx_runtime18.jsxs)("div", { className: "dsh-usage-dist-track", "aria-hidden": "true", children: [totals.inputTokens > 0 && (0, import_jsx_runtime18.jsx)("div", { style: { width: widthPct(totals.inputTokens), background: "var(--dsh-tok-input)" } }), totals.outputTokens > 0 && (0, import_jsx_runtime18.jsx)("div", { style: { width: widthPct(totals.outputTokens), background: "var(--dsh-tok-output)" } }), totals.cacheReadTokens > 0 && (0, import_jsx_runtime18.jsx)("div", { style: { width: widthPct(totals.cacheReadTokens), background: "var(--dsh-tok-cache-read)" } }), totals.cacheWriteTokens > 0 && (0, import_jsx_runtime18.jsx)("div", { style: { width: widthPct(totals.cacheWriteTokens), background: "var(--dsh-tok-cache-write)" } })] });
}
function DistributionChart({ models, providerBreakdown, mode, onMode, t }) {
  const [expanded, setExpanded] = (0, import_react17.useState)(false);
  const MAX_VISIBLE = 7;
  const rows = mode === "model" ? models : providerBreakdown;
  const visibleRows = mode === "model" && !expanded ? models.slice(0, MAX_VISIBLE) : rows;
  const maxTokens = rows.length > 0 ? rows[0].totalTokens : 0;
  return (0, import_jsx_runtime18.jsxs)("section", { className: "dsh-usage-card", "aria-label": t("usageDistributionTitle"), children: [(0, import_jsx_runtime18.jsxs)("div", { className: "dsh-usage-card-header", children: [(0, import_jsx_runtime18.jsx)("h2", { className: "dsh-usage-card-title", children: t("usageDistributionTitle") }), (0, import_jsx_runtime18.jsxs)("div", { className: "dsh-usage-segmented dsh-usage-segmented-compact", role: "group", "aria-label": t("usageDistributionTitle"), children: [(0, import_jsx_runtime18.jsx)("button", { type: "button", className: "dsh-usage-pill", "aria-pressed": mode === "model", onClick: () => onMode("model"), children: t("usageByModel") }), (0, import_jsx_runtime18.jsx)("button", { type: "button", className: "dsh-usage-pill", "aria-pressed": mode === "provider", onClick: () => onMode("provider"), children: t("usageByProvider") })] })] }), rows.length === 0 ? (0, import_jsx_runtime18.jsx)("p", { className: "dsh-usage-card-subtitle", style: { margin: "24px 0", textAlign: "center" }, children: t("usageDistributionEmpty") }) : (0, import_jsx_runtime18.jsxs)("div", { className: "dsh-usage-dist-list", children: [mode === "model" ? visibleRows.map((entry) => (0, import_jsx_runtime18.jsxs)("div", { className: "dsh-usage-dist-row", children: [(0, import_jsx_runtime18.jsxs)("div", { className: "dsh-usage-dist-head", children: [(0, import_jsx_runtime18.jsxs)("span", { className: "dsh-usage-dist-label", title: `${providerDisplayName(entry.provider)} · ${entry.model}`, children: [(0, import_jsx_runtime18.jsx)("span", { className: "dsh-usage-dot", style: { background: providerAccentColor(entry.provider) } }), (0, import_jsx_runtime18.jsx)("span", { children: entry.model })] }), (0, import_jsx_runtime18.jsxs)("span", { className: "dsh-usage-dist-val", title: formatTokens(entry.totalTokens), children: [(0, import_jsx_runtime18.jsx)("strong", { children: formatCompactTokens(entry.totalTokens) }), " · ", formatPercent(entry.share)] })] }), (0, import_jsx_runtime18.jsx)(TokenProgressBar, { totals: entry, maxTokens }), (0, import_jsx_runtime18.jsxs)("div", { className: "dsh-usage-dist-sub", children: [providerDisplayName(entry.provider), " · ", t("usageKpiInputShort"), " ", formatCompactTokens(entry.inputTokens), " · ", t("usageKpiOutputShort"), " ", formatCompactTokens(entry.outputTokens), " · ", t("usageKpiCacheReadShort"), " ", formatCompactTokens(entry.cacheReadTokens), entry.cacheWriteTokens > 0 && ` · ${t("usageKpiCacheWriteShort")} ${formatCompactTokens(entry.cacheWriteTokens)}`, entry.reasoningTokens > 0 && ` · ${t("usageKpiReasoning", { count: formatCompactTokens(entry.reasoningTokens) })}`] })] }, `${entry.provider}:${entry.model}`)) : visibleRows.map((entry) => (0, import_jsx_runtime18.jsxs)("div", { className: "dsh-usage-dist-row", children: [(0, import_jsx_runtime18.jsxs)("div", { className: "dsh-usage-dist-head", children: [(0, import_jsx_runtime18.jsxs)("span", { className: "dsh-usage-dist-label", children: [(0, import_jsx_runtime18.jsx)("span", { className: "dsh-usage-dot", style: { background: providerAccentColor(entry.provider) } }), (0, import_jsx_runtime18.jsx)("span", { children: providerDisplayName(entry.provider) })] }), (0, import_jsx_runtime18.jsxs)("span", { className: "dsh-usage-dist-val", title: formatTokens(entry.totalTokens), children: [(0, import_jsx_runtime18.jsx)("strong", { children: formatCompactTokens(entry.totalTokens) }), " · ", formatPercent(entry.share)] })] }), (0, import_jsx_runtime18.jsx)(TokenProgressBar, { totals: entry, maxTokens }), (0, import_jsx_runtime18.jsxs)("div", { className: "dsh-usage-dist-sub", children: [t("usageKpiModelsCount", { count: entry.activeModels }), " · ", t("usageKpiAccountsCount", { accounts: entry.activeAccounts }), " · ", t("usageKpiInputShort"), " ", formatCompactTokens(entry.inputTokens), " · ", t("usageKpiOutputShort"), " ", formatCompactTokens(entry.outputTokens), " · ", t("usageKpiCacheReadShort"), " ", formatCompactTokens(entry.cacheReadTokens)] })] }, entry.provider)), mode === "model" && models.length > MAX_VISIBLE && (0, import_jsx_runtime18.jsx)("button", { type: "button", className: "dsh-usage-btn dsh-usage-btn-quiet", style: { alignSelf: "flex-start", padding: "0 6px", minHeight: 26 }, onClick: () => setExpanded((prev) => !prev), children: expanded ? t("usageDistributionShowLess") : t("usageDistributionShowMore", { count: models.length - MAX_VISIBLE }) })] })] });
}
function UsageCharts({ daily, models, providerBreakdown, distributionMode, onDistributionMode, onSelectDate, t }) {
  return (0, import_jsx_runtime18.jsxs)("div", { className: "dsh-usage-charts-grid", children: [(0, import_jsx_runtime18.jsx)(DailyTrendChart, { daily, ...onSelectDate ? { onSelectDate } : {}, t }), (0, import_jsx_runtime18.jsx)(DistributionChart, { models, providerBreakdown, mode: distributionMode, onMode: onDistributionMode, t })] });
}

// vendor/subscriptions/lib/client/ActiveWindowsPanel.js
var import_jsx_runtime19 = require("react/jsx-runtime");
var import_react18 = require("react");
var MAX_CHART_CYCLES = 24;
var CHART_W2 = 980;
var CHART_H2 = 290;
var PAD_LEFT2 = 58;
var PAD_RIGHT2 = 48;
var PAD_TOP2 = 26;
var PAD_BOTTOM2 = 44;
var PLOT_W2 = CHART_W2 - PAD_LEFT2 - PAD_RIGHT2;
var PLOT_H2 = CHART_H2 - PAD_TOP2 - PAD_BOTTOM2;
var QUOTA_TICKS = [0, 25, 50, 75, 100];
function clampPercent(value) {
  return Math.max(0, Math.min(100, Math.round(value)));
}
function toneStrokeColor(tone) {
  switch (tone) {
    case "ok":
      return "var(--dsw-alias-state-success-primary, #10b981)";
    case "warn":
      return "var(--dsw-alias-state-warn-primary, #f59e0b)";
    case "danger":
      return "var(--dsw-alias-state-error-primary, #ef4444)";
  }
}
function statusBadge(win, now, t) {
  switch (win.status) {
    case "open": {
      const countdown = win.resetAt !== void 0 && win.resetAt > now ? ` · ${t("usageCycleResetsIn", { time: formatRelativeDuration(win.resetAt - now) })}` : "";
      return {
        text: `${t("usageWindowStatusOpen")}${countdown}`,
        className: "dsh-usage-badge dsh-usage-badge-open"
      };
    }
    case "ended-early":
      return { text: t("usageWindowStatusEndedEarly"), className: "dsh-usage-badge dsh-usage-badge-warn" };
    case "closed":
      return { text: t("usageWindowStatusClosed"), className: "dsh-usage-badge" };
  }
}
function cycleKey(win, fallbackIndex) {
  return win.id || `${win.provider}:${win.account}:${win.kind}:${win.scope ?? ""}:${fallbackIndex}`;
}
function shortKindTag(win, t) {
  if (win.kind === "5h")
    return win.scope ? `5h · ${win.scope}` : "5h";
  if (win.kind === "weekly")
    return win.scope ? `${t("usageWeekly")} · ${win.scope}` : t("usageWeekly");
  return kindLabel(t, win.scope === void 0 ? { kind: win.kind } : { kind: win.kind, scope: win.scope });
}
function ActiveWindowsPanel({ windows, now = Date.now(), initialKind = "all", initialSelectedId, t }) {
  const [kindFilter, setKindFilter] = (0, import_react18.useState)(initialKind);
  const [hoveredIdx, setHoveredIdx] = (0, import_react18.useState)(void 0);
  const [selectedId, setSelectedId] = (0, import_react18.useState)(initialSelectedId);
  const kindCounts = (0, import_react18.useMemo)(() => {
    let count5h = 0;
    let countWeekly = 0;
    for (const win of windows) {
      if (win.kind === "5h")
        count5h += 1;
      else if (win.kind === "weekly")
        countWeekly += 1;
    }
    return { all: windows.length, "5h": count5h, weekly: countWeekly };
  }, [windows]);
  const chartCycles = (0, import_react18.useMemo)(() => {
    const matching = windows.filter((win) => {
      if (kindFilter === "5h")
        return win.kind === "5h";
      if (kindFilter === "weekly")
        return win.kind === "weekly";
      return true;
    });
    const recent = matching.slice(0, MAX_CHART_CYCLES);
    return [...recent].sort((a, b) => {
      const ta = a.startsAt ?? a.countedFrom;
      const tb = b.startsAt ?? b.countedFrom;
      if (ta !== tb)
        return ta - tb;
      if (a.isCurrent !== b.isCurrent)
        return Number(a.isCurrent) - Number(b.isCurrent);
      return a.id.localeCompare(b.id);
    });
  }, [windows, kindFilter]);
  const activePills = (0, import_react18.useMemo)(() => {
    return chartCycles.filter((win) => win.isCurrent).sort((a, b) => (b.quotaUsedPercent ?? -1) - (a.quotaUsedPercent ?? -1) || b.totalTokens - a.totalTokens);
  }, [chartCycles]);
  const { tokenTicks, maxTokens, xTickIndices, lineSegments } = (0, import_react18.useMemo)(() => {
    let peakTok = 0;
    for (const win of chartCycles) {
      if (win.totalTokens > peakTok)
        peakTok = win.totalTokens;
    }
    const ticks = computeNiceTicks(peakTok, 4);
    const topTok = ticks[ticks.length - 1] ?? 1;
    const n = chartCycles.length;
    const xIndices = [];
    if (n > 0) {
      const maxLabels = Math.min(n, 8);
      if (maxLabels === n) {
        for (let i = 0; i < n; i++)
          xIndices.push(i);
      } else {
        for (let i = 0; i < maxLabels; i++) {
          const idx = Math.round(i * (n - 1) / (maxLabels - 1));
          if (xIndices[xIndices.length - 1] !== idx)
            xIndices.push(idx);
        }
      }
    }
    const stepVal = n > 0 ? PLOT_W2 / n : PLOT_W2;
    const segments = [];
    let currentPts = [];
    for (let i = 0; i < n; i++) {
      const pct = chartCycles[i].quotaUsedPercent;
      if (pct !== void 0 && Number.isFinite(pct)) {
        const cx = PAD_LEFT2 + i * stepVal + stepVal / 2;
        const cy = PAD_TOP2 + PLOT_H2 - clampPercent(pct) / 100 * PLOT_H2;
        currentPts.push(`${cx.toFixed(1)},${cy.toFixed(1)}`);
      } else {
        if (currentPts.length >= 2)
          segments.push({ points: currentPts.join(" ") });
        currentPts = [];
      }
    }
    if (currentPts.length >= 2)
      segments.push({ points: currentPts.join(" ") });
    return { tokenTicks: ticks, maxTokens: topTok, xTickIndices: xIndices, lineSegments: segments };
  }, [chartCycles]);
  const selectedCycle = (0, import_react18.useMemo)(() => {
    if (selectedId === void 0)
      return void 0;
    return chartCycles.find((win, idx) => cycleKey(win, idx) === selectedId);
  }, [chartCycles, selectedId]);
  const hoveredCycle = hoveredIdx !== void 0 ? chartCycles[hoveredIdx] : void 0;
  const step = chartCycles.length > 0 ? PLOT_W2 / chartCycles.length : PLOT_W2;
  const barWidth = Math.max(10, Math.min(34, step * 0.56));
  const toggleSelect = (id) => {
    setSelectedId((current) => current === id ? void 0 : id);
  };
  return (0, import_jsx_runtime19.jsxs)("section", { className: "dsh-usage-card", "aria-label": t("usageActiveWindowsTitle"), children: [(0, import_jsx_runtime19.jsxs)("div", { className: "dsh-usage-card-header", children: [(0, import_jsx_runtime19.jsxs)("div", { children: [(0, import_jsx_runtime19.jsx)("h2", { className: "dsh-usage-card-title", children: t("usageActiveWindowsTitle") }), (0, import_jsx_runtime19.jsx)("p", { className: "dsh-usage-card-subtitle", children: t("usageActiveWindowsNote") })] }), windows.length > 0 && (0, import_jsx_runtime19.jsx)("div", { className: "dsh-usage-cycle-controls", children: (0, import_jsx_runtime19.jsxs)("div", { className: "dsh-usage-segmented", role: "group", "aria-label": t("usageKind"), children: [(0, import_jsx_runtime19.jsx)("button", { type: "button", className: "dsh-usage-pill", "aria-pressed": kindFilter === "all", onClick: () => setKindFilter("all"), children: t("usageCyclesKindAll", { count: kindCounts.all }) }), (0, import_jsx_runtime19.jsx)("button", { type: "button", className: "dsh-usage-pill", "aria-pressed": kindFilter === "5h", disabled: kindCounts["5h"] === 0, onClick: () => setKindFilter("5h"), children: t("usageCyclesKind5h", { count: kindCounts["5h"] }) }), (0, import_jsx_runtime19.jsx)("button", { type: "button", className: "dsh-usage-pill", "aria-pressed": kindFilter === "weekly", disabled: kindCounts.weekly === 0, onClick: () => setKindFilter("weekly"), children: t("usageCyclesKindWeekly", { count: kindCounts.weekly }) })] }) })] }), chartCycles.length === 0 ? (0, import_jsx_runtime19.jsx)("p", { className: "dsh-usage-card-subtitle", style: { margin: "12px 0", textAlign: "center" }, children: t("usageActiveWindowsEmpty") }) : (0, import_jsx_runtime19.jsxs)(import_jsx_runtime19.Fragment, { children: [(0, import_jsx_runtime19.jsxs)("div", { className: "dsh-usage-cycles-legend-row", children: [activePills.length > 0 ? (0, import_jsx_runtime19.jsxs)("div", { className: "dsh-usage-active-strip", role: "group", "aria-label": t("usageCyclesActiveStripLabel"), children: [(0, import_jsx_runtime19.jsx)("span", { className: "dsh-usage-active-strip-label", children: t("usageCyclesActiveStripLabel") }), activePills.map((win, idx) => {
    const id = cycleKey(win, idx);
    const hasQuota = win.quotaUsedPercent !== void 0 && Number.isFinite(win.quotaUsedPercent);
    const pct = hasQuota ? clampPercent(win.quotaUsedPercent) : void 0;
    const tone = pct !== void 0 ? quotaProgressTone(pct) : "na";
    const accountText = win.accountLabel ?? win.account;
    const isSelected = selectedId === id;
    return (0, import_jsx_runtime19.jsxs)("button", { type: "button", className: "dsh-usage-active-pill", "aria-pressed": isSelected, title: `${providerDisplayName(win.provider)} · ${accountText} · ${shortKindTag(win, t)}`, onClick: () => toggleSelect(id), children: [(0, import_jsx_runtime19.jsx)("span", { className: "dsh-usage-dot", style: { background: providerAccentColor(win.provider) } }), (0, import_jsx_runtime19.jsx)("span", { children: providerDisplayName(win.provider) }), (0, import_jsx_runtime19.jsx)("span", { className: "dsh-usage-active-pill-kind", children: shortKindTag(win, t) }), (0, import_jsx_runtime19.jsx)("span", { className: "dsh-usage-active-pill-tok", children: formatCompactTokens(win.totalTokens) }), (0, import_jsx_runtime19.jsx)("span", { className: "dsh-usage-active-pill-pct", "data-tone": tone, children: pct !== void 0 ? `${pct}%` : "n/a" })] }, id);
  })] }) : (0, import_jsx_runtime19.jsx)("span", {}), (0, import_jsx_runtime19.jsxs)("div", { className: "dsh-usage-legend", "aria-hidden": "true", children: [(0, import_jsx_runtime19.jsxs)("span", { className: "dsh-usage-legend-item", children: [(0, import_jsx_runtime19.jsx)("span", { className: "dsh-usage-legend-swatch", style: { background: "var(--dsh-tok-input)" } }), t("usageCyclesLegendTokens")] }), (0, import_jsx_runtime19.jsxs)("span", { className: "dsh-usage-legend-item", children: [(0, import_jsx_runtime19.jsx)("span", { className: "dsh-usage-legend-active-bar" }), t("usageCyclesLegendActive")] }), (0, import_jsx_runtime19.jsxs)("span", { className: "dsh-usage-legend-item", children: [(0, import_jsx_runtime19.jsx)("span", { className: "dsh-usage-legend-line" }), t("usageCyclesLegendQuota")] }), (0, import_jsx_runtime19.jsxs)("span", { className: "dsh-usage-legend-item", children: [(0, import_jsx_runtime19.jsx)("span", { className: "dsh-usage-legend-hollow" }), t("usageCyclesLegendNa")] })] })] }), (0, import_jsx_runtime19.jsxs)("div", { className: "dsh-usage-combo-wrap", onMouseLeave: () => setHoveredIdx(void 0), children: [(0, import_jsx_runtime19.jsxs)("svg", { className: "dsh-usage-combo-svg", viewBox: `0 0 ${CHART_W2} ${CHART_H2}`, role: "img", "aria-label": t("usageActiveWindowsTitle"), children: [(0, import_jsx_runtime19.jsx)("text", { x: PAD_LEFT2 - 10, y: 13, textAnchor: "end", fontSize: "10", fontWeight: "500", fill: "var(--dsw-alias-label-tertiary)", children: t("usageCyclesAxisTokens") }), (0, import_jsx_runtime19.jsx)("text", { x: CHART_W2 - PAD_RIGHT2 + 8, y: 13, textAnchor: "start", fontSize: "10", fontWeight: "500", fill: "var(--dsw-alias-label-tertiary)", children: t("usageCyclesAxisQuota") }), QUOTA_TICKS.map((pct) => {
    const y = PAD_TOP2 + PLOT_H2 - pct / 100 * PLOT_H2;
    return (0, import_jsx_runtime19.jsxs)("g", { children: [(0, import_jsx_runtime19.jsx)("line", { x1: PAD_LEFT2, x2: CHART_W2 - PAD_RIGHT2, y1: y, y2: y, stroke: "var(--dsw-alias-border-l2)", strokeWidth: "0.75", strokeDasharray: pct === 0 ? void 0 : "3 3" }), (0, import_jsx_runtime19.jsxs)("text", { x: CHART_W2 - PAD_RIGHT2 + 8, y: y + 3.5, textAnchor: "start", fontSize: "10.5", fill: "var(--dsw-alias-label-tertiary)", style: { fontVariantNumeric: "tabular-nums" }, children: [pct, "%"] })] }, `q-${pct}`);
  }), (0, import_jsx_runtime19.jsx)("line", { x1: PAD_LEFT2, x2: CHART_W2 - PAD_RIGHT2, y1: PAD_TOP2 + PLOT_H2 - 0.8 * PLOT_H2, y2: PAD_TOP2 + PLOT_H2 - 0.8 * PLOT_H2, stroke: "var(--dsw-alias-state-warn-primary, #f59e0b)", strokeOpacity: "0.28", strokeWidth: "1", strokeDasharray: "4 4" }), tokenTicks.map((tick) => {
    const ratio = maxTokens > 0 ? tick / maxTokens : 0;
    const y = PAD_TOP2 + PLOT_H2 - ratio * PLOT_H2;
    return (0, import_jsx_runtime19.jsx)("text", { x: PAD_LEFT2 - 10, y: y + 3.5, textAnchor: "end", fontSize: "10.5", fill: "var(--dsw-alias-label-tertiary)", style: { fontVariantNumeric: "tabular-nums" }, children: formatCompactTokens(tick) }, `t-${tick}`);
  }), chartCycles.map((win, index) => {
    const id = cycleKey(win, index);
    const slotX = PAD_LEFT2 + index * step;
    const cx = slotX + step / 2;
    const barX = slotX + (step - barWidth) / 2;
    const barH = win.totalTokens > 0 && maxTokens > 0 ? Math.max(3, win.totalTokens / maxTokens * PLOT_H2) : 0;
    const barY = PAD_TOP2 + PLOT_H2 - barH;
    const isHovered = hoveredIdx === index;
    const isSelected = selectedId === id;
    const emphasized = isHovered || isSelected;
    const dimmed = hoveredIdx !== void 0 && !isHovered || hoveredIdx === void 0 && selectedId !== void 0 && !isSelected;
    const providerColor = providerAccentColor(win.provider);
    return (0, import_jsx_runtime19.jsxs)("g", { style: { cursor: "pointer" }, onMouseEnter: () => setHoveredIdx(index), onClick: () => toggleSelect(id), children: [(isHovered || isSelected) && (0, import_jsx_runtime19.jsx)("rect", { x: slotX + 1, y: PAD_TOP2, width: Math.max(2, step - 2), height: PLOT_H2, rx: 4, fill: isSelected ? "var(--dsw-alias-interactive-bg-active, rgba(128,128,128,0.14))" : "var(--dsw-alias-interactive-bg-hover, rgba(128,128,128,0.08))" }), (0, import_jsx_runtime19.jsx)("rect", { x: slotX, y: PAD_TOP2, width: step, height: PLOT_H2 + 22, fill: "transparent" }), barH > 0 && (0, import_jsx_runtime19.jsx)("rect", { x: barX, y: barY, width: barWidth, height: barH, rx: 3.5, fill: providerColor, fillOpacity: emphasized ? 0.96 : dimmed ? 0.36 : win.isCurrent ? 0.88 : 0.68, stroke: win.isCurrent ? "var(--dsw-alias-label-primary)" : isSelected ? "var(--dsw-alias-label-primary)" : "none", strokeOpacity: win.isCurrent ? 0.6 : 0.85, strokeWidth: win.isCurrent || isSelected ? 1.25 : 0 }), win.isCurrent && (0, import_jsx_runtime19.jsx)("circle", { cx, cy: Math.max(PAD_TOP2 + 4, barY - 7), r: 3, fill: "var(--dsw-alias-state-success-primary, #10b981)" }), (0, import_jsx_runtime19.jsx)("circle", { cx, cy: PAD_TOP2 + PLOT_H2 + 10, r: 2.8, fill: providerColor, opacity: dimmed ? 0.4 : 0.95 })] }, id);
  }), lineSegments.map((seg, i) => (0, import_jsx_runtime19.jsxs)("g", { style: { pointerEvents: "none" }, children: [(0, import_jsx_runtime19.jsx)("polyline", { points: seg.points, fill: "none", stroke: "var(--dsw-alias-card-fill, var(--dsw-alias-bg-layer-1))", strokeWidth: "4.5", strokeLinecap: "round", strokeLinejoin: "round", opacity: "0.85" }), (0, import_jsx_runtime19.jsx)("polyline", { points: seg.points, fill: "none", stroke: "var(--dsw-alias-label-primary)", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", opacity: "0.82" })] }, `seg-${i}`)), chartCycles.map((win, index) => {
    const id = cycleKey(win, index);
    const cx = PAD_LEFT2 + index * step + step / 2;
    const isHovered = hoveredIdx === index;
    const isSelected = selectedId === id;
    const emphasized = isHovered || isSelected;
    const pct = win.quotaUsedPercent !== void 0 && Number.isFinite(win.quotaUsedPercent) ? clampPercent(win.quotaUsedPercent) : void 0;
    if (pct === void 0) {
      return (0, import_jsx_runtime19.jsx)("circle", { "data-quota-na": "true", cx, cy: PAD_TOP2 + PLOT_H2 - 4, r: emphasized ? 4.2 : 3.2, fill: "var(--dsw-alias-card-fill, var(--dsw-alias-bg-layer-1))", stroke: "var(--dsw-alias-label-tertiary)", strokeWidth: "1.5", style: { pointerEvents: "none" } }, `dot-${id}`);
    }
    const cy = PAD_TOP2 + PLOT_H2 - pct / 100 * PLOT_H2;
    const tone = quotaProgressTone(pct);
    const dotColor2 = toneStrokeColor(tone);
    const peakPct = win.quotaPeakPercent !== void 0 && Number.isFinite(win.quotaPeakPercent) ? clampPercent(win.quotaPeakPercent) : void 0;
    const showPeak = peakPct !== void 0 && peakPct > pct;
    const peakY = showPeak ? PAD_TOP2 + PLOT_H2 - peakPct / 100 * PLOT_H2 : void 0;
    return (0, import_jsx_runtime19.jsxs)("g", { style: { pointerEvents: "none" }, children: [showPeak && peakY !== void 0 && (0, import_jsx_runtime19.jsxs)(import_jsx_runtime19.Fragment, { children: [(0, import_jsx_runtime19.jsx)("line", { x1: cx, x2: cx, y1: cy - 4, y2: peakY, stroke: dotColor2, strokeWidth: "1.25", strokeDasharray: "2 1.5", opacity: "0.8" }), (0, import_jsx_runtime19.jsx)("line", { x1: cx - 3.5, x2: cx + 3.5, y1: peakY, y2: peakY, stroke: dotColor2, strokeWidth: "1.5", strokeLinecap: "round" })] }), (0, import_jsx_runtime19.jsx)("circle", { cx, cy, r: emphasized ? 6.5 : 5.2, fill: "var(--dsw-alias-card-fill, var(--dsw-alias-bg-layer-1))" }), (0, import_jsx_runtime19.jsx)("circle", { "data-quota-point": "true", "data-tone": tone, cx, cy, r: emphasized ? 4.8 : 3.6, fill: dotColor2 })] }, `dot-${id}`);
  }), xTickIndices.map((idx) => {
    const win = chartCycles[idx];
    const x = PAD_LEFT2 + idx * step + step / 2;
    const anchor = idx === 0 && chartCycles.length > 4 ? "start" : idx === chartCycles.length - 1 && chartCycles.length > 4 ? "end" : "middle";
    return (0, import_jsx_runtime19.jsx)("text", { x, y: CHART_H2 - 10, textAnchor: anchor, fontSize: "10.5", fill: "var(--dsw-alias-label-tertiary)", style: { fontVariantNumeric: "tabular-nums" }, children: formatCycleAxisLabel(win) }, `x-${idx}`);
  })] }), hoveredCycle !== void 0 && hoveredIdx !== void 0 && (() => {
    const badge = statusBadge(hoveredCycle, now, t);
    const hasQuota = hoveredCycle.quotaUsedPercent !== void 0 && Number.isFinite(hoveredCycle.quotaUsedPercent);
    const pct = hasQuota ? clampPercent(hoveredCycle.quotaUsedPercent) : void 0;
    const peakPct = hoveredCycle.quotaPeakPercent !== void 0 && Number.isFinite(hoveredCycle.quotaPeakPercent) ? clampPercent(hoveredCycle.quotaPeakPercent) : void 0;
    const range = formatCycleTimeRange(t, {
      ...hoveredCycle.startsAt === void 0 ? {} : { startsAt: hoveredCycle.startsAt },
      countedFrom: hoveredCycle.countedFrom,
      ...hoveredCycle.endsAt === void 0 ? {} : { endsAt: hoveredCycle.endsAt }
    });
    const accountText = hoveredCycle.loggedIn ? hoveredCycle.accountLabel ?? hoveredCycle.account : t("usageAccountLoggedOut", { account: hoveredCycle.accountLabel ?? hoveredCycle.account });
    const label = kindLabel(t, hoveredCycle.scope === void 0 ? { kind: hoveredCycle.kind } : { kind: hoveredCycle.kind, scope: hoveredCycle.scope });
    return (0, import_jsx_runtime19.jsxs)("div", { className: "dsh-usage-tooltip", style: hoveredIdx > chartCycles.length * 0.54 ? { left: 66, maxWidth: 270 } : { right: 56, maxWidth: 270 }, children: [(0, import_jsx_runtime19.jsxs)("div", { style: { display: "flex", alignItems: "center", gap: 6, fontWeight: 600, marginBottom: 2 }, children: [(0, import_jsx_runtime19.jsx)("span", { className: "dsh-usage-dot", style: { background: providerAccentColor(hoveredCycle.provider) } }), (0, import_jsx_runtime19.jsx)("span", { children: providerDisplayName(hoveredCycle.provider) }), (0, import_jsx_runtime19.jsx)("span", { style: { opacity: 0.6, fontWeight: 400 }, children: "·" }), (0, import_jsx_runtime19.jsx)("span", { style: { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontWeight: 500 }, children: accountText })] }), (0, import_jsx_runtime19.jsxs)("div", { style: { opacity: 0.8, marginBottom: 4 }, children: [label, " · ", badge.text] }), (0, import_jsx_runtime19.jsx)("div", { style: { opacity: 0.72, marginBottom: 6 }, children: range }), (0, import_jsx_runtime19.jsxs)("div", { className: "dsh-usage-tooltip-row", style: { fontWeight: 600 }, children: [(0, import_jsx_runtime19.jsx)("span", { children: t("usageCycleTokensLabel") }), (0, import_jsx_runtime19.jsx)("span", { children: formatCompactTokens(hoveredCycle.totalTokens) })] }), (0, import_jsx_runtime19.jsxs)("div", { className: "dsh-usage-tooltip-row", style: { fontWeight: 600, marginBottom: 4 }, children: [(0, import_jsx_runtime19.jsx)("span", { children: t("usageCycleQuotaLabel") }), (0, import_jsx_runtime19.jsx)("span", { style: { color: pct !== void 0 ? toneStrokeColor(quotaProgressTone(pct)) : void 0 }, children: pct !== void 0 ? `${t("usageCycleQuotaUsed", { percent: pct })}${peakPct !== void 0 && peakPct > pct ? ` (${t("usageCycleQuotaPeak", { percent: peakPct })})` : ""}` : t("usageCycleQuotaNa") })] }), (0, import_jsx_runtime19.jsxs)("div", { style: { opacity: 0.78, marginBottom: hoveredCycle.models.length > 0 ? 4 : 0 }, children: [t("usageKpiInputShort"), " ", formatCompactTokens(hoveredCycle.inputTokens), " · ", t("usageKpiOutputShort"), " ", formatCompactTokens(hoveredCycle.outputTokens), " · ", t("usageKpiCacheReadShort"), " ", formatCompactTokens(hoveredCycle.cacheReadTokens)] }), hoveredCycle.models.slice(0, 2).map((m) => (0, import_jsx_runtime19.jsxs)("div", { className: "dsh-usage-tooltip-row", style: { opacity: 0.85 }, children: [(0, import_jsx_runtime19.jsx)("span", { style: { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }, children: m.model }), (0, import_jsx_runtime19.jsxs)("span", { children: [formatCompactTokens(m.totalTokens), " (", formatPercent(m.share), ")"] })] }, m.model))] });
  })()] }), selectedCycle !== void 0 ? (() => {
    const label = kindLabel(t, selectedCycle.scope === void 0 ? { kind: selectedCycle.kind } : { kind: selectedCycle.kind, scope: selectedCycle.scope });
    const accountText = selectedCycle.loggedIn ? selectedCycle.accountLabel ?? selectedCycle.account : t("usageAccountLoggedOut", { account: selectedCycle.accountLabel ?? selectedCycle.account });
    const badge = statusBadge(selectedCycle, now, t);
    const cycleRange = formatCycleTimeRange(t, {
      ...selectedCycle.startsAt === void 0 ? {} : { startsAt: selectedCycle.startsAt },
      countedFrom: selectedCycle.countedFrom,
      ...selectedCycle.endsAt === void 0 ? {} : { endsAt: selectedCycle.endsAt }
    });
    const hasQuota = selectedCycle.quotaUsedPercent !== void 0 && Number.isFinite(selectedCycle.quotaUsedPercent);
    const usedPct = hasQuota ? clampPercent(selectedCycle.quotaUsedPercent) : void 0;
    const peakPct = selectedCycle.quotaPeakPercent !== void 0 && Number.isFinite(selectedCycle.quotaPeakPercent) ? clampPercent(selectedCycle.quotaPeakPercent) : void 0;
    const showPeak = usedPct !== void 0 && peakPct !== void 0 && peakPct > usedPct;
    const tone = usedPct !== void 0 ? quotaProgressTone(usedPct) : "na";
    return (0, import_jsx_runtime19.jsxs)("aside", { className: "dsh-usage-cycle-inspector", "aria-live": "polite", children: [(0, import_jsx_runtime19.jsxs)("div", { className: "dsh-usage-window-top", children: [(0, import_jsx_runtime19.jsxs)("span", { className: "dsh-usage-window-id", children: [(0, import_jsx_runtime19.jsx)("span", { className: "dsh-usage-dot", style: { background: providerAccentColor(selectedCycle.provider) } }), (0, import_jsx_runtime19.jsx)("span", { className: "dsh-usage-window-provider", children: providerDisplayName(selectedCycle.provider) }), (0, import_jsx_runtime19.jsx)("span", { className: "dsh-usage-window-sep", "aria-hidden": "true", children: "·" }), (0, import_jsx_runtime19.jsx)("span", { className: "dsh-usage-window-account", title: accountText, children: accountText })] }), (0, import_jsx_runtime19.jsxs)("div", { className: "dsh-usage-window-meta", children: [(0, import_jsx_runtime19.jsx)("span", { className: "dsh-usage-badge", title: label, children: label }), (0, import_jsx_runtime19.jsx)("span", { className: badge.className, children: badge.text }), (0, import_jsx_runtime19.jsx)("span", { className: "dsh-usage-dist-sub", children: cycleRange }), (0, import_jsx_runtime19.jsx)("button", { type: "button", className: "dsh-usage-btn dsh-usage-btn-quiet", style: { minHeight: 24, padding: "0 8px" }, onClick: () => setSelectedId(void 0), children: t("usageCyclesClearSelection") })] })] }), (0, import_jsx_runtime19.jsxs)("div", { className: "dsh-usage-cycle-inspector-grid", children: [(0, import_jsx_runtime19.jsxs)("div", { className: "dsh-usage-cycle-inspector-col", children: [(0, import_jsx_runtime19.jsxs)("div", { className: "dsh-usage-cycle-metrics", children: [(0, import_jsx_runtime19.jsxs)("div", { children: [(0, import_jsx_runtime19.jsx)("div", { className: "dsh-usage-cycle-metric-label", children: t("usageCycleTokensLabel") }), (0, import_jsx_runtime19.jsx)("span", { className: "dsh-usage-window-total", title: t("usageTokens", { count: formatTokens(selectedCycle.totalTokens) }), children: formatCompactTokens(selectedCycle.totalTokens) })] }), (0, import_jsx_runtime19.jsxs)("div", { className: "dsh-usage-cycle-quota-col", children: [(0, import_jsx_runtime19.jsx)("div", { className: "dsh-usage-cycle-metric-label", children: t("usageCycleQuotaLabel") }), (0, import_jsx_runtime19.jsx)("span", { className: "dsh-usage-cycle-quota-val", "data-tone": tone, children: usedPct !== void 0 ? t("usageCycleQuotaUsed", { percent: usedPct }) : t("usageCycleQuotaNa") }), showPeak && (0, import_jsx_runtime19.jsx)("span", { className: "dsh-usage-dist-sub", children: t("usageCycleQuotaPeak", { percent: peakPct }) })] })] }), (0, import_jsx_runtime19.jsxs)("div", { className: "dsh-usage-quota-track", "data-na": usedPct === void 0 ? "true" : "false", role: usedPct !== void 0 ? "progressbar" : void 0, "aria-valuenow": usedPct, "aria-valuemin": usedPct !== void 0 ? 0 : void 0, "aria-valuemax": usedPct !== void 0 ? 100 : void 0, "aria-label": usedPct !== void 0 ? t("usageCycleQuotaUsed", { percent: usedPct }) : t("usageCycleQuotaNa"), children: [usedPct !== void 0 && (0, import_jsx_runtime19.jsx)("div", { className: "dsh-usage-quota-fill", "data-tone": tone, style: { width: `${usedPct}%` } }), showPeak && peakPct !== void 0 && (0, import_jsx_runtime19.jsx)("div", { className: "dsh-usage-quota-peak-mark", style: { left: `calc(${peakPct}% - 1px)` }, title: t("usageCycleQuotaPeak", { percent: peakPct }) })] }), (0, import_jsx_runtime19.jsxs)("div", { className: "dsh-usage-dist-sub", children: [t("usageKpiInputShort"), " ", formatCompactTokens(selectedCycle.inputTokens), " · ", t("usageKpiOutputShort"), " ", formatCompactTokens(selectedCycle.outputTokens), " · ", t("usageKpiCacheReadShort"), " ", formatCompactTokens(selectedCycle.cacheReadTokens), selectedCycle.cacheWriteTokens > 0 && ` · ${t("usageKpiCacheWriteShort")} ${formatCompactTokens(selectedCycle.cacheWriteTokens)}`, selectedCycle.reasoningTokens > 0 && ` · ${t("usageKpiReasoning", { count: formatCompactTokens(selectedCycle.reasoningTokens) })}`] })] }), (0, import_jsx_runtime19.jsxs)("div", { className: "dsh-usage-cycle-inspector-col", children: [selectedCycle.models.length > 0 && (0, import_jsx_runtime19.jsxs)("div", { className: "dsh-usage-window-models", children: [selectedCycle.models.slice(0, 5).map((entry) => (0, import_jsx_runtime19.jsxs)("span", { className: "dsh-usage-model-chip", title: formatTokens(entry.totalTokens), children: [(0, import_jsx_runtime19.jsx)("span", { children: entry.model }), (0, import_jsx_runtime19.jsx)("strong", { children: formatCompactTokens(entry.totalTokens) }), entry.share > 0 && (0, import_jsx_runtime19.jsxs)("span", { children: ["(", formatPercent(entry.share), ")"] })] }, entry.model)), selectedCycle.models.length > 5 && (0, import_jsx_runtime19.jsxs)("span", { className: "dsh-usage-model-chip", children: ["+", selectedCycle.models.length - 5] })] }), selectedCycle.markers.length > 0 && (0, import_jsx_runtime19.jsx)("ul", { className: "dsh-usage-markers", children: selectedCycle.markers.map((marker) => (0, import_jsx_runtime19.jsx)("li", { children: t(MARKER_KEYS[marker]) }, marker)) })] })] })] });
  })() : (0, import_jsx_runtime19.jsx)("p", { className: "dsh-usage-card-subtitle", style: { margin: 0 }, children: t("usageCyclesInspectorHint") })] })] });
}

// vendor/subscriptions/lib/client/ClearUsageHistoryDialog.js
var import_jsx_runtime20 = require("react/jsx-runtime");
var import_react19 = require("react");
var { border: border3, stack: stack2, actions: actions3 } = dialogLayout;
function summarizeTarget(target, clearInfo) {
  const list = target === "all" ? TRACKED_PROVIDERS.map((p) => clearInfo[p.id]).filter((info) => info !== void 0) : clearInfo[target] ? [clearInfo[target]] : [];
  let accounts = 0;
  let from;
  let to;
  let earlierHistory = false;
  for (const info of list) {
    accounts += info.accounts;
    if (info.from !== void 0 && (from === void 0 || info.from < from))
      from = info.from;
    if (info.to !== void 0 && (to === void 0 || info.to > to))
      to = info.to;
    if (info.earlierHistory)
      earlierHistory = true;
  }
  return {
    accounts,
    ...from === void 0 ? {} : { from },
    ...to === void 0 ? {} : { to },
    earlierHistory
  };
}
function ClearUsageHistoryDialog({ target, clearInfo, state, t, onTargetChange, onCancel, onConfirm }) {
  const dialog = (0, import_react19.useRef)(null);
  const cancelButton = (0, import_react19.useRef)(null);
  const title = (0, import_react19.useId)();
  const description = (0, import_react19.useId)();
  const clearing = state.phase === "clearing";
  (0, import_react19.useEffect)(() => {
    const element = dialog.current;
    if (!element)
      return;
    const previous = document.activeElement;
    element.showModal();
    cancelButton.current?.focus();
    return () => {
      element.close();
      if (previous instanceof HTMLElement && previous.isConnected)
        previous.focus();
    };
  }, []);
  const targetName = target === "all" ? t("usageClearAllProviders") : providerDisplayName(target);
  const stored = summarizeTarget(target, clearInfo);
  const nothing = stored.accounts === 0 && !stored.earlierHistory;
  return (0, import_jsx_runtime20.jsxs)("dialog", { className: "dsh-subscription-manager", ref: dialog, "aria-labelledby": title, "aria-describedby": description, onCancel: (event) => {
    event.preventDefault();
    if (!clearing)
      onCancel();
  }, style: { width: 480, maxWidth: "calc(100vw - 32px)" }, children: [(0, import_jsx_runtime20.jsx)("style", { children: providerSettingsCss }), (0, import_jsx_runtime20.jsxs)("div", { style: { ...stack2, padding: 20 }, children: [(0, import_jsx_runtime20.jsx)("h2", { id: title, style: { margin: 0 }, children: t("usageClearTitle", { provider: targetName }) }), (0, import_jsx_runtime20.jsxs)("label", { style: { ...stack2, gap: 4 }, children: [(0, import_jsx_runtime20.jsx)("span", { className: "dsh-subscription-label", children: t("usageClearScopeLabel") }), (0, import_jsx_runtime20.jsxs)("select", { value: target, disabled: clearing, onChange: (event) => onTargetChange(event.target.value), children: [(0, import_jsx_runtime20.jsx)("option", { value: "all", children: t("usageClearAllProviders") }), TRACKED_PROVIDERS.map((entry) => (0, import_jsx_runtime20.jsx)("option", { value: entry.id, children: entry.name }, entry.id))] })] }), (0, import_jsx_runtime20.jsxs)("section", { id: description, style: { ...stack2, gap: 6 }, children: [(0, import_jsx_runtime20.jsx)("strong", { children: t("usageClearRemoved") }), (0, import_jsx_runtime20.jsxs)("ul", { style: { margin: 0, paddingLeft: 20 }, children: [nothing && (0, import_jsx_runtime20.jsx)("li", { children: t("usageClearNothingStored") }), stored.accounts > 0 && stored.from !== void 0 && stored.to !== void 0 && (0, import_jsx_runtime20.jsx)("li", { children: t("usageClearRemovedWindows", {
    count: stored.accounts,
    from: formatInstant(stored.from),
    to: formatInstant(stored.to)
  }) }), stored.earlierHistory && (0, import_jsx_runtime20.jsx)("li", { children: t("usageClearRemovedEarlier") })] }), (0, import_jsx_runtime20.jsx)("strong", { children: t("usageClearKept") }), (0, import_jsx_runtime20.jsx)("p", { className: "dsh-subscription-hint", style: { margin: 0 }, children: t("usageClearKeptList") }), (0, import_jsx_runtime20.jsx)("p", { style: { margin: 0 }, children: t("usageClearIrreversible") })] }), state.phase === "failed" && (0, import_jsx_runtime20.jsx)("p", { role: "alert", children: t("usageClearFailed", { message: state.error ?? "" }) }), (0, import_jsx_runtime20.jsxs)("footer", { style: { ...actions3, justifyContent: "flex-end", borderTop: border3, paddingTop: 12 }, children: [(0, import_jsx_runtime20.jsx)("button", { ref: cancelButton, type: "button", autoFocus: true, disabled: clearing, onClick: onCancel, children: t("cancel") }), (0, import_jsx_runtime20.jsx)("button", { type: "button", className: "dsh-subscription-primary", disabled: clearing, onClick: onConfirm, children: clearing ? t("usageClearing") : t("usageClearConfirm") })] })] })] });
}

// vendor/subscriptions/lib/client/UsageDashboard.js
var RANGES = [
  { id: "7d", key: "usageRange7d" },
  { id: "30d", key: "usageRange30d" },
  { id: "90d", key: "usageRange90d" },
  { id: "all", key: "usageRangeAll" }
];
function fallbackTranslate6(key, params) {
  let text = en[key];
  for (const [name, value] of Object.entries(params ?? {})) {
    text = text.replaceAll(`{${name}}`, String(value));
  }
  return text;
}
function messageOf3(error) {
  return error instanceof Error ? error.message : String(error);
}
function formatClockTime(ts) {
  return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}
function UsageDashboardView({ state, t, onAction, onOpenClear, embedded = false }) {
  const { response, request, phase } = state;
  const busy = phase === "loading";
  const providerTotals = /* @__PURE__ */ new Map();
  for (const entry of response?.providers ?? []) {
    providerTotals.set(entry.provider, entry.totalTokens);
  }
  const allProviderTotal = (response?.providers ?? []).reduce((sum, p) => sum + p.totalTokens, 0);
  const selectedProviderInfo = request.provider === "all" ? void 0 : response?.providers.find((p) => p.provider === request.provider);
  const accountSelectValue = request.account === "all" ? "all" : request.provider === "all" ? request.account : `${request.provider}\0${request.account}`;
  const handleAccountSelect = (raw) => {
    if (raw === "all") {
      onAction({ type: "account", account: "all" });
      return;
    }
    const sep = raw.indexOf("\0");
    if (sep > 0) {
      const provider = raw.slice(0, sep);
      const account = raw.slice(sep + 1);
      if (request.provider === "all") {
        onAction({ type: "providerAccount", provider, account });
      } else {
        onAction({ type: "account", account });
      }
      return;
    }
    onAction({ type: "account", account: raw });
  };
  const summary = response?.summary;
  const hasVisibleUsage = response !== void 0 && (response.summary.totalTokens > 0 || response.heatmap.some((d) => d.totalTokens > 0) || response.quotaCycles.length > 0 || response.activeWindows.length > 0);
  const hasAnyGlobalUsage = allProviderTotal > 0;
  const isFiltered = request.provider !== "all" || request.account !== "all" || request.range !== "all";
  const ioTotal = (summary?.inputTokens ?? 0) + (summary?.outputTokens ?? 0);
  const inputPct = ioTotal > 0 ? (summary?.inputTokens ?? 0) / ioTotal * 100 : 50;
  const cacheBase = (summary?.inputTokens ?? 0) + (summary?.cacheReadTokens ?? 0) + (summary?.cacheWriteTokens ?? 0);
  const cacheHitPct = cacheBase > 0 ? Math.round((summary?.cacheReadTokens ?? 0) / cacheBase * 100) : 0;
  return (0, import_jsx_runtime21.jsxs)("div", { className: embedded ? "dsh-usage-dashboard dsh-usage-dashboard-embedded" : "dsh-usage-dashboard", children: [!embedded && (0, import_jsx_runtime21.jsx)("style", { children: usageDashboardCss }), (0, import_jsx_runtime21.jsxs)("div", { className: "dsh-usage-container", children: [(0, import_jsx_runtime21.jsxs)("header", { className: "dsh-usage-header", children: [(0, import_jsx_runtime21.jsxs)("div", { className: "dsh-usage-title-group", children: [(0, import_jsx_runtime21.jsx)("h1", { className: "dsh-usage-title", children: t("usageDashboardTitle") }), (0, import_jsx_runtime21.jsx)("p", { className: "dsh-usage-subtitle", children: t("usageDashboardSubtitle") })] }), (0, import_jsx_runtime21.jsxs)("div", { className: "dsh-usage-header-actions", children: [response !== void 0 && (0, import_jsx_runtime21.jsx)("span", { className: "dsh-usage-updated", children: t("usageLastUpdated", { time: formatClockTime(response.generatedAt) }) }), (0, import_jsx_runtime21.jsxs)("button", { type: "button", className: "dsh-usage-btn", disabled: busy, onClick: () => onAction({ type: "refresh" }), children: [(0, import_jsx_runtime21.jsxs)("svg", { "aria-hidden": "true", width: "13", height: "13", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", children: [(0, import_jsx_runtime21.jsx)("path", { d: "M21 12a9 9 0 1 1-2.64-6.36" }), (0, import_jsx_runtime21.jsx)("polyline", { points: "21 3 21 9 15 9" })] }), busy ? t("usageViewLoading") : t("usageRefresh")] }), (0, import_jsx_runtime21.jsx)("button", { type: "button", className: "dsh-usage-btn dsh-usage-btn-danger", "aria-haspopup": "dialog", disabled: busy || response === void 0, onClick: onOpenClear, children: t("usageClearOpen") })] })] }), (0, import_jsx_runtime21.jsxs)("nav", { className: "dsh-usage-filters", "aria-label": t("providerTabs"), children: [(0, import_jsx_runtime21.jsxs)("div", { className: "dsh-usage-segmented dsh-usage-provider-pills", role: "group", "aria-label": t("providerTabs"), children: [(0, import_jsx_runtime21.jsxs)("button", { type: "button", className: "dsh-usage-pill", "aria-pressed": request.provider === "all", disabled: busy, onClick: () => onAction({ type: "provider", provider: "all" }), children: [(0, import_jsx_runtime21.jsx)("span", { children: t("usageProviderAll") }), allProviderTotal > 0 && (0, import_jsx_runtime21.jsx)("span", { className: "dsh-usage-pill-badge", children: formatCompactTokens(allProviderTotal) })] }), TRACKED_PROVIDERS.map((entry) => {
    const total = providerTotals.get(entry.id) ?? 0;
    return (0, import_jsx_runtime21.jsxs)("button", { type: "button", className: "dsh-usage-pill", "aria-pressed": request.provider === entry.id, disabled: busy, onClick: () => onAction({ type: "provider", provider: entry.id }), children: [(0, import_jsx_runtime21.jsx)("span", { className: "dsh-usage-dot", style: { background: entry.colorVar } }), (0, import_jsx_runtime21.jsx)("span", { children: entry.name }), total > 0 && (0, import_jsx_runtime21.jsx)("span", { className: "dsh-usage-pill-badge", children: formatCompactTokens(total) })] }, entry.id);
  })] }), (0, import_jsx_runtime21.jsxs)("div", { className: "dsh-usage-filter-right", children: [(0, import_jsx_runtime21.jsxs)("select", { className: "dsh-usage-select", "aria-label": t("usageAccount"), value: accountSelectValue, disabled: busy || response === void 0, onChange: (event) => handleAccountSelect(event.target.value), children: [(0, import_jsx_runtime21.jsx)("option", { value: "all", children: t("usageAccountAll") }), selectedProviderInfo !== void 0 ? selectedProviderInfo.accounts.map((acct) => (0, import_jsx_runtime21.jsx)("option", { value: `${selectedProviderInfo.provider}\0${acct.key}`, children: acct.loggedIn ? acct.label ?? acct.key : t("usageAccountLoggedOut", { account: acct.label ?? acct.key }) }, acct.key)) : (response?.providers ?? []).filter((p) => p.accounts.length > 0).map((p) => (0, import_jsx_runtime21.jsx)("optgroup", { label: providerDisplayName(p.provider), children: p.accounts.map((acct) => (0, import_jsx_runtime21.jsx)("option", { value: `${p.provider}\0${acct.key}`, children: acct.loggedIn ? acct.label ?? acct.key : t("usageAccountLoggedOut", { account: acct.label ?? acct.key }) }, `${p.provider}:${acct.key}`)) }, p.provider))] }), (0, import_jsx_runtime21.jsx)("div", { className: "dsh-usage-segmented", role: "group", "aria-label": t("usageKind"), children: RANGES.map((item) => (0, import_jsx_runtime21.jsx)("button", { type: "button", className: "dsh-usage-pill", "aria-pressed": request.range === item.id, disabled: busy, onClick: () => onAction({ type: "range", range: item.id }), children: t(item.key) }, item.id)) })] })] }), phase === "error" && (0, import_jsx_runtime21.jsxs)("div", { className: "dsh-usage-banner dsh-usage-banner-error", role: "alert", children: [(0, import_jsx_runtime21.jsx)("span", { children: t("usageViewFailed", { message: state.error ?? "" }) }), (0, import_jsx_runtime21.jsx)("button", { type: "button", className: "dsh-usage-btn", onClick: () => onAction({ type: "retry" }), children: t("usageRetry") })] }), response !== void 0 && response.errors.length > 0 && (0, import_jsx_runtime21.jsx)("div", { className: "dsh-usage-banner dsh-usage-banner-warn", role: "status", children: (0, import_jsx_runtime21.jsx)("span", { children: t("usageDataErrors", { list: response.errors.join("; ") }) }) }), state.clearErrors.length > 0 && (0, import_jsx_runtime21.jsx)("div", { className: "dsh-usage-banner dsh-usage-banner-warn", role: "alert", children: (0, import_jsx_runtime21.jsx)("span", { children: t("usageClearPartial", { list: state.clearErrors.join("; ") }) }) }), response === void 0 && phase === "loading" && (0, import_jsx_runtime21.jsx)("div", { className: "dsh-usage-empty", role: "status", children: (0, import_jsx_runtime21.jsx)("p", { className: "dsh-usage-empty-desc", children: t("usageViewLoading") }) }), response !== void 0 && !hasVisibleUsage && (0, import_jsx_runtime21.jsxs)("div", { className: "dsh-usage-empty", children: [(0, import_jsx_runtime21.jsx)("h2", { className: "dsh-usage-empty-title", children: hasAnyGlobalUsage && isFiltered ? t("usageEmptyFilter") : t("usageEmptyDashboard") }), (0, import_jsx_runtime21.jsx)("p", { className: "dsh-usage-empty-desc", children: hasAnyGlobalUsage && isFiltered ? t("usageDashboardSubtitle") : response.cleared ? t("usageEmptyDashboardCleared") : t("usageEmptyDashboardHint") }), hasAnyGlobalUsage && isFiltered && (0, import_jsx_runtime21.jsx)("button", { type: "button", className: "dsh-usage-btn", style: { marginTop: 6 }, onClick: () => onAction({ type: "resetFilters" }), children: t("usageEmptyResetFilter") })] }), response !== void 0 && summary !== void 0 && hasVisibleUsage && (0, import_jsx_runtime21.jsxs)(import_jsx_runtime21.Fragment, { children: [(0, import_jsx_runtime21.jsxs)("section", { className: "dsh-usage-kpi-grid", "aria-label": t("usageDashboardTitle"), children: [(0, import_jsx_runtime21.jsxs)("article", { className: "dsh-usage-kpi-card", children: [(0, import_jsx_runtime21.jsx)("span", { className: "dsh-usage-kpi-label", children: t("usageKpiTotal") }), (0, import_jsx_runtime21.jsx)("span", { className: "dsh-usage-kpi-value", title: formatTokens(summary.totalTokens), children: formatCompactTokens(summary.totalTokens) }), (0, import_jsx_runtime21.jsx)("div", { className: "dsh-usage-kpi-sub", children: (0, import_jsx_runtime21.jsx)("span", { children: t("usageKpiExact", { count: formatTokens(summary.totalTokens) }) }) })] }), (0, import_jsx_runtime21.jsxs)("article", { className: "dsh-usage-kpi-card", children: [(0, import_jsx_runtime21.jsx)("span", { className: "dsh-usage-kpi-label", children: t("usageKpiInputOutput") }), (0, import_jsx_runtime21.jsxs)("span", { className: "dsh-usage-kpi-value", style: { fontSize: 19 }, children: [formatCompactTokens(summary.inputTokens), " / ", formatCompactTokens(summary.outputTokens)] }), (0, import_jsx_runtime21.jsxs)("div", { className: "dsh-usage-split-bar", "aria-hidden": "true", children: [(0, import_jsx_runtime21.jsx)("div", { style: { width: `${inputPct}%`, background: "var(--dsh-tok-input)" } }), (0, import_jsx_runtime21.jsx)("div", { style: { width: `${100 - inputPct}%`, background: "var(--dsh-tok-output)" } })] }), (0, import_jsx_runtime21.jsxs)("div", { className: "dsh-usage-kpi-sub", children: [(0, import_jsx_runtime21.jsxs)("span", { children: [t("usageKpiInputShort"), " ", formatCompactTokens(summary.inputTokens)] }), (0, import_jsx_runtime21.jsxs)("span", { children: [t("usageKpiOutputShort"), " ", formatCompactTokens(summary.outputTokens)] }), summary.reasoningTokens > 0 && (0, import_jsx_runtime21.jsx)("span", { children: t("usageKpiReasoning", { count: formatCompactTokens(summary.reasoningTokens) }) })] })] }), (0, import_jsx_runtime21.jsxs)("article", { className: "dsh-usage-kpi-card", children: [(0, import_jsx_runtime21.jsx)("span", { className: "dsh-usage-kpi-label", children: t("usageKpiCache") }), (0, import_jsx_runtime21.jsxs)("span", { className: "dsh-usage-kpi-value", style: { fontSize: 19 }, children: [formatCompactTokens(summary.cacheReadTokens), " / ", formatCompactTokens(summary.cacheWriteTokens)] }), (0, import_jsx_runtime21.jsxs)("div", { className: "dsh-usage-split-bar", "aria-hidden": "true", children: [(0, import_jsx_runtime21.jsx)("div", { style: {
    width: `${cacheHitPct}%`,
    background: "var(--dsh-tok-cache-read)"
  } }), (0, import_jsx_runtime21.jsx)("div", { style: {
    width: `${Math.max(0, 100 - cacheHitPct)}%`,
    background: "var(--dsh-tok-cache-write)",
    opacity: summary.cacheWriteTokens > 0 ? 0.85 : 0.15
  } })] }), (0, import_jsx_runtime21.jsx)("div", { className: "dsh-usage-kpi-sub", children: cacheBase > 0 ? (0, import_jsx_runtime21.jsx)("span", { children: t("usageKpiCacheHit", { percent: cacheHitPct }) }) : (0, import_jsx_runtime21.jsxs)("span", { children: [t("usageKpiCacheReadShort"), " 0 · ", t("usageKpiCacheWriteShort"), " 0"] }) })] }), (0, import_jsx_runtime21.jsxs)("article", { className: "dsh-usage-kpi-card", children: [(0, import_jsx_runtime21.jsx)("span", { className: "dsh-usage-kpi-label", children: t("usageKpiActivity") }), (0, import_jsx_runtime21.jsx)("span", { className: "dsh-usage-kpi-value", children: t("usageKpiModelsCount", { count: summary.activeModels }) }), (0, import_jsx_runtime21.jsxs)("div", { className: "dsh-usage-kpi-sub", children: [(0, import_jsx_runtime21.jsx)("span", { children: t("usageKpiDaysCount", { days: summary.activeDays }) }), (0, import_jsx_runtime21.jsx)("span", { children: "·" }), (0, import_jsx_runtime21.jsx)("span", { children: t("usageKpiAccountsCount", { accounts: summary.activeAccounts }) })] })] })] }), (0, import_jsx_runtime21.jsx)(UsageHeatmap, { days: response.heatmap, ...state.selectedDate === void 0 ? {} : { selectedDate: state.selectedDate }, onSelectDate: (date) => onAction(date === void 0 ? { type: "selectDate" } : { type: "selectDate", date }), t }), (0, import_jsx_runtime21.jsx)(UsageCharts, { daily: response.daily, models: response.models, providerBreakdown: response.providerBreakdown, distributionMode: state.distributionMode, onDistributionMode: (mode) => onAction({ type: "distribution", mode }), onSelectDate: (date) => onAction({ type: "selectDate", date }), t }), (0, import_jsx_runtime21.jsx)(ActiveWindowsPanel, { windows: response.quotaCycles.length > 0 ? response.quotaCycles : response.activeWindows, now: response.generatedAt, t })] })] })] });
}
function UsageDashboard(props) {
  const { rpc, embedded = false, refreshKey = 0 } = props;
  const t = props.t ?? fallbackTranslate6;
  const [state, dispatch] = (0, import_react20.useReducer)(usageDashboardReducer, void 0, initialUsageDashboardState);
  const [clearTarget, setClearTarget] = (0, import_react20.useState)(void 0);
  const [clearConfirm, setClearConfirm] = (0, import_react20.useState)(void 0);
  const aliveRef = (0, import_react20.useRef)(true);
  const lastRefreshKey = (0, import_react20.useRef)(refreshKey);
  (0, import_react20.useEffect)(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
    };
  }, []);
  (0, import_react20.useEffect)(() => {
    if (refreshKey !== lastRefreshKey.current) {
      lastRefreshKey.current = refreshKey;
      dispatch({ type: "refresh" });
    }
  }, [refreshKey]);
  (0, import_react20.useEffect)(() => {
    if (rpc === void 0)
      return;
    let active = true;
    void callSubscriptionsAuth(rpc, "usageDashboard", {
      provider: state.request.provider,
      account: state.request.account,
      range: state.request.range
    }).then((response) => {
      if (active)
        dispatch({ type: "loaded", response });
    }).catch((error) => {
      if (active)
        dispatch({ type: "failed", message: messageOf3(error) });
    });
    return () => {
      active = false;
    };
  }, [rpc, state.load, state.request.provider, state.request.account, state.request.range]);
  async function runClear() {
    if (rpc === void 0 || clearTarget === void 0 || clearConfirm?.phase === "clearing")
      return;
    setClearConfirm(clearConfirmReducer(clearConfirm ?? CLEAR_CONFIRM_OPEN, { type: "confirm" }));
    try {
      const result = await callSubscriptionsAuth(rpc, "clearUsageHistory", {
        provider: clearTarget,
        confirm: true
      });
      if (!aliveRef.current)
        return;
      setClearConfirm(void 0);
      setClearTarget(void 0);
      dispatch({ type: "cleared", clearErrors: result.errors });
    } catch (error) {
      if (!aliveRef.current)
        return;
      setClearConfirm((current) => clearConfirmReducer(current ?? CLEAR_CONFIRM_OPEN, { type: "failed", message: messageOf3(error) }));
      dispatch({ type: "refresh" });
    }
  }
  if (rpc === void 0) {
    return (0, import_jsx_runtime21.jsxs)("div", { className: embedded ? "dsh-usage-dashboard dsh-usage-dashboard-embedded" : "dsh-usage-dashboard", children: [!embedded && (0, import_jsx_runtime21.jsx)("style", { children: usageDashboardCss }), (0, import_jsx_runtime21.jsx)("div", { className: "dsh-usage-container", children: (0, import_jsx_runtime21.jsx)("div", { className: "dsh-usage-empty", children: (0, import_jsx_runtime21.jsx)("p", { className: "dsh-usage-empty-desc", children: t("usageDashboardUnavailable") }) }) })] });
  }
  return (0, import_jsx_runtime21.jsxs)(import_jsx_runtime21.Fragment, { children: [(0, import_jsx_runtime21.jsx)(UsageDashboardView, { state, t, embedded, onAction: dispatch, onOpenClear: () => {
    setClearTarget(state.request.provider);
    setClearConfirm(CLEAR_CONFIRM_OPEN);
  } }), clearConfirm !== void 0 && clearTarget !== void 0 && state.response !== void 0 && (0, import_jsx_runtime21.jsx)(ClearUsageHistoryDialog, { target: clearTarget, clearInfo: state.response.clearInfo, state: clearConfirm, t, onTargetChange: setClearTarget, onCancel: () => {
    setClearConfirm(void 0);
    setClearTarget(void 0);
  }, onConfirm: () => {
    void runClear();
  } })] });
}

// vendor/subscriptions/lib/client/SubscriptionsPage.js
function fallbackTranslate7(key, params) {
  let text = en[key];
  for (const [name, value] of Object.entries(params ?? {})) {
    text = text.replaceAll(`{${name}}`, String(value));
  }
  return text;
}
function SubscriptionsPage(props) {
  const { rpc, initialPreferencesOpen = false, initialTab = "usage" } = props;
  const t = props.t ?? fallbackTranslate7;
  const [activeTab, setActiveTab] = (0, import_react21.useState)(initialTab === "accounts" ? "accounts" : "usage");
  const [preferencesOpen, setPreferencesOpen] = (0, import_react21.useState)(Boolean(initialPreferencesOpen));
  const [usageRefreshKey, setUsageRefreshKey] = (0, import_react21.useState)(0);
  const preferencesId = (0, import_react21.useId)();
  const tabsPrefix = (0, import_react21.useId)();
  const tabRefs = (0, import_react21.useRef)({});
  const usageTabId = `${tabsPrefix}-tab-usage`;
  const usagePanelId = `${tabsPrefix}-panel-usage`;
  const accountsTabId = `${tabsPrefix}-tab-accounts`;
  const accountsPanelId = `${tabsPrefix}-panel-accounts`;
  const pageTabs = [
    { key: "usage", label: t("pageTabUsage"), tabId: usageTabId, panelId: usagePanelId },
    { key: "accounts", label: t("pageTabAccounts"), tabId: accountsTabId, panelId: accountsPanelId }
  ];
  const handleAccountsChange = (0, import_react21.useCallback)(() => {
    setUsageRefreshKey((k) => k + 1);
  }, []);
  const closePreferences = (0, import_react21.useCallback)(() => {
    setPreferencesOpen(false);
  }, []);
  const handleTabKeyDown = (0, import_react21.useCallback)((event, index) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      setActiveTab(pageTabs[index].key);
      return;
    }
    let next = index;
    if (event.key === "ArrowRight")
      next = (index + 1) % pageTabs.length;
    else if (event.key === "ArrowLeft")
      next = (index + pageTabs.length - 1) % pageTabs.length;
    else if (event.key === "Home")
      next = 0;
    else if (event.key === "End")
      next = pageTabs.length - 1;
    else
      return;
    event.preventDefault();
    const nextKey = pageTabs[next].key;
    setActiveTab(nextKey);
    tabRefs.current[nextKey]?.focus?.();
  }, [pageTabs]);
  return (0, import_jsx_runtime22.jsxs)("div", { className: "dsh-subscriptions-page", children: [(0, import_jsx_runtime22.jsx)("style", { children: usageDashboardCss }), (0, import_jsx_runtime22.jsxs)("div", { className: "dsh-subscriptions-page-inner", children: [(0, import_jsx_runtime22.jsxs)("header", { className: "dsh-subscriptions-page-topbar", children: [(0, import_jsx_runtime22.jsxs)("div", { className: "dsh-subscriptions-page-brand", children: [(0, import_jsx_runtime22.jsx)(SubscriptionNavIcon, { size: 18, active: true }), (0, import_jsx_runtime22.jsx)("span", { children: t("nav") })] }), (0, import_jsx_runtime22.jsx)("div", { className: "dsh-subscriptions-page-tabs", role: "tablist", "aria-label": t("pageTabsLabel"), children: pageTabs.map((tab, index) => (0, import_jsx_runtime22.jsx)("button", { type: "button", role: "tab", id: tab.tabId, "data-subscriptions-tab": tab.key, className: "dsh-subscriptions-page-tab", "aria-selected": activeTab === tab.key, "aria-controls": tab.panelId, tabIndex: activeTab === tab.key ? 0 : -1, ref: (node) => {
    if (node)
      tabRefs.current[tab.key] = node;
    else
      delete tabRefs.current[tab.key];
  }, onClick: () => setActiveTab(tab.key), onKeyDown: (event) => handleTabKeyDown(event, index), children: tab.label }, tab.key)) }), (0, import_jsx_runtime22.jsx)("div", { className: "dsh-subscriptions-page-actions", children: (0, import_jsx_runtime22.jsx)("button", { type: "button", className: "dsh-subscriptions-prefs-toggle", "aria-expanded": preferencesOpen, "aria-controls": preferencesId, "aria-label": t("preferencesToggle"), title: t("preferencesToggle"), onClick: () => setPreferencesOpen((open) => !open), children: (0, import_jsx_runtime22.jsx)(ProviderActionIcon, { icon: "manage" }) }) })] }), (0, import_jsx_runtime22.jsx)(SubscriptionsSection, { modelDeck: props.modelDeck, agy: props.agy, codebuddy: props.codebuddy, accountExtras: props.accountExtras, ...rpc === void 0 ? {} : { rpc }, t, embedded: true, preferencesOpen, preferencesId, onClosePreferences: closePreferences, onAccountsChange: handleAccountsChange, accountsTabId, accountsPanelId, accountsHidden: activeTab !== "accounts" }), (0, import_jsx_runtime22.jsxs)("div", { id: usagePanelId, role: "tabpanel", "aria-labelledby": usageTabId, "data-subscriptions-tabpanel": "usage", className: "dsh-subscriptions-usage-panel", hidden: activeTab !== "usage", children: [props.usageExtras, (0, import_jsx_runtime22.jsx)(UsageDashboard, { ...rpc === void 0 ? {} : { rpc }, t, embedded: true, refreshKey: usageRefreshKey })] })] })] });
}

// vendor/subscriptions/lib/client/index.js
var NS = "settings.subscriptions";
var SUBSCRIPTIONS_PANEL_ID = "subscriptions";
function panelNavigation(ctx) {
  return ctx.get("layout");
}
var inject = ["slots", "connection", "locale"];
function apply(ctx) {
  ctx.effect(() => ctx.locale.register(NS, { zh, en }), "dsh-plugin-subscriptions: copy dictionaries");
  const connection = ctx.get("connection");
  const t = ctx.locale.bind(NS);
  const pageInjected = () => ({ rpc: connection.rpc, t, modelDeck: ctx.get("modelDeck") });
  ctx.slots.inject("main", () => ctx.slots.register({
    name: "main",
    key: SUBSCRIPTIONS_PANEL_ID,
    inject: pageInjected
  }, SubscriptionsPage));
  ctx.slots.inject("sidebar.panellist", () => ctx.slots.register({
    name: "sidebar.panellist",
    id: SUBSCRIPTIONS_PANEL_ID,
    order: 20,
    label: () => t("nav")
  }, SubscriptionNavIcon));
  const toolviewInjected = () => ({ load: createImageLoader(connection.rpc) });
  ctx.slots.inject("tool.call.toolview", () => ctx.slots.register({
    name: "tool.call.toolview",
    key: "image_generate",
    locale: NS,
    inject: toolviewInjected
  }, ImageGenerateToolview));
  const videoToolviewInjected = () => ({ loadVideo: createVideoLoader(connection.rpc) });
  ctx.slots.inject("tool.call.toolview", () => ctx.slots.register({
    name: "tool.call.toolview",
    key: "video_generate",
    locale: NS,
    inject: videoToolviewInjected
  }, VideoGenerateToolview));
  const models = () => ctx.get("modelDirectories");
  ctx.slots.inject("conversation.input.right", () => ctx.slots.register({
    name: "conversation.input.right",
    id: "codex-speed",
    order: 0,
    locale: NS,
    inject: (sessionId) => ({
      loadSpeed: createSpeedLoader(connection, models, sessionId),
      setSpeed: createSpeedSetter(connection, sessionId, models)
    })
  }, SpeedSelect));
  ctx.slots.inject("conversation.composer.dock", () => ctx.slots.register({
    name: "conversation.composer.dock",
    id: "subscription-usage",
    order: 10,
    locale: NS,
    inject: (sessionId) => ({
      rpc: connection.rpc,
      currentModel: createCurrentModelReader(models, sessionId),
      openSubscriptions: panelNavigation(ctx) === void 0 ? void 0 : () => {
        panelNavigation(ctx)?.selectPanel(SUBSCRIPTIONS_PANEL_ID);
      }
    })
  }, SubscriptionUsageBadge));
  ctx.inject(["commandUi"], (scope) => {
    const command = scope.get("commandUi");
    scope.effect(() => command.register({
      name: "fast",
      // dsh 0.1.5-alpha made `description` a locale resolver evaluated per
      // candidate pass (commit 5d9603b76, "feat(web): localize slash command
      // descriptions"); earlier lines read the value as a plain string. The
      // bare string threw `contribution.description is not a function` inside
      // the registry's candidate pass on 0.1.5, aborting the whole `/` source
      // and hiding every host command — /plan, /model, /goal, ... — not just
      // /fast. Older lines render a function child as empty copy, no crash.
      description: fastCommandDescription(() => t("commandFast")),
      available: () => true,
      ui: {
        kind: "popupSelect",
        options: async (session) => {
          const state = await createSpeedLoader(connection, models, session.sessionId)();
          if (!state.visible)
            throw new Error(t("commandFastUnavailable"));
          return [
            { id: "standard", label: t("speedStandard"), detail: t("speedStandardDescription") },
            { id: "fast", label: t("speedFast"), detail: t("speedFastDescription") }
          ].map((option) => ({ ...option, active: option.id === state.tier }));
        },
        onSelect: async (option, session) => {
          await createSpeedSetter(connection, session.sessionId, models)(option.id);
        }
      }
    }), "dsh-plugin-subscriptions: /fast contribution");
  });
}

return module.exports; };
const module = {exports:{}};
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// ui/main.jsx
var main_exports = {};
__export(main_exports, {
  default: () => main_default
});
module.exports = __toCommonJS(main_exports);

// ui/Agy.jsx
var import_react8 = __toESM(require("react"), 1);

// host/agy-models.js
var order = ["none", "minimal", "low", "medium", "high", "xhigh", "max"];
function groupModels(rows) {
  const routes = new Map(rows.map((row) => [row.id, row]));
  const groups2 = /* @__PURE__ */ new Map();
  for (const row of routes.values()) {
    const match = /^(.+)[-_](none|minimal|low|medium|high|xhigh|max)$/i.exec(row.id);
    const title = /^(.+?) (?:\(([^()]+)\)|([a-z]+))$/i.exec(row.label);
    const effort = match?.[2].toLowerCase();
    if (!match || !title || (title[2] ?? title[3]).toLowerCase() !== effort || routes.has(match[1])) {
      groups2.set(row.id, row);
      continue;
    }
    const id = match[1], label = title[1];
    const group = groups2.get(id) ?? { id, label, variants: /* @__PURE__ */ new Map() };
    if (group.label !== label || group.variants.has(effort)) {
      groups2.set(row.id, row);
      continue;
    }
    group.variants.set(effort, row.id);
    groups2.set(id, group);
  }
  const models = [];
  for (const group of groups2.values()) {
    const { id, label, variants } = group;
    if (!variants) {
      routes.set(id, { ...group, reasoning: { defaultEffort: "medium", efforts: [{ id: "medium", name: "medium" }] } });
      models.push(group);
      continue;
    }
    const efforts = order.filter((e) => variants.has(e));
    const defaultEffort = variants.has("medium") ? "medium" : efforts[0];
    routes.set(id, { ...group, reasoning: { defaultEffort, efforts: efforts.map((id2) => ({ id: id2, name: id2 })) } });
    models.push({ id, label, efforts });
  }
  return { models, routes };
}
function exactModel(route, effort) {
  if (!route?.variants) return effort === void 0 || effort === "medium" ? route?.id : void 0;
  return route.variants.get(effort === void 0 ? route.reasoning.defaultEffort : effort);
}

// ui/agy-selection.js
function restoreSelection(data, read = (key) => localStorage.getItem(key)) {
  const models = data?.models ?? [];
  if (!data?.legacyOff) return models;
  try {
    const saved = JSON.parse(read("model-deck.agy.visible:" + (data.email?.trim() ?? "")));
    if (Array.isArray(saved) && models.some((m) => saved.includes(m.id))) {
      return models.map((m) => ({ ...m, hidden: !saved.includes(m.id) }));
    }
  } catch {
  }
  return models;
}
function nativeSelection(models, rows = []) {
  const { routes } = groupModels(rows);
  const selected = /* @__PURE__ */ new Set();
  for (const { id, hidden } of models) {
    if (hidden) continue;
    const route = routes.get(id);
    if (!route) continue;
    for (const native of route.variants?.values() ?? [id]) selected.add(native);
  }
  return rows.filter((row) => selected.has(row.id)).map(({ id, label }) => ({ id, label }));
}
var pages = /* @__PURE__ */ new WeakMap();
function recentPage(rpc) {
  const entry = pages.get(rpc);
  if (entry && Date.now() < entry.until) return entry;
  pages.delete(rpc);
}
function rememberPage(rpc, data) {
  const old = recentPage(rpc);
  if (!catalogReady(data)) return pages.delete(rpc);
  const oar = old?.data.email === data.email && old.oarUntil > Date.now() ? old.oar : void 0;
  pages.set(rpc, { data, until: Date.now() + 3e4, oar, oarUntil: old?.oarUntil });
}
function catalogReady(data) {
  if (!data?.email?.trim() || data.unverified || data.scanning || data.stale && !data.catalogConfirmed || data.identityChanged || data.signedOut || data.available === false || data.reason === "identity_unknown" || data.login === "未登录" || data.reason === "未登录") return false;
  const { models, oarModels } = data;
  if (!models?.length || !oarModels?.length) return false;
  const expected = new Set(groupModels(oarModels).models.map((m) => m.id));
  return expected.size === models.length && models.every((m) => expected.delete(m.id));
}

// ui/AgyOar.jsx
var import_react2 = __toESM(require("react"), 1);

// ui/agy-oar.js
function oarChoices(rows) {
  const { models, routes } = groupModels(rows);
  return models.flatMap(({ id, label, efforts }) => {
    const route = routes.get(id);
    const levels = efforts ?? [];
    if (efforts && !levels.length) return [];
    const initial = levels.includes("medium") ? "medium" : levels[0];
    return [{
      id,
      label,
      levels,
      initial: exactModel(route, initial),
      variants: new Map(levels.map((level) => [level, exactModel(route, level)]))
    }];
  });
}
function selection(choices, model) {
  for (const choice of choices) {
    if (choice.initial === model && !choice.levels.length) return { choice, level: null };
    for (const [level, id] of choice.variants) {
      if (id === model) return { choice, level };
    }
  }
  return {};
}
function saveArgs(base, draft, models, choices = oarChoices(models)) {
  const { model } = draft;
  const effort = null;
  if (base.state !== "ready" || !selection(choices, model).choice) return null;
  if (draft.effort != null && !base.efforts.includes(draft.effort)) return null;
  if (model === base.model && effort === base.effort) return null;
  return { model, effort, expectedModel: base.model, expectedEffort: base.effort };
}
async function requestOar(rpc, args, signal) {
  try {
    const result = await rpc.call("/model-deck-oar", args ? "save" : "status", args ?? {}, signal);
    if (result?.ok && Array.isArray(result.value?.efforts)) return { base: result.value };
    return { error: result?.error?.code || "failed" };
  } catch {
    return { error: "failed" };
  }
}

// vendor/subscriptions/lib/client/provider-visibility.js
var import_jsx_runtime = require("react/jsx-runtime");
var import_react = require("react");
var styles = {
  row: {
    display: "flex",
    flexDirection: "column",
    gap: 4,
    marginTop: 2,
    paddingTop: 6,
    borderTop: "0.5px solid var(--dsw-alias-border-l2)"
  },
  bar: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: "4px 10px",
    minWidth: 0
  },
  label: { fontSize: 12, lineHeight: "18px", fontWeight: 500, color: "var(--dsw-alias-label-secondary)", minWidth: 0, overflowWrap: "anywhere" },
  switch: {
    flexShrink: 0,
    border: "0.5px solid var(--dsw-alias-border-l2)",
    borderRadius: 999,
    padding: "2px 10px",
    minHeight: 24,
    font: "inherit",
    fontSize: 12,
    lineHeight: "18px",
    cursor: "pointer",
    background: "transparent",
    color: "var(--dsw-alias-label-primary)"
  },
  switchOn: { border: "0.5px solid var(--dsw-alias-border-selected, var(--dsw-alias-state-business-primary))" },
  error: {
    margin: 0,
    fontSize: 12,
    lineHeight: "18px",
    color: "var(--dsw-alias-state-error-primary)"
  }
};

// ui/AgyOar.jsx
var agyRowStyles = {
  row: styles.row,
  bar: { ...styles.bar, justifyContent: "flex-start" },
  label: { ...styles.label, flex: "0 0 96px", width: 96, maxWidth: "100%" },
  hint: {
    fontSize: 12,
    lineHeight: "18px",
    color: "var(--dsw-alias-label-secondary)",
    minWidth: 0,
    overflowWrap: "anywhere",
    flex: "1 1 200px"
  },
  note: {
    fontSize: 12,
    lineHeight: "18px",
    color: "var(--dsw-alias-label-secondary)",
    minWidth: 0,
    overflowWrap: "anywhere"
  },
  select: (width) => ({ ...styles.switch, width, maxWidth: "100%", minWidth: 0 })
};
function agyOarReason(state, en2) {
  const text2 = (zh, english) => en2 ? english : zh;
  const reasons = {
    missing: text2("未配置 OAR 子智能体或 subagent_oar 工具。", "OAR subagent or subagent_oar tool is not configured."),
    disabled: text2("subagent-oar 插件已停用。", "The subagent-oar plugin is disabled."),
    unsupported: text2("subagent-oar 或 Antigravity 运行时版本不受支持。", "The subagent-oar or Antigravity runtime is unsupported."),
    ambiguous: text2("检测到多个 Antigravity 运行时配置，无法确定使用哪一个。", "Multiple Antigravity runtimes are configured."),
    unavailable: text2("OAR 当前不可用，请检查 DSH 连接与配置权限。", "OAR is unavailable. Check the DSH connection and permissions.")
  };
  return reasons[state] ?? reasons.unavailable;
}
function AgyOar({ rpc, models, en: en2, loading, failed, email, cache: cache2, note }) {
  const styles4 = styles;
  const text2 = (zh, english) => en2 ? english : zh;
  function initial() {
    const entry = cache2?.(rpc);
    const base2 = entry?.data.email === email && entry?.oarUntil > Date.now() && entry.oar;
    return base2 ? { base: base2, draft: base2 } : { busy: true };
  }
  const [form, set] = import_react2.default.useState(initial);
  const { base, draft, busy, error, saved } = form;
  const active = import_react2.default.useRef();
  async function run(args2, silent = false) {
    if (active.current) {
      if (!active.current.silent || silent) return;
      active.current.abort();
    }
    const controller = new AbortController();
    controller.silent = silent;
    active.current = controller;
    if (!silent) set((old) => ({ ...old, busy: true, saved: false }));
    const result = await requestOar(rpc, args2, controller.signal);
    if (controller.signal.aborted) return;
    active.current = null;
    const entry = cache2?.(rpc);
    if (entry && entry.data.email === email) {
      entry.oar = result.base?.state === "ready" ? result.base : void 0;
      entry.oarUntil = Date.now() + 3e4;
    }
    if (silent && !result.base) return set((old) => ({ ...old, busy: false, error: "read" }));
    if (result.base) set({ base: result.base, draft: result.base, saved: !!args2 });
    else set((old) => ({ ...old, busy: false, error: old.error === "conflict" ? old.error : result.error }));
  }
  import_react2.default.useEffect(() => {
    const fresh = initial();
    set(fresh);
    run(void 0, !!fresh.base);
    return () => {
      active.current?.abort();
      active.current = null;
    };
  }, [rpc]);
  import_react2.default.useEffect(() => {
    if (loading || failed || error || note || base?.state !== "ready") return;
    const entry = cache2?.(rpc);
    if (entry && entry.data.email === email && !entry.oar) {
      entry.oar = base;
      entry.oarUntil = Date.now() + 3e4;
    }
  }, [rpc, cache2, email, loading, failed, error, note, base]);
  const title = text2("子智能体模型", "Subagent model");
  const retry = /* @__PURE__ */ import_react2.default.createElement("button", { type: "button", style: styles4.switch, disabled: busy, onClick: () => run() }, base?.state === "ready" ? text2("放弃修改并重新读取", "Discard edits and reload") : text2("重试", "Retry"));
  if (!base && busy) return /* @__PURE__ */ import_react2.default.createElement("div", { "data-agy-oar": "", style: agyRowStyles.row }, /* @__PURE__ */ import_react2.default.createElement("div", { style: agyRowStyles.bar }, /* @__PURE__ */ import_react2.default.createElement("span", { style: agyRowStyles.label }, title), /* @__PURE__ */ import_react2.default.createElement("span", { role: "status", style: agyRowStyles.hint }, "…")));
  if (!base && error) return /* @__PURE__ */ import_react2.default.createElement("div", { "data-agy-oar": "", style: agyRowStyles.row }, /* @__PURE__ */ import_react2.default.createElement("div", { style: agyRowStyles.bar }, /* @__PURE__ */ import_react2.default.createElement("span", { style: agyRowStyles.label }, title), /* @__PURE__ */ import_react2.default.createElement("span", { role: "alert", style: agyRowStyles.note }, text2("未能读取子智能体配置。", "Could not load subagent settings.")), retry));
  if (base?.state !== "ready") {
    const help = {
      missing: text2("请先为当前 DSH 配置启用 OAR 子智能体和 subagent_oar 工具。", "Add and enable subagent-oar in Plugins."),
      disabled: text2("在插件管理中启用 subagent-oar。", "Enable subagent-oar in Plugins."),
      unsupported: text2("检查 subagent-oar 版本和 Antigravity 运行时配置。", "Check the subagent-oar version and Antigravity runtime configuration."),
      ambiguous: text2("检查重复配置，仅保留一个有效的 Antigravity 运行时。", "Check duplicates and keep one active Antigravity runtime."),
      unavailable: text2("请检查 DSH 连接和 OAR 配置权限。", "Check the DSH connection and OAR configuration permissions.")
    };
    return /* @__PURE__ */ import_react2.default.createElement("div", { "data-agy-oar": "", style: agyRowStyles.row }, /* @__PURE__ */ import_react2.default.createElement("div", { style: agyRowStyles.bar }, /* @__PURE__ */ import_react2.default.createElement("span", { style: agyRowStyles.label }, title), /* @__PURE__ */ import_react2.default.createElement("span", { "data-agy-oar-reason": "", style: agyRowStyles.note }, agyOarReason(base?.state, en2)), /* @__PURE__ */ import_react2.default.createElement("details", { style: { minWidth: 0, flex: "1 1 220px" } }, /* @__PURE__ */ import_react2.default.createElement("summary", { style: { cursor: "pointer", fontSize: 12, lineHeight: "18px", color: "var(--dsw-alias-label-secondary)" } }, text2("OAR 不可用，如何启用？", "OAR unavailable. How to enable?")), /* @__PURE__ */ import_react2.default.createElement("div", { style: agyRowStyles.note }, help[base?.state] ?? text2("请检查 DSH 连接和 OAR 配置权限。", "Check the DSH connection and OAR configuration permissions."), text2("将工具的 antigravity 映射到对应的 OAR 提供方后重试。无需开启主会话接入。", "Verify Antigravity is configured, then retry."))), retry));
  }
  const choices = oarChoices(models);
  const { choice, level } = selection(choices, draft.model);
  const args = saveArgs(base, { model: draft.model, effort: null }, models, choices);
  const locked = !!note || busy || loading || failed || error === "conflict" || !choices.length;
  const change = (model) => {
    active.current?.abort();
    active.current = null;
    set({ base, draft: { model, effort: null } });
  };
  return /* @__PURE__ */ import_react2.default.createElement("div", { "data-agy-oar": "", style: agyRowStyles.row }, /* @__PURE__ */ import_react2.default.createElement("div", { style: agyRowStyles.bar }, /* @__PURE__ */ import_react2.default.createElement("span", { style: agyRowStyles.label }, title), /* @__PURE__ */ import_react2.default.createElement(
    "select",
    {
      "aria-label": title,
      style: agyRowStyles.select(240),
      disabled: locked,
      value: choice?.id ?? "",
      onChange: (e) => change(choices.find((m) => m.id === e.target.value).initial)
    },
    !choice && /* @__PURE__ */ import_react2.default.createElement("option", { disabled: true, value: "" }, text2("请选择模型", "Choose a model")),
    choices.map((m) => /* @__PURE__ */ import_react2.default.createElement("option", { key: m.id, value: m.id }, m.label || m.id))
  ), /* @__PURE__ */ import_react2.default.createElement(
    "select",
    {
      "aria-label": text2("强度", "Effort"),
      style: agyRowStyles.select(96),
      disabled: locked || !level,
      value: level ?? "",
      onChange: (e) => change(choice.variants.get(e.target.value))
    },
    !level && /* @__PURE__ */ import_react2.default.createElement("option", { value: "" }, text2("默认", "Default")),
    choice?.levels.map((e) => /* @__PURE__ */ import_react2.default.createElement("option", { key: e }, e))
  ), /* @__PURE__ */ import_react2.default.createElement("button", { type: "button", disabled: locked || !args, onClick: () => run(args), style: styles4.switch }, busy ? "…" : text2("保存", "Save"))), loading ? /* @__PURE__ */ import_react2.default.createElement("small", { style: agyRowStyles.note }, text2("正在读取可用模型…", "Loading available models…")) : failed ? null : note ? /* @__PURE__ */ import_react2.default.createElement("small", { style: agyRowStyles.note }, note) : !choices.length ? /* @__PURE__ */ import_react2.default.createElement("small", { style: agyRowStyles.note }, text2("请先在「管理」中勾选模型。", "Select models in Manage first.")) : !choice && base.model && /* @__PURE__ */ import_react2.default.createElement("small", { style: agyRowStyles.note }, text2("已保存的模型不在候选中，配置未改变。", "Saved model excluded. Your configuration is unchanged.")), saved && /* @__PURE__ */ import_react2.default.createElement("small", { role: "status", style: agyRowStyles.note }, text2("已保存", "Saved")), error && /* @__PURE__ */ import_react2.default.createElement("div", { role: "alert", style: styles4.error }, error === "read" ? text2("未能同步子智能体配置，请重新读取。", "Could not sync subagent settings. Reload to retry.") : error === "conflict" ? text2("配置已被修改，请重新读取后再选择。", "Configuration changed. Reload before editing.") : error === "invalid" ? text2("请选择有效的模型和强度。", "Choose a valid model and effort.") : text2("无法确认保存结果，请重试或重新读取。", "Save not confirmed. Retry or reload."), " ", retry));
}

// vendor/subscriptions/lib/client/ProviderAccountManager.js
var import_jsx_runtime8 = require("react/jsx-runtime");
var import_react7 = require("react");

// vendor/subscriptions/lib/client/usage-cache.js
var caches = /* @__PURE__ */ new WeakMap();
function cache(rpc) {
  let value = caches.get(rpc);
  if (!value) {
    value = { values: /* @__PURE__ */ new Map(), listeners: /* @__PURE__ */ new Set() };
    caches.set(rpc, value);
  }
  return value;
}
function readUsageCache(rpc, key) {
  return cache(rpc).values.get(key);
}
function publishUsage(rpc, key, usage) {
  const state = cache(rpc);
  state.values.set(key, usage);
  for (const listener of state.listeners)
    listener(key, usage);
}
function failUsage(rpc, key) {
  const previous = readUsageCache(rpc, key);
  if (previous)
    publishUsage(rpc, key, { ...previous, stale: true, refreshFailed: true });
}
function retainUsageAccounts(rpc, live) {
  for (const key of cache(rpc).values.keys())
    if (!live.has(key))
      cache(rpc).values.delete(key);
}

// vendor/subscriptions/lib/client/subscriptions-rpc.js
var SUBSCRIPTIONS_AUTH_CHANNEL = "/api";
var SUBSCRIPTIONS_AUTH_PREFIX = "subscriptions-auth.";
var SubscriptionsAuthError = class extends Error {
};
async function callSubscriptionsAuth(rpc, endpoint, payload) {
  const request = payload;
  const usageKey = endpoint === "usage" && request?.provider && request.account ? `${request.provider}:${request.account}` : void 0;
  let result;
  try {
    result = await rpc.call(SUBSCRIPTIONS_AUTH_CHANNEL, `${SUBSCRIPTIONS_AUTH_PREFIX}${endpoint}`, payload);
  } catch (error) {
    if (usageKey)
      failUsage(rpc, usageKey);
    throw new SubscriptionsAuthError(error instanceof Error ? error.message : String(error));
  }
  if (!result.ok) {
    if (usageKey)
      failUsage(rpc, usageKey);
    throw new SubscriptionsAuthError(result.error.message);
  }
  let value = result.value;
  if (usageKey) {
    value = { ...value, receivedAt: Date.now() };
    publishUsage(rpc, usageKey, value);
  }
  if (endpoint === "status") {
    const status = result.value;
    retainUsageAccounts(rpc, new Set(Object.entries(status.providers).flatMap(([provider, state]) => state.accounts.map((account) => `${provider}:${account.key}`))));
  }
  return value;
}

// vendor/subscriptions/lib/client/ProviderModelEditor.js
var import_jsx_runtime5 = require("react/jsx-runtime");
var import_react4 = require("react");

// vendor/subscriptions/lib/client/model-filter.js
function modelListState(total, matched) {
  if (total === 0)
    return "provider-empty";
  return matched === 0 ? "filter-empty" : "rows";
}
function savedModelIds(visibleModels, displayNames, subagentSpeeds = void 0) {
  return [.../* @__PURE__ */ new Set([...visibleModels ?? [], ...Object.keys(displayNames ?? {}), ...Object.keys(subagentSpeeds ?? {})])];
}
function modelEditorNotice(accounts) {
  if (accounts.length === 0)
    return "noAccount";
  return accounts.every((account) => account.unavailable === true) ? "discoveryFailed" : "noModels";
}
var NOTICE_KEYS = {
  noAccount: "modelDefaultsNoAccount",
  discoveryFailed: "modelDefaultsDiscoveryFailed",
  noModels: "modelDefaultsNoModels"
};
function modelEditorState(input) {
  return {
    listState: modelListState(input.discovered + input.saved, input.matched),
    noticeKey: NOTICE_KEYS[modelEditorNotice(input.accounts)]
  };
}
function formatWindowLabel(tokens) {
  if (tokens === void 0)
    return "";
  if (tokens >= 1e6 && tokens % 1e6 === 0)
    return `${tokens / 1e6}M`;
  if (tokens >= 1e3 && tokens % 1e3 === 0)
    return `${tokens / 1e3}K`;
  return String(tokens);
}
function contextWindowTiers(model) {
  return (model.contextWindowOptions ?? []).filter((tier) => tier !== model.defaultContextWindow);
}
function contextWindowChoice(saved, model) {
  const tiers = contextWindowTiers(model);
  const trimmed = saved.trim();
  const savedValue = trimmed === "" ? void 0 : Number(trimmed);
  if (savedValue === void 0 || !Number.isSafeInteger(savedValue) || savedValue <= 0)
    return { value: "", tiers };
  if (savedValue === model.defaultContextWindow)
    return { value: "", tiers };
  if (tiers.includes(savedValue))
    return { value: String(savedValue), tiers };
  return { value: String(savedValue), tiers, unavailable: savedValue };
}
function pruneDefaultContextOverrides(windows, models) {
  const defaults = new Map(models.map((model) => [model.id, model.defaultContextWindow]));
  const kept = /* @__PURE__ */ Object.create(null);
  for (const [model, value] of Object.entries(windows)) {
    if (defaults.get(model) === value)
      continue;
    kept[model] = value;
  }
  return kept;
}

// vendor/subscriptions/lib/client/SettingHelp.js
var import_jsx_runtime2 = require("react/jsx-runtime");

// ui/primitives.jsx
var import_react3 = __toESM(require("react"), 1);
var import_react_dom = require("react-dom");
function useDismissOnOutsidePointer(anchor, open, setOpen, panel) {
  import_react3.default.useEffect(() => {
    if (!open) return;
    function outside(event) {
      if (!anchor.current?.contains(event.target) && !panel?.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener("pointerdown", outside, true);
    return () => document.removeEventListener("pointerdown", outside, true);
  }, [anchor, open, setOpen, panel]);
}
function Tooltip({ label, children, maxWidth = 340, portal = true }) {
  const id = import_react3.default.useId();
  const anchor = import_react3.default.useRef(null);
  const tip = import_react3.default.useRef(null);
  const [open, setOpen] = import_react3.default.useState(false);
  useDismissOnOutsidePointer(anchor, open, setOpen, tip);
  import_react3.default.useLayoutEffect(() => {
    if (!open) return;
    function position() {
      const box = anchor.current.getBoundingClientRect();
      const { width, height } = tip.current.getBoundingClientRect();
      const x = Math.max(8, Math.min(box.left + (box.width - width) / 2, window.innerWidth - width - 8));
      const y = box.bottom + 6 + height > window.innerHeight ? box.top - height - 6 : box.bottom + 6;
      tip.current.style.left = `${x}px`;
      tip.current.style.top = `${Math.max(8, y)}px`;
    }
    function escape(e) {
      if (e.key === "Escape") setOpen(false);
    }
    position();
    window.addEventListener("resize", position);
    window.addEventListener("scroll", position, true);
    document.addEventListener("keydown", escape);
    return () => {
      window.removeEventListener("resize", position);
      window.removeEventListener("scroll", position, true);
      document.removeEventListener("keydown", escape);
    };
  }, [open, label]);
  const help = open && /* @__PURE__ */ import_react3.default.createElement("span", { ref: tip, id, role: "tooltip", style: {
    position: "fixed",
    zIndex: 1e4,
    maxWidth: `min(${maxWidth}px, 100vw - 16px)`,
    boxSizing: "border-box",
    padding: "8px 12px",
    fontSize: 13,
    lineHeight: 1.5,
    overflowWrap: "anywhere",
    pointerEvents: "none",
    background: "var(--dsw-alias-bg-base)",
    color: "var(--dsw-alias-label-primary)",
    border: "1px solid var(--dsw-alias-border-l2)",
    borderRadius: 8
  } }, label);
  return /* @__PURE__ */ import_react3.default.createElement(import_react3.default.Fragment, null, import_react3.default.cloneElement(children, {
    ref: anchor,
    "aria-describedby": open ? id : void 0,
    onFocus: () => setOpen(true),
    onBlur: () => setOpen(false),
    onMouseEnter: () => setOpen(true),
    onMouseLeave: () => setOpen(false),
    onClick: () => setOpen(true)
  }), portal && open ? (0, import_react_dom.createPortal)(help, document.body) : help);
}

// vendor/subscriptions/lib/client/SettingHelp.js
function SettingHelp({ title, hint, t, portal = true }) {
  return (0, import_jsx_runtime2.jsx)(Tooltip, { label: hint, side: "bottom", portal, openOnClick: true, maxWidth: 340, children: (0, import_jsx_runtime2.jsx)("button", { type: "button", className: "dsh-subscription-setting-help", "aria-label": t("settingsHelpLabel", { setting: title }), children: (0, import_jsx_runtime2.jsxs)("svg", { "aria-hidden": "true", width: "16", height: "16", viewBox: "0 0 16 16", fill: "none", children: [(0, import_jsx_runtime2.jsx)("circle", { cx: "8", cy: "8", r: "6.25", stroke: "currentColor", strokeWidth: "1.3" }), (0, import_jsx_runtime2.jsx)("path", { d: "M8 7v4M8 4.75v.1", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round" })] }) }) });
}

// vendor/subscriptions/lib/client/ProviderRefreshButton.js
var import_jsx_runtime4 = require("react/jsx-runtime");

// vendor/subscriptions/lib/client/ProviderActionIcon.js
var import_jsx_runtime3 = require("react/jsx-runtime");
function ProviderActionIcon({ icon }) {
  return (0, import_jsx_runtime3.jsx)("svg", { "aria-hidden": "true", width: "16", height: "16", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.7", strokeLinecap: "round", strokeLinejoin: "round", children: icon === "add" ? (0, import_jsx_runtime3.jsx)("path", { d: "M12 5v14M5 12h14" }) : icon === "refresh" ? (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [(0, import_jsx_runtime3.jsx)("path", { d: "M20 7v5h-5M4 17v-5h5" }), (0, import_jsx_runtime3.jsx)("path", { d: "M5.6 9a7 7 0 0 1 11.7-2L20 12M4 12l2.7 5a7 7 0 0 0 11.7-2" })] }) : (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [(0, import_jsx_runtime3.jsx)("path", { d: "M10 3h4l.6 2.6 1.5.9 2.6-.8 2 3.5-2 1.8v2l2 1.8-2 3.5-2.6-.8-1.5.9L14 21h-4l-.6-2.6-1.5-.9-2.6.8-2-3.5 2-1.8v-2l-2-1.8 2-3.5 2.6.8 1.5-.9z" }), (0, import_jsx_runtime3.jsx)("circle", { cx: "12", cy: "12", r: "2.7" })] }) });
}

// vendor/subscriptions/lib/client/ProviderRefreshButton.js
function ProviderRefreshButton({ label, disabled, onClick }) {
  return (0, import_jsx_runtime4.jsxs)("button", { type: "button", className: "dsh-subscription-quiet", style: { gap: 6, marginLeft: "auto" }, disabled, onClick, children: [(0, import_jsx_runtime4.jsx)(ProviderActionIcon, { icon: "refresh" }), label] });
}

// vendor/subscriptions/lib/client/ProviderModelEditor.js
var border = "0.5px solid var(--dsw-alias-border-l2, #ddd)";
var actions = { display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" };
function ToolIcon({ tool }) {
  return (0, import_jsx_runtime5.jsx)("svg", { "aria-hidden": "true", width: "16", height: "16", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.7", strokeLinecap: "round", strokeLinejoin: "round", style: { flex: "0 0 auto", marginTop: 2 }, children: tool === "image_generate" ? (0, import_jsx_runtime5.jsxs)(import_jsx_runtime5.Fragment, { children: [(0, import_jsx_runtime5.jsx)("rect", { x: "3", y: "4", width: "18", height: "16", rx: "2" }), (0, import_jsx_runtime5.jsx)("circle", { cx: "8", cy: "9", r: "1.5" }), (0, import_jsx_runtime5.jsx)("path", { d: "m4 18 5-5 3 3 3-4 5 6" })] }) : tool === "video_generate" ? (0, import_jsx_runtime5.jsxs)(import_jsx_runtime5.Fragment, { children: [(0, import_jsx_runtime5.jsx)("rect", { x: "3", y: "5", width: "13", height: "14", rx: "2" }), (0, import_jsx_runtime5.jsx)("path", { d: "m16 10 5-3v10l-5-3z" })] }) : tool === "web_search" ? (0, import_jsx_runtime5.jsxs)(import_jsx_runtime5.Fragment, { children: [(0, import_jsx_runtime5.jsx)("circle", { cx: "12", cy: "12", r: "9" }), (0, import_jsx_runtime5.jsx)("path", { d: "M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" })] }) : (0, import_jsx_runtime5.jsxs)(import_jsx_runtime5.Fragment, { children: [(0, import_jsx_runtime5.jsx)("path", { d: "M5 4 19 20M19 4 5 20" }), (0, import_jsx_runtime5.jsx)("circle", { cx: "18", cy: "18", r: "3" }), (0, import_jsx_runtime5.jsx)("path", { d: "m20.2 20.2 1.8 1.8" })] }) });
}
var ProviderModelEditor = (0, import_react4.forwardRef)(function ProviderModelEditor2({ provider, rpc, t, disabled = false, globalContextWindow, onDirtyChange, externalCatalog, externalLoading = false, managed = false, onCatalogLoaded }, ref) {
  const [catalog, setCatalog] = (0, import_react4.useState)();
  const [draft, setDraft] = (0, import_react4.useState)({});
  const [contexts, setContexts] = (0, import_react4.useState)({});
  const [efforts, setEfforts] = (0, import_react4.useState)({});
  const [query, setQuery] = (0, import_react4.useState)("");
  const [expanded, setExpanded] = (0, import_react4.useState)(() => /* @__PURE__ */ new Set());
  const [revealedInvalidModel, setRevealedInvalidModel] = (0, import_react4.useState)();
  const [editingName, setEditingName] = (0, import_react4.useState)();
  const idPrefix = (0, import_react4.useId)();
  const [busy, setBusy] = (0, import_react4.useState)(false);
  const [dirty, setDirty] = (0, import_react4.useState)(false);
  const [error, setError] = (0, import_react4.useState)("");
  const generation = (0, import_react4.useRef)(0);
  const dirtyRef = (0, import_react4.useRef)(false);
  dirtyRef.current = dirty;
  const catalogRef = (0, import_react4.useRef)(void 0);
  catalogRef.current = catalog;
  const lastExternalCatalog = (0, import_react4.useRef)(void 0);
  (0, import_react4.useEffect)(() => () => {
    generation.current++;
  }, []);
  (0, import_react4.useEffect)(() => {
    onDirtyChange?.(dirty);
  }, [dirty]);
  function reset(data) {
    setCatalog(data);
    setExpanded(/* @__PURE__ */ new Set());
    setRevealedInvalidModel(void 0);
    setDraft(data.settings);
    setEfforts(Object.fromEntries(data.models.map((model) => [model.id, model.configured ?? ""])));
    setContexts(Object.fromEntries(Object.entries(data.settings.contextWindows ?? {}).map(([id, value]) => [id, String(value)])));
    setDirty(false);
  }
  async function load(force = false) {
    const request = ++generation.current;
    setBusy(true);
    setError("");
    try {
      const data = await callSubscriptionsAuth(rpc, "providerSettings", { provider, force });
      if (generation.current === request) {
        lastExternalCatalog.current = data;
        reset(data);
        onCatalogLoaded?.(data);
      }
    } catch (error2) {
      if (generation.current === request)
        setError(String(error2 instanceof Error ? error2.message : error2));
    } finally {
      if (generation.current === request)
        setBusy(false);
    }
  }
  function edit(next) {
    setDraft(next);
    setDirty(true);
  }
  function hasGrokContextOverride(model) {
    const saved = Object.hasOwn(draft.contextWindows ?? {}, model.id) ? draft.contextWindows[model.id] : void 0;
    return saved !== void 0 && saved !== model.defaultContextWindow;
  }
  function grokContextPicker(model) {
    const choice = contextWindowChoice(contexts[model.id] ?? "", model);
    return (0, import_jsx_runtime5.jsxs)("div", { style: actions, children: [(0, import_jsx_runtime5.jsxs)("label", { style: actions, children: [t("modelsContextWindow"), (0, import_jsx_runtime5.jsxs)("select", { "aria-label": `${model.name} ${t("modelsContextWindow")}`, value: choice.value, onChange: (event) => {
      setContexts({ ...contexts, [model.id]: event.target.value });
      setDirty(true);
    }, children: [(0, import_jsx_runtime5.jsx)("option", { value: "", children: t("modelsContextFollow", { default: formatWindowLabel(model.defaultContextWindow) }) }), choice.tiers.map((tier) => (0, import_jsx_runtime5.jsx)("option", { value: String(tier), children: formatWindowLabel(tier) }, tier)), choice.unavailable !== void 0 && (0, import_jsx_runtime5.jsx)("option", { value: String(choice.unavailable), disabled: true, children: t("modelsContextUnavailableOption", { value: formatWindowLabel(choice.unavailable) }) })] })] }), (0, import_jsx_runtime5.jsx)("small", { children: t("modelsContextBounds", {
      default: formatWindowLabel(model.defaultContextWindow),
      max: formatWindowLabel(model.maxContextWindow)
    }) })] });
  }
  (0, import_react4.useEffect)(() => {
    lastExternalCatalog.current = void 0;
    if (!managed)
      void load();
  }, [provider, rpc, managed]);
  (0, import_react4.useEffect)(() => {
    if (!managed || externalCatalog === void 0 || externalCatalog === lastExternalCatalog.current)
      return;
    lastExternalCatalog.current = externalCatalog;
    if (!dirtyRef.current || catalogRef.current === void 0)
      reset(externalCatalog);
    else
      setCatalog(externalCatalog);
  }, [managed, externalCatalog]);
  (0, import_react4.useImperativeHandle)(ref, () => ({
    collect() {
      if (!catalog || !dirty)
        return { efforts: [] };
      const windows = /* @__PURE__ */ Object.create(null);
      for (const [model, text2] of Object.entries(contexts)) {
        if (!text2.trim())
          continue;
        const value = Number(text2);
        if (!/^\d+$/.test(text2.trim()) || !Number.isSafeInteger(value) || value <= 0) {
          setExpanded((previous) => new Set(previous).add(model));
          setRevealedInvalidModel(model);
          setError(t("modelsContextInvalid", { model }));
          return void 0;
        }
        windows[model] = value;
      }
      setError("");
      setRevealedInvalidModel(void 0);
      const keptWindows = provider === "grok" ? pruneDefaultContextOverrides(windows, catalog.models) : windows;
      const { accounts: _accounts, ...settings } = { ...draft, ...provider === "codex" || provider === "grok" ? { contextWindows: keptWindows } : {} };
      return {
        settings,
        efforts: catalog.models.flatMap((model) => {
          const effort = efforts[model.id] ?? "";
          return effort === (model.configured ?? "") || !model.efforts?.length ? [] : [{ model: model.id, effort }];
        })
      };
    }
  }), [catalog, dirty, draft, contexts, efforts, provider]);
  const allModels = catalog?.models ?? [];
  const known = new Set(allModels.map((model) => model.id));
  const savedIds = savedModelIds(draft.visibleModels, draft.modelDisplayNames, draft.subagentSpeeds);
  const missing = savedIds.filter((id) => !known.has(id)).map((id) => ({ id, name: id }));
  const customName = (id) => Object.hasOwn(draft.modelDisplayNames ?? {}, id) ? draft.modelDisplayNames[id] : "";
  const editName = (id, value) => {
    const names = Object.assign(/* @__PURE__ */ Object.create(null), draft.modelDisplayNames);
    if (value.trim())
      names[id] = value;
    else
      delete names[id];
    edit({ ...draft, modelDisplayNames: names });
  };
  const displayName = (model) => customName(model.id).trim() || model.name;
  const models = [...allModels, ...missing].filter((model) => model.id === editingName || model.id === revealedInvalidModel || `${model.name} ${model.id} ${customName(model.id)}`.toLowerCase().includes(query.trim().toLowerCase())).sort((a, b) => displayName(b).localeCompare(displayName(a), void 0, { sensitivity: "base", numeric: true }) || b.id.localeCompare(a.id));
  const editorState = modelEditorState({
    discovered: allModels.length,
    saved: missing.length,
    matched: models.length,
    accounts: catalog?.accounts ?? []
  });
  const selected = new Set(draft.visibleModels ?? allModels.map((model) => model.id));
  const isBusy = busy || managed && externalLoading && catalog === void 0;
  const modelDescriptionId = (id) => idPrefix + "-model-id-" + Array.from({ length: id.length }, (_, i) => id.charCodeAt(i).toString(16).padStart(4, "0")).join("");
  return (0, import_jsx_runtime5.jsxs)("div", { style: { borderTop: border, marginTop: 12, paddingTop: 12 }, children: [(0, import_jsx_runtime5.jsxs)("div", { style: { ...actions, gap: 4 }, children: [(0, import_jsx_runtime5.jsx)("h3", { style: { margin: 0 }, children: t("modelsEdit") }), (0, import_jsx_runtime5.jsx)(SettingHelp, { title: t("modelsEdit"), hint: t("modelsHint"), t, portal: false }), (0, import_jsx_runtime5.jsx)(ProviderRefreshButton, { label: t("usageRefresh"), disabled: isBusy || disabled || dirty, onClick: () => {
    void load(true);
  } }), isBusy && (0, import_jsx_runtime5.jsx)("span", { role: "status", children: t("modelDefaultsLoading") })] }), (0, import_jsx_runtime5.jsxs)("div", { style: { display: "grid", gap: 12, marginTop: 12 }, children: [error && (0, import_jsx_runtime5.jsx)("p", { role: "alert", children: error }), catalog && (0, import_jsx_runtime5.jsxs)("fieldset", { disabled: isBusy || disabled, style: { border: 0, padding: 0, margin: 0, minWidth: 0, display: "grid", gap: 12 }, children: [(0, import_jsx_runtime5.jsxs)("label", { children: [(0, import_jsx_runtime5.jsx)("input", { type: "checkbox", checked: draft.visibleModels === void 0, onChange: (event) => {
    const next = { ...draft };
    if (event.target.checked)
      delete next.visibleModels;
    else
      next.visibleModels = allModels.map((model) => model.id);
    edit(next);
  } }), " ", t("modelsAutomatic")] }), editorState.listState === "provider-empty" ? (0, import_jsx_runtime5.jsx)("p", { className: "dsh-subscription-hint", children: t(editorState.noticeKey) }) : (0, import_jsx_runtime5.jsxs)(import_jsx_runtime5.Fragment, { children: [(0, import_jsx_runtime5.jsxs)("div", { style: actions, children: [(0, import_jsx_runtime5.jsx)("input", { style: { flex: "1 1 180px" }, value: query, onChange: (event) => {
    setQuery(event.target.value);
    setRevealedInvalidModel(void 0);
  }, placeholder: t("modelDefaultsFilterPlaceholder"), "aria-label": t("modelDefaultsFilterPlaceholder") }), (0, import_jsx_runtime5.jsx)("button", { type: "button", onClick: () => edit({ ...draft, visibleModels: allModels.map((model) => model.id) }), children: t("modelsSelectAll") }), (0, import_jsx_runtime5.jsx)("button", { type: "button", onClick: () => edit({ ...draft, visibleModels: [] }), children: t("modelsSelectNone") })] }), (0, import_jsx_runtime5.jsxs)("div", { style: { maxHeight: 360, overflowY: "auto", display: "grid", gap: 0, alignContent: "start" }, children: [models.map((model) => (0, import_jsx_runtime5.jsxs)("div", { style: { borderBottom: expanded.has(model.id) ? border : "none", padding: expanded.has(model.id) ? "2px 2px 10px" : "2px", display: "grid", gap: expanded.has(model.id) ? 8 : 0 }, children: [(0, import_jsx_runtime5.jsxs)("div", { style: { ...actions, flexWrap: "nowrap", minWidth: 0 }, children: [(0, import_jsx_runtime5.jsx)("input", { type: "checkbox", "aria-describedby": modelDescriptionId(model.id), "aria-label": `${displayName(model)}${!known.has(model.id) ? ` (${t("modelsUnavailable")})` : ""}`, checked: selected.has(model.id), onChange: (event) => {
    const next = new Set(selected);
    if (event.target.checked)
      next.add(model.id);
    else
      next.delete(model.id);
    edit({ ...draft, visibleModels: [...next] });
  } }), (0, import_jsx_runtime5.jsxs)("button", { type: "button", "aria-labelledby": modelDescriptionId(model.id) + "-name", "aria-describedby": modelDescriptionId(model.id), "aria-expanded": expanded.has(model.id), onClick: () => setExpanded((previous) => {
    const next = new Set(previous);
    if (next.has(model.id))
      next.delete(model.id);
    else
      next.add(model.id);
    return next;
  }), className: "dsh-subscription-model-toggle", children: [(0, import_jsx_runtime5.jsxs)("span", { className: "dsh-subscription-model-name", id: modelDescriptionId(model.id) + "-name", children: [displayName(model), !known.has(model.id) && ` (${t("modelsUnavailable")})`] }), (0, import_jsx_runtime5.jsxs)("span", { className: "dsh-subscription-model-id", id: modelDescriptionId(model.id), children: ["ID: ", model.id] }), (0, import_jsx_runtime5.jsxs)("span", { className: "dsh-subscription-model-action", "aria-hidden": "true", children: [t(expanded.has(model.id) ? "modelsCollapse" : "modelsExpand"), (0, import_jsx_runtime5.jsx)("svg", { width: "16", height: "16", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.7", strokeLinecap: "round", strokeLinejoin: "round", children: (0, import_jsx_runtime5.jsx)("path", { d: expanded.has(model.id) ? "m4 10 4-4 4 4" : "m4 6 4 4 4-4" }) })] })] })] }), expanded.has(model.id) && (0, import_jsx_runtime5.jsxs)(import_jsx_runtime5.Fragment, { children: [(0, import_jsx_runtime5.jsxs)("div", { style: actions, children: [(0, import_jsx_runtime5.jsxs)("label", { style: { display: "grid", gap: 6, flex: "1 1 200px", minWidth: 0 }, children: [(0, import_jsx_runtime5.jsx)("span", { style: { fontSize: 12 }, children: t("modelDisplayName") }), (0, import_jsx_runtime5.jsx)("input", { maxLength: 80, "aria-label": `${model.name} ${t("modelDisplayName")}`, placeholder: model.name, value: customName(model.id), onFocus: () => setEditingName(model.id), onBlur: () => setEditingName(void 0), onChange: (event) => editName(model.id, event.target.value) })] }), (0, import_jsx_runtime5.jsx)("button", { type: "button", style: { alignSelf: "end" }, "aria-label": `${model.name} ${t("displayNameReset")}`, disabled: !customName(model.id), onClick: () => editName(model.id, ""), children: t("displayNameReset") })] }), (0, import_jsx_runtime5.jsx)("small", { style: { color: "var(--dsw-alias-label-tertiary)" }, children: t("modelDisplayNameHint") }), (0, import_jsx_runtime5.jsxs)("div", { style: actions, children: [(model.efforts?.length ?? 0) > 0 && (0, import_jsx_runtime5.jsxs)("label", { style: actions, children: [t("modelDefaultsTitle"), (0, import_jsx_runtime5.jsxs)("select", { "aria-label": `${model.name} ${t("modelDefaultsTitle")}`, value: efforts[model.id] ?? "", onChange: (event) => {
    setEfforts({ ...efforts, [model.id]: event.target.value });
    setDirty(true);
  }, children: [(0, import_jsx_runtime5.jsx)("option", { value: "", children: t("modelDefaultsFollowProvider") }), model.configured && !model.efforts?.some((effort) => effort.id === model.configured) && (0, import_jsx_runtime5.jsxs)("option", { value: model.configured, disabled: true, children: [model.configured, " (", t("modelsUnavailable"), ")"] }), model.efforts?.map((effort) => (0, import_jsx_runtime5.jsx)("option", { value: effort.id, children: effort.name }, effort.id))] })] }), provider === "codex" && model.maxContextWindow !== void 0 && (0, import_jsx_runtime5.jsxs)("div", { style: actions, children: [(0, import_jsx_runtime5.jsxs)("label", { style: actions, children: [t("modelsContext"), (0, import_jsx_runtime5.jsx)("input", { style: { width: 140 }, inputMode: "numeric", value: contexts[model.id] ?? "", "aria-label": `${model.name} ${t("modelsContext")}`, placeholder: globalContextWindow === void 0 ? String(model.defaultContextWindow ?? "") : String(Math.min(globalContextWindow, model.maxContextWindow)), onChange: (event) => {
    setContexts({ ...contexts, [model.id]: event.target.value });
    setDirty(true);
  } })] }), (0, import_jsx_runtime5.jsx)("small", { children: globalContextWindow === void 0 ? t("modelsContextBounds", { default: model.defaultContextWindow, max: model.maxContextWindow }) : t("modelsGlobalContextBounds", { default: Math.min(globalContextWindow, model.maxContextWindow), max: model.maxContextWindow }) })] }), provider === "grok" && model.defaultContextWindow !== void 0 && ((model.contextWindowOptions?.length ?? 0) > 1 || hasGrokContextOverride(model)) && grokContextPicker(model)] }), provider === "codex" && (model.fastTier || Object.hasOwn(draft.subagentSpeeds ?? {}, model.id)) && (0, import_jsx_runtime5.jsx)("div", { style: { display: "grid", gap: 6 }, children: (0, import_jsx_runtime5.jsxs)("div", { style: actions, children: [(0, import_jsx_runtime5.jsxs)("label", { style: actions, children: [t("modelsSubagentSpeed"), (0, import_jsx_runtime5.jsxs)("select", { "aria-label": `${model.name} ${t("modelsSubagentSpeed")}`, value: Object.hasOwn(draft.subagentSpeeds ?? {}, model.id) ? draft.subagentSpeeds[model.id] : "standard", onChange: (event) => edit({ ...draft, subagentSpeeds: {
    ...draft.subagentSpeeds,
    [model.id]: event.target.value
  } }), children: [(0, import_jsx_runtime5.jsx)("option", { value: "standard", children: t("speedStandard") }), (0, import_jsx_runtime5.jsxs)("option", { value: "fast", disabled: !model.fastTier, children: [t("speedFast"), !model.fastTier && ` (${t("modelsUnavailable")})`] })] })] }), (0, import_jsx_runtime5.jsx)(SettingHelp, { title: `${model.name} ${t("modelsSubagentSpeed")}`, hint: t("modelsSubagentSpeedHint"), t, portal: false })] }) })] })] }, model.id)), models.length === 0 && (0, import_jsx_runtime5.jsx)("span", { children: t("modelDefaultsFilterEmpty", { query }) })] })] }), provider === "codex" && (0, import_jsx_runtime5.jsx)("small", { children: t("modelsContextHint") }), provider === "grok" && (0, import_jsx_runtime5.jsx)("small", { children: t("modelsContextGrokHint") }), catalog.tools.length > 0 && (0, import_jsx_runtime5.jsxs)("div", { style: { display: "grid", gap: 8 }, children: [(0, import_jsx_runtime5.jsxs)("div", { style: { display: "flex", alignItems: "center", gap: 4 }, children: [(0, import_jsx_runtime5.jsx)("strong", { children: t("modelsTools") }), (0, import_jsx_runtime5.jsx)(SettingHelp, { title: t("modelsTools"), hint: t("modelsToolsHint"), t, portal: false })] }), (0, import_jsx_runtime5.jsx)("div", { className: "dsh-subscription-tools", children: catalog.tools.map((tool) => (0, import_jsx_runtime5.jsxs)("label", { children: [(0, import_jsx_runtime5.jsx)("input", { type: "checkbox", checked: draft.tools?.[tool] !== false, onChange: (event) => edit({
    ...draft,
    tools: { ...draft.tools, [tool]: event.target.checked }
  }) }), (0, import_jsx_runtime5.jsx)(ToolIcon, { tool }), (0, import_jsx_runtime5.jsx)("span", { children: t(tool === "image_generate" ? "modelsImage" : tool === "video_generate" ? "modelsVideo" : tool === "web_search" ? "modelsWebSearch" : "modelsSearch") })] }, tool)) })] })] })] })] });
});

// vendor/subscriptions/lib/client/provider-settings-styles.js
var formScope = ":is(.dsh-subscription-manager, .dsh-subscriptions-settings)";
var dialogLayout = {
  border: "0.5px solid var(--dsw-alias-border-l2)",
  stack: { display: "grid", gap: 12, minWidth: 0 },
  actions: { display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }
};
var providerSettingsCss = `
.dsh-subscription-manager {
  box-sizing: border-box;
  padding: 0;
  border: 0;
  border-radius: var(--dsw-radius-panel, 16px);
  background: var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-layer-1));
  color: var(--dsw-alias-label-primary);
  box-shadow: var(--dsw-elevation-prominent, 0 20px 70px #0004);
  font-family: inherit;
  font-size: 13px;
  line-height: 1.5;
  color-scheme: light;
}
.dsh-subscriptions-settings {
  font-family: inherit;
  font-size: 13px;
  line-height: 1.5;
  color-scheme: light;
}
.dsh-subscription-provider-area { min-width: 0; }
.dsh-subscription-provider-header {
  display: flex;
  align-items: flex-start;
  flex-wrap: wrap;
  gap: 8px 12px;
}
.dsh-subscription-provider-identity { flex: 1 1 12rem; min-width: 0; overflow-wrap: anywhere; }
.dsh-subscription-provider-actions,
.dsh-subscription-add-account {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}
.dsh-subscription-provider-actions { margin-left: auto; }
.dsh-subscription-add-account { gap: 2px; }
.dsh-subscription-provider-actions button { gap: 5px; }
.subscriptions-credit-summary { padding-top: 8px; }
.subscriptions-credit-line,
.subscriptions-reset-credits > summary {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 4px 12px;
}
.subscriptions-reset-count {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px 8px;
}
.subscriptions-credit-line > :not(.subscriptions-reset-count) ~ .subscriptions-reset-count,
.subscriptions-reset-credits > summary > :not(.subscriptions-reset-count) ~ .subscriptions-reset-count {
  margin-inline-start: auto;
}
.subscriptions-reset-credits > summary { list-style: none; cursor: pointer; }
.subscriptions-reset-credits > summary::-webkit-details-marker { display: none; }
.subscriptions-reset-disclosure { display: inline-flex; align-items: center; gap: 3px; }
.subscriptions-reset-credits:not([open]) .subscriptions-reset-collapse,
.subscriptions-reset-credits[open] .subscriptions-reset-expand { display: none; }
.subscriptions-reset-credits[open] .subscriptions-reset-disclosure svg { transform: rotate(180deg); }
.subscriptions-reset-list { display: grid; gap: 4px; margin-top: 6px; }
.subscriptions-reset-row { display: flex; align-items: center; gap: 8px; min-height: 28px; }
.subscriptions-reset-row > span { min-width: 0; overflow-wrap: anywhere; }
.dsh-subscription-tabs-shell {
  position: relative;
  min-width: 0;
  margin-bottom: 4px;
  --tabs-surface: var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-layer-1, Canvas));
}
.dsh-subscription-tabs {
  overflow-x: auto;
  scrollbar-width: none;
}
.dsh-subscription-tabs::-webkit-scrollbar { display: none; }
.dsh-subscription-tabs-track {
  display: flex;
  width: max-content;
  gap: 6px;
  padding: 4px 4px 10px;
}
.dsh-subscription-tabs-shell::before,
.dsh-subscription-tabs-shell::after {
  position: absolute;
  z-index: 1;
  top: 4px;
  bottom: 10px;
  width: 44px;
  content: '';
  pointer-events: none;
  opacity: 0;
  transition: opacity 120ms ease;
}
.dsh-subscription-tabs-shell::before {
  left: 0;
  background: linear-gradient(to right, var(--tabs-surface) 24px, transparent);
}
.dsh-subscription-tabs-shell::after {
  right: 0;
  background: linear-gradient(to left, var(--tabs-surface) 24px, transparent);
}
.dsh-subscription-tabs-shell[data-left]::before,
.dsh-subscription-tabs-shell[data-right]::after { opacity: 1; }
${formScope} button.dsh-subscription-tabs-arrow {
  position: absolute;
  z-index: 2;
  top: 6px;
  width: 24px;
  height: 24px;
  min-height: 24px;
  padding: 0;
  border: 1px solid var(--dsw-alias-border-l2, #8884);
  border-radius: 9px;
  color: var(--dsw-alias-label-secondary, inherit);
  background: var(--tabs-surface);
  box-shadow: 0 1px 3px #0002;
  transition: opacity 120ms ease, visibility 120ms;
}
${formScope} button.dsh-subscription-tabs-arrow-left { left: 0; }
${formScope} button.dsh-subscription-tabs-arrow-right { right: 0; }
${formScope} button.dsh-subscription-tabs-arrow:disabled {
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
}
${formScope} .dsh-subscription-tabs button {
  gap: 6px;
  white-space: nowrap;
  transition: background-color 120ms ease, border-color 120ms ease;
}
${formScope} .dsh-subscription-tabs button:focus-visible { outline-offset: -2px; }
@media (prefers-reduced-motion: reduce) {
  .dsh-subscription-tabs-shell::before,
  .dsh-subscription-tabs-shell::after,
  ${formScope} button.dsh-subscription-tabs-arrow,
  ${formScope} .dsh-subscription-tabs button { transition: none; }
}
${formScope} .dsh-subscription-tabs button[aria-selected="true"] {
  background: var(--dsw-alias-interactive-bg-active, var(--dsw-alias-bg-layer-3));
  border-color: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary));
}
body[data-ds-dark-theme] ${formScope} {
  color-scheme: dark;
}
.dsh-subscription-manager::backdrop {
  background: var(--dsw-alias-bg-mask-1, #0006);
  backdrop-filter: var(--dsw-mask-blur, none);
}
${formScope} h2 {
  font-size: 16px;
  line-height: 24px;
  font-weight: 500;
}
${formScope} h3 {
  font-size: 14px;
  line-height: 22px;
  font-weight: 500;
}
${formScope} strong,
${formScope} .dsh-subscription-label {
  font-size: 13px;
  line-height: 1.5;
  font-weight: 500;
}
${formScope} legend {
  font-size: 14px;
  line-height: 22px;
  font-weight: 500;
}
${formScope} small,
${formScope} .dsh-subscription-hint,
${formScope} [role="status"] {
  margin: 0;
  font-size: 12px;
  line-height: 1.5;
  color: var(--dsw-alias-label-tertiary);
}
${formScope} [role="alert"] {
  margin: 0;
  font-size: 12px;
  line-height: 1.5;
  color: var(--dsw-alias-state-error-primary, #b42318);
}
${formScope} input:not([type="checkbox"]),
${formScope} select {
  box-sizing: border-box;
  min-width: 0;
  height: 34px;
  padding: 0 12px;
  border: 0.5px solid var(--dsw-alias-border-l4, var(--dsw-alias-border-l2));
  border-radius: var(--dsw-radius-md, 8px);
  background: var(--dsw-alias-bg-layer-3, var(--dsw-alias-bg-layer-1));
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 13px;
  font-weight: 400;
  line-height: 1.5;
}
.dsh-subscription-select-wrap {
  position: relative;
  display: flex;
  align-items: center;
  width: 100%;
  min-width: 0;
}
${formScope} select.dsh-subscription-select {
  appearance: none;
  -webkit-appearance: none;
  height: 36px;
  padding: 0 34px 0 12px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 10px;
  background: var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-base));
  cursor: pointer;
}
.dsh-subscription-select-chevron {
  position: absolute;
  right: 11px;
  top: 50%;
  transform: translateY(-50%);
  pointer-events: none;
  color: var(--dsw-alias-label-tertiary);
}
${formScope} input::placeholder {
  color: var(--dsw-alias-label-tertiary);
  opacity: 1;
}
${formScope} input:not([type="checkbox"]):focus-visible,
${formScope} select:focus-visible {
  outline: none;
  border-color: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary));
}
${formScope} input:not([type="checkbox"]):disabled,
${formScope} select:disabled {
  color: var(--dsw-alias-label-tertiary);
  cursor: default;
}
${formScope} input[aria-invalid="true"] {
  border-color: var(--dsw-alias-state-error-primary, #b42318);
}
${formScope} option {
  background: var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-layer-1));
  color: var(--dsw-alias-label-primary);
}
${formScope} label:has(> input[type="checkbox"]) {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  font-size: 14px;
  line-height: 20px;
  cursor: pointer;
}
${formScope} input[type="checkbox"] {
  flex: 0 0 auto;
  width: 16px;
  height: 16px;
  margin: 2px 0;
  accent-color: var(--dsw-alias-brand-primary);
  cursor: inherit;
}
${formScope} label:has(> input[type="checkbox"]:disabled) {
  cursor: default;
  opacity: 0.5;
}
${formScope} button {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  max-width: 100%;
  min-height: 28px;
  padding: 0 10px;
  border: 0.5px solid var(--dsw-alias-border-l3, var(--dsw-alias-border-l2));
  border-radius: var(--dsw-radius-sm, 6px);
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 12px;
  line-height: 18px;
  cursor: pointer;
}
${formScope} button:hover:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-3));
}
${formScope} button:active:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-active, var(--dsw-alias-bg-layer-3));
}
${formScope} button:disabled {
  opacity: 0.4;
  cursor: default;
}
${formScope} button.dsh-subscription-setting-help {
  min-height: 24px;
  width: 24px;
  padding: 4px;
  border: 0;
  border-radius: 50%;
  color: var(--dsw-alias-label-tertiary);
}
${formScope} button.dsh-subscription-setting-help:focus-visible {
  outline: 2px solid var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary));
  outline-offset: 2px;
}

${formScope} button.dsh-subscription-model-toggle {
  flex: 1 1 0;
  min-width: 0;
  justify-content: flex-start;
  gap: 6px;
  padding: 4px 6px;
  border: 0;
  text-align: left;
  overflow-wrap: anywhere;
  font-size: 13px;
}
.dsh-subscription-model-name { min-width: 0; overflow-wrap: anywhere; }
.dsh-subscription-model-id {
  min-width: 0;
  padding-left: 6px;
  color: var(--dsw-alias-label-tertiary, #888);
  font-size: 12px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dsh-subscription-model-action {
  margin-left: auto;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
  color: var(--dsw-alias-label-tertiary, #888);
  font-size: 12px;
}
.dsh-subscription-tools {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 20px;
  min-width: 0;
}
.dsh-subscription-tools label { min-width: 0; overflow-wrap: anywhere; }

${formScope} button.dsh-subscription-quiet {
  border-color: transparent;
  color: var(--dsw-alias-label-secondary, var(--dsw-alias-label-primary));
}
${formScope} :is(footer, .dsh-subscription-dialog-actions) button {
  min-height: 34px;
  padding: 0 14px;
  border-radius: var(--dsw-radius-md, 8px);
  font-size: 13px;
  line-height: 1.5;
}
${formScope} button.dsh-subscription-primary {
  border-color: transparent;
  background: var(--dsw-alias-button-primary-fill, var(--dsw-alias-label-primary));
  color: var(--dsw-alias-label-primary-foreground, var(--dsw-alias-bg-layer-1));
  font-weight: 500;
}
${formScope} button.dsh-subscription-primary:hover:not(:disabled) {
  background: var(--dsw-alias-button-primary-hover, var(--dsw-alias-label-secondary));
}
${formScope} button:focus-visible,
${formScope} input[type="checkbox"]:focus-visible,
${formScope} summary:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 2px;
}
${formScope} summary {
  border-radius: var(--dsw-radius-sm, 6px);
}
${formScope} summary:hover {
  color: var(--dsw-alias-label-secondary, var(--dsw-alias-label-primary));
}
.dsh-subscription-account-group {
  border-top: 0.5px solid var(--dsw-alias-border-l2);
  margin-top: 4px;
  padding-top: 6px;
  min-width: 0;
  max-width: 100%;
  box-sizing: border-box;
}
${formScope} button.dsh-subscription-account-summary {
  width: 100%;
  min-height: 36px;
  padding: 6px 8px;
  border: 0.5px solid transparent;
  border-radius: var(--dsw-radius-md, 8px);
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 6px 8px;
  text-align: left;
  white-space: normal;
}
${formScope} button.dsh-subscription-account-summary[aria-expanded="true"] {
  background: var(--dsw-alias-bg-layer-1);
  border-color: var(--dsw-alias-border-l2);
}
.dsh-subscription-account-summary-main {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px 6px;
  flex: 1 1 160px;
  min-width: 0;
  overflow-wrap: anywhere;
}
.dsh-subscription-account-summary-name {
  font-size: 13px;
  line-height: 20px;
  font-weight: 500;
  color: var(--dsw-alias-label-primary);
  min-width: 0;
  overflow-wrap: anywhere;
  word-break: break-word;
}
.dsh-subscription-account-summary-chevron {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  margin-left: auto;
  flex-shrink: 0;
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-label-tertiary);
}
.dsh-subscription-account-summary[aria-expanded="true"] .dsh-subscription-account-summary-chevron svg {
  transform: rotate(180deg);
}
.dsh-subscription-account-details {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 6px;
  padding-left: 8px;
  border-left: 1.5px solid var(--dsw-alias-border-l2);
  min-width: 0;
  max-width: 100%;
  box-sizing: border-box;
}
.dsh-subscription-account-details > .dsh-subscription-account-row:first-child {
  border-top: 0 !important;
  margin-top: 0 !important;
  padding-top: 4px !important;
}
.dsh-subscription-account-header {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px 8px;
  min-width: 0;
}
.dsh-subscription-account-identity {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px 6px;
  flex: 1 1 160px;
  min-width: 0;
  overflow-wrap: anywhere;
}
.dsh-subscription-account-actions {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  margin-left: auto;
  flex-shrink: 0;
}
.dsh-codex-badges {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px;
  min-width: 0;
}
.dsh-codex-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 1px 7px;
  border-radius: 999px;
  border: 0.5px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 16px;
  font-weight: 500;
  max-width: 100%;
  overflow-wrap: anywhere;
}
.dsh-codex-badge-default {
  border-color: var(--dsw-alias-state-warn-label, #d97706);
  color: var(--dsw-alias-state-warn-label, #b45309);
  background: color-mix(in srgb, var(--dsw-alias-state-warn-label, #d97706) 10%, transparent);
}
.dsh-codex-badge-workspace {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-variant-numeric: tabular-nums;
}
.dsh-codex-badge-diag-error {
  border-color: var(--dsw-alias-state-error-primary, #b42318);
  color: var(--dsw-alias-state-error-primary, #b42318);
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary, #b42318) 8%, transparent);
}
.dsh-codex-badge-diag-warn {
  border-color: var(--dsw-alias-state-warn-label, #d97706);
  color: var(--dsw-alias-state-warn-label, #b45309);
  background: color-mix(in srgb, var(--dsw-alias-state-warn-label, #d97706) 10%, transparent);
}
.dsh-codex-badge-diag-info {
  border-color: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary, #2563eb));
  color: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary, #2563eb));
  background: color-mix(in srgb, var(--dsw-alias-state-business-primary, #2563eb) 8%, transparent);
}
.dsh-codex-workspace-guide {
  margin-top: 2px;
  padding-top: 6px;
  border-top: 0.5px solid var(--dsw-alias-border-l2);
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-label-secondary);
  min-width: 0;
  overflow-wrap: anywhere;
}
.dsh-codex-workspace-guide > summary.dsh-codex-workspace-guide-summary {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  cursor: pointer;
  font-size: 12px;
  line-height: 18px;
  font-weight: 500;
  color: var(--dsw-alias-label-tertiary);
}
.dsh-codex-workspace-guide-body {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-top: 6px;
  padding-left: 8px;
  border-left: 1.5px solid var(--dsw-alias-border-l2);
  color: var(--dsw-alias-label-secondary);
  min-width: 0;
  overflow-wrap: anywhere;
}
.dsh-google-oauth-details {
  margin-top: 2px;
  padding-top: 6px;
  border-top: 0.5px solid var(--dsw-alias-border-l2);
  min-width: 0;
}
.dsh-google-oauth-summary {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  cursor: pointer;
  font-size: 12px;
  line-height: 18px;
  font-weight: 500;
  color: var(--dsw-alias-label-tertiary);
}
.dsh-google-oauth-body {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-top: 6px;
  padding-left: 8px;
  border-left: 1.5px solid var(--dsw-alias-border-l2);
  min-width: 0;
  overflow-wrap: anywhere;
}
.dsh-codex-diagnostics {
  margin-top: 2px;
  padding-top: 6px;
  border-top: 0.5px solid var(--dsw-alias-border-l2);
  min-width: 0;
}
.dsh-codex-diagnostics > summary {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px 8px;
  cursor: pointer;
  font-size: 12px;
  line-height: 18px;
  font-weight: 500;
  color: var(--dsw-alias-label-tertiary);
}
.dsh-codex-diag-body {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-top: 6px;
  padding-left: 8px;
  border-left: 1.5px solid var(--dsw-alias-border-l2);
  min-width: 0;
  overflow-wrap: anywhere;
}
.dsh-codex-diag-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 6px 8px;
  min-width: 0;
}
.dsh-codex-diag-detail {
  margin: 0;
  padding: 6px 8px;
  border-radius: 6px;
  background: var(--dsw-alias-bg-layer-2);
  border: 0.5px solid var(--dsw-alias-border-l2);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 11px;
  line-height: 16px;
  color: var(--dsw-alias-label-secondary);
  overflow-wrap: anywhere;
  word-break: break-word;
}
.dsh-codex-manager-meta {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px 10px;
  border-radius: var(--dsw-radius-md, 10px);
  border: 0.5px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-1);
  min-width: 0;
  max-width: 100%;
  box-sizing: border-box;
}
.dsh-codex-account-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 10px;
  min-width: 0;
  max-width: 100%;
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-label-secondary);
}
.dsh-codex-meta-item {
  min-width: 0;
  max-width: 100%;
  overflow-wrap: anywhere;
  word-break: break-word;
}
.dsh-codex-badge-muted {
  color: var(--dsw-alias-label-tertiary);
  background: var(--dsw-alias-bg-layer-1);
}
.dsh-codex-account-diags {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
  max-width: 100%;
}
.dsh-codex-account-diag {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 6px 8px;
  min-width: 0;
  max-width: 100%;
  padding: 6px 8px;
  border-radius: var(--dsw-radius-md, 8px);
  border: 0.5px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-1);
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-label-secondary);
  overflow-wrap: anywhere;
  word-break: break-word;
}
.dsh-codex-account-diag > span {
  flex: 1 1 160px;
  min-width: 0;
  overflow-wrap: anywhere;
}
.dsh-codex-account-diag-warn {
  border-color: var(--dsw-alias-state-warn-label, #d97706);
  background: color-mix(in srgb, var(--dsw-alias-state-warn-label, #d97706) 8%, transparent);
}
.dsh-codex-account-diag-error {
  border-color: var(--dsw-alias-state-error-primary, #b42318);
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary, #b42318) 8%, transparent);
  color: var(--dsw-alias-state-error-primary, #b42318);
}
.dsh-codex-error-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 6px 8px;
  min-width: 0;
  max-width: 100%;
}
.dsh-codex-error-row > span {
  flex: 1 1 160px;
  min-width: 0;
  overflow-wrap: anywhere;
}
.dsh-codex-workspaces {
  margin-top: 2px;
  padding-top: 6px;
  border-top: 0.5px solid var(--dsw-alias-border-l2);
  min-width: 0;
  max-width: 100%;
  box-sizing: border-box;
  overflow-wrap: anywhere;
}
.dsh-codex-workspaces-summary {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px 8px;
  cursor: pointer;
  min-width: 0;
}
.dsh-codex-workspaces-body {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-top: 6px;
  padding-left: 8px;
  border-left: 1.5px solid var(--dsw-alias-border-l2);
  min-width: 0;
}
.dsh-codex-workspaces-header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 4px 8px;
  min-width: 0;
}
.dsh-codex-workspaces-title {
  font-size: 12px;
  line-height: 18px;
  font-weight: 500;
  color: var(--dsw-alias-label-tertiary);
}
.dsh-codex-workspace-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.dsh-codex-workspace-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 4px 8px;
  min-width: 0;
  max-width: 100%;
  padding: 4px 0;
  border-bottom: 0.5px solid var(--dsw-alias-border-l2);
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-label-primary);
  overflow-wrap: anywhere;
  word-break: break-word;
}
.dsh-codex-workspace-item:last-child {
  border-bottom: 0;
  padding-bottom: 0;
}
.dsh-codex-workspace-title {
  flex: 1 1 120px;
  min-width: 0;
  font-weight: 500;
  overflow-wrap: anywhere;
  word-break: break-word;
}
.dsh-subscriptions-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 6px 12px;
  min-width: 0;
}
.dsh-subscriptions-toolbar-summary {
  font-size: 12px;
  line-height: 18px;
  font-weight: 500;
  color: var(--dsw-alias-label-tertiary);
}
.dsh-subscriptions-toolbar-actions {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}
.dsh-subscriptions-display-toggle[aria-expanded="true"] {
  background: var(--dsw-alias-interactive-bg-active, var(--dsw-alias-bg-layer-2));
  border-color: var(--dsw-alias-state-business-primary, var(--dsw-alias-label-primary));
}
.dsh-subscriptions-display-panel {
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-xl, 16px);
  background: var(--dsw-alias-card-fill, var(--dsw-alias-bg-layer-1));
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}
.dsh-subscriptions-display-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 6px 10px;
  min-width: 0;
}
.dsh-subscriptions-display-header-actions {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}
.dsh-subscriptions-display-list {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.dsh-subscriptions-display-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 6px 10px;
  padding: 7px 0;
  border-top: 0.5px solid var(--dsw-alias-border-l2);
  min-width: 0;
}
.dsh-subscriptions-display-identity {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  flex: 1 1 150px;
  min-width: 0;
  overflow-wrap: anywhere;
}
.dsh-subscriptions-display-name {
  font-size: 13px;
  line-height: 20px;
  font-weight: 500;
  color: var(--dsw-alias-label-primary);
  overflow-wrap: anywhere;
}
.dsh-subscriptions-display-controls {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  margin-left: auto;
  flex-shrink: 0;
}
.dsh-subscriptions-empty-banner {
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-xl, 16px);
  background: var(--dsw-alias-card-fill, var(--dsw-alias-bg-layer-1));
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}
.dsh-subscriptions-empty-copy {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  overflow-wrap: anywhere;
}
.dsh-subscriptions-empty-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}
.dsh-subscriptions-more-providers {
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-xl, 16px);
  background: var(--dsw-alias-card-fill, var(--dsw-alias-bg-layer-1));
  padding: 10px 14px;
  min-width: 0;
}
.dsh-subscriptions-more-summary {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px 10px;
  cursor: pointer;
  min-width: 0;
}
.dsh-subscriptions-more-title {
  font-size: 13px;
  line-height: 20px;
  font-weight: 500;
  color: var(--dsw-alias-label-primary);
  white-space: nowrap;
}
.dsh-subscriptions-more-preview {
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-label-tertiary);
  min-width: 0;
  overflow-wrap: anywhere;
}
.dsh-subscriptions-more-body {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 8px;
  min-width: 0;
}
.dsh-subscriptions-more-list {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.dsh-subscriptions-more-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 6px 10px;
  padding: 7px 0;
  border-top: 0.5px solid var(--dsw-alias-border-l2);
  min-width: 0;
}
.dsh-subscriptions-more-identity {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  flex: 1 1 150px;
  min-width: 0;
  overflow-wrap: anywhere;
}
.dsh-subscriptions-more-name {
  font-size: 13px;
  line-height: 20px;
  font-weight: 500;
  color: var(--dsw-alias-label-primary);
  overflow-wrap: anywhere;
}
.dsh-subscriptions-more-actions {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  margin-left: auto;
  flex-shrink: 0;
}
.dsh-subscriptions-more-footer {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  padding-top: 6px;
  border-top: 0.5px solid var(--dsw-alias-border-l2);
}
${formScope} .dsh-subscription-account-actions button,
${formScope} .dsh-codex-workspace-guide button,
${formScope} .dsh-subscription-add-account button,
${formScope} .dsh-subscriptions-more-actions button,
${formScope} .dsh-subscriptions-display-controls button {
  gap: 5px;
  white-space: normal;
  text-align: center;
}
@media (max-width: 520px) {
  .dsh-subscription-provider-actions {
    margin-left: 0;
    width: 100%;
  }
  .dsh-subscription-account-details {
    padding-left: 6px;
  }
  .dsh-subscription-account-actions {
    margin-left: 0;
    width: 100%;
    justify-content: flex-end;
  }
  .dsh-subscriptions-more-actions,
  .dsh-subscriptions-display-controls {
    margin-left: 0;
    width: 100%;
    justify-content: flex-end;
  }
  .dsh-codex-diag-row {
    align-items: flex-start;
  }
}
`;

// vendor/subscriptions/lib/client/SubscriptionTabs.js
var import_jsx_runtime6 = require("react/jsx-runtime");
var import_react5 = require("react");

// vendor/subscriptions/lib/client/quota-display.js
var import_jsx_runtime7 = require("react/jsx-runtime");
var import_react6 = require("react");

// vendor/subscriptions/lib/client/ProviderAccountManager.js
var { border: border2, stack, actions: actions2 } = dialogLayout;
function useManagerDialog() {
  const dialog = (0, import_react7.useRef)(null);
  const alive = (0, import_react7.useRef)(true);
  (0, import_react7.useEffect)(() => {
    alive.current = true;
    const element = dialog.current;
    const previous = document.activeElement;
    element.showModal();
    return () => {
      alive.current = false;
      element.close();
      if (previous instanceof HTMLElement && previous.isConnected)
        previous.focus();
    };
  }, []);
  return { dialog, alive };
}

// ui/Agy.jsx
function snapshot(old, next) {
  if (!next) return old ? { ...old, stale: true } : null;
  if (next.reason === "identity_unknown") return { reason: next.reason, models: [], oarModels: [] };
  if (next.signedOut || next.login === "未登录" || next.reason === "未登录") {
    return { ...next, login: "未登录", email: "", quota: "", models: [], oarModels: [] };
  }
  if (next.stale && !next.email && next.models?.length) return next;
  if (!old || !next.stale || next.identityChanged || next.email && next.email !== old.email) return next;
  const merged = { ...old };
  for (const [key, value] of Object.entries(next)) if (value !== void 0) merged[key] = value;
  return {
    ...merged,
    email: next.email || old.email,
    login: next.login || old.login,
    quota: next.quota || old.quota,
    models: next.models?.length ? next.models : old.models,
    oarModels: next.oarModels?.length ? next.oarModels : old.oarModels
  };
}
var SCAN_POLL_MS = 1500;
var SCAN_MAX_MS = 9e4;
function warning(t) {
  return t("language") === "en" ? "Refresh incomplete; values may be outdated" : "刷新未完成，部分数据可能为旧值";
}
function useAgy({ rpc, sessionId, model, pill, page }) {
  const scope = import_react8.default.useMemo(() => ({}), [rpc, sessionId, model, page]);
  const [state, setState] = import_react8.default.useState(() => ({ scope, data: page && !recentPage(rpc)?.pending ? recentPage(rpc)?.data : void 0 }));
  const data = state.scope === scope ? state.data : void 0;
  function update(next) {
    if (page) rememberPage(rpc, next);
    setState((prev) => ({ scope, data: snapshot(prev.scope === scope ? prev.data : void 0, next) }));
  }
  const [busy, setBusy] = import_react8.default.useState(false);
  const current = import_react8.default.useRef();
  const scanStart = import_react8.default.useRef();
  const scanTimer = import_react8.default.useRef();
  const alive = import_react8.default.useRef(false);
  const [saveFailed, setSaveFailed] = import_react8.default.useState(false);
  function clearScanTimer() {
    if (scanTimer.current !== void 0) {
      clearTimeout(scanTimer.current);
      scanTimer.current = void 0;
    }
  }
  function stopScan() {
    clearScanTimer();
    scanStart.current = void 0;
  }
  function scheduleScan() {
    clearScanTimer();
    const started = scanStart.current ?? (scanStart.current = Date.now());
    if (Date.now() - started >= SCAN_MAX_MS) return;
    scanTimer.current = setTimeout(() => {
      scanTimer.current = void 0;
      if (alive.current && !current.current) load("status");
    }, SCAN_POLL_MS);
  }
  async function load(action, changes) {
    const saving = action === "set-visibility";
    if (action !== "status") stopScan();
    setSaveFailed(false);
    const controller = new AbortController();
    current.current?.abort();
    current.current = controller;
    const { signal } = controller;
    if (page && saving && recentPage(rpc)) recentPage(rpc).pending = true;
    setBusy(!(page && action === "status"));
    try {
      const args = sessionId ? { action, sessionId, model } : { action };
      if (saving) Object.assign(args, changes);
      const result = await rpc.call("/model-deck", "agy", args, signal);
      const value = result?.value;
      if (!result?.ok || !value || typeof value !== "object") throw new Error();
      if ((saving || action === "refresh") && !Array.isArray(value.models) && !value.stale && !value.signedOut && !value.identityChanged && !value.email && value.login !== "未登录" && value.reason !== "未登录") throw new Error();
      if (!signal.aborted) {
        update(value);
        if (action === "status") {
          if (value.scanning === true) scheduleScan();
          else stopScan();
        }
      }
    } catch {
      if (!signal.aborted) {
        if (saving || action === "refresh") setSaveFailed(action);
        if (page) rememberPage(rpc, null);
        if (page && action === "status") setState({ scope, data: null });
        else if (!saving) update(null);
        if (action === "status" && scanStart.current !== void 0) scheduleScan();
        else if (action === "status") stopScan();
      }
    } finally {
      if (!signal.aborted) {
        current.current = void 0;
        setBusy(false);
      }
    }
  }
  import_react8.default.useEffect(() => {
    alive.current = true;
    load("status");
    const timer = (pill || sessionId) && setInterval(() => {
      if (!document.hidden && !current.current) load("status");
    }, 2e3);
    return () => {
      alive.current = false;
      clearInterval(timer);
      stopScan();
      current.current?.abort();
    };
  }, [rpc, sessionId, model, pill]);
  return { data, busy, load, saveFailed };
}
var agyScanningText = (en2) => en2 ? "Updating…" : "更新中…";
var agyVisibilityHint = (en2) => en2 ? "Show models checked in Manage in main chats only; subagents are unaffected." : "将「管理」中勾选的模型接入主会话，不影响子智能体。";
function useAgyPage(rpc, t) {
  const { data, busy, load, saveFailed } = useAgy({ rpc, page: true });
  const en2 = t("language") === "en";
  const rows = (typeof data?.quota === "string" ? data.quota : "").split("\n").flatMap((line2) => {
    const match = /^(.+) 剩余 (\d+(?:\.\d+)?)%(?: · 重置 (.+))?$/.exec(line2.trim());
    if (!match || +match[2] > 100) return [];
    const [, name, remaining, reset] = match;
    const date = reset && !isNaN(Date.parse(reset)) ? new Date(reset).toLocaleString(en2 ? "en" : "zh") : reset;
    return [{ name, remaining: Number(remaining), date }];
  });
  const scanning = data?.scanning === true ? agyScanningText(en2) : null;
  const ready = catalogReady(data);
  const unknown = data?.reason === "identity_unknown";
  const changed = data?.reason === "identity_changed";
  const loading = !!scanning && !ready || data === void 0;
  const note = unknown ? en2 ? "Account not verified. Refresh to retry." : "账号身份未确认，请刷新重试。" : changed ? en2 ? "Account changed. Refresh to reload models." : "账号已切换，请更新模型列表。" : !ready && !loading ? en2 ? "No verified model catalog" : "暂无已验证的模型目录" : null;
  const status = unknown || changed ? note : saveFailed === "refresh" ? t("agyFailed") : scanning ? data.email ? en2 ? "Checking models and quota" : "正在读取模型和额度" : en2 ? "Checking account" : "正在读取账号" : !data ? data === null ? t("agyFailed") : "…" : [
    data.stale && warning(t),
    data.available ? t("agyAvailable") : t("agyGuide"),
    data.reason === "no_models" ? en2 ? "No models returned" : "未读取到模型" : data.reason,
    data.login && (en2 && data.login === "已登录" ? "Signed in" : data.login),
    !rows.length && `${t("agyQuota")}: ${t("agyUnknown")}`
  ].filter(Boolean).join(" · ");
  const email = typeof data?.email === "string" ? data.email.trim() : "";
  const connected = !!email || data?.login === "已登录" || rows.length > 0;
  const models = import_react8.default.useMemo(() => restoreSelection(data), [data]);
  const on = data?.mainEnabled === true;
  const save = (hidden) => ready && !busy && load("set-visibility", { hidden });
  const toggle = () => ready && !busy && load("set-visibility", { mainEnabled: !on, hidden: models.filter((m) => m.hidden).map((m) => m.id) });
  const accessLabel = en2 ? "Main chat access" : "主会话接入";
  const hint = !ready ? note || (en2 ? "Loading models. Please wait." : "正在加载模型，请稍候。") : busy ? en2 ? "Updating. Please wait." : "正在更新，请稍候。" : agyVisibilityHint(en2);
  const headerExtra = /* @__PURE__ */ import_react8.default.createElement(
    "button",
    {
      type: "button",
      "data-agy-refresh": "",
      style: styles.switch,
      disabled: busy,
      onClick: () => load("refresh")
    },
    en2 ? "Refresh" : "更新"
  );
  const visibility = (t2) => /* @__PURE__ */ import_react8.default.createElement("div", { className: "dsh-subscription-provider-visibility", "data-agy-visibility": "", style: agyRowStyles.row }, /* @__PURE__ */ import_react8.default.createElement("div", { style: { ...agyRowStyles.bar, flexWrap: "wrap" } }, /* @__PURE__ */ import_react8.default.createElement("span", { style: agyRowStyles.label }, accessLabel), /* @__PURE__ */ import_react8.default.createElement(
    "button",
    {
      type: "button",
      "data-agy-toggle": "",
      role: "switch",
      "aria-checked": on,
      "aria-label": accessLabel,
      title: hint,
      disabled: busy || !ready,
      onClick: toggle,
      style: {
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        padding: "6px 0",
        border: 0,
        background: "transparent",
        color: "inherit",
        fontSize: 12,
        whiteSpace: "nowrap",
        cursor: busy || !ready ? "not-allowed" : "pointer"
      }
    },
    /* @__PURE__ */ import_react8.default.createElement("span", { "aria-hidden": "true", style: {
      width: 36,
      height: 20,
      borderRadius: 99,
      padding: 3,
      boxSizing: "border-box",
      background: on ? "var(--dsw-alias-accent, #1769c2)" : "var(--dsw-alias-label-secondary, GrayText)"
    } }, /* @__PURE__ */ import_react8.default.createElement("span", { style: {
      display: "block",
      width: 14,
      height: 14,
      borderRadius: "50%",
      background: on ? "#fff" : "Canvas",
      transform: `translateX(${on ? 16 : 0}px)`,
      transition: "transform 150ms"
    } })),
    en2 ? on ? "On" : "Off" : on ? "已开启" : "已关闭"
  ), /* @__PURE__ */ import_react8.default.createElement("span", { style: agyRowStyles.hint }, hint)), saveFailed === "set-visibility" && /* @__PURE__ */ import_react8.default.createElement("span", { role: "alert", style: styles.error }, en2 ? "Could not save model visibility. Please retry." : "无法保存模型显示设置，请重试。"));
  const editor = (onClose, t2) => /* @__PURE__ */ import_react8.default.createElement(AgyModels, { ...{ models, en: en2, busy: busy || !ready, saveFailed, save, onClose, t: t2, note } });
  const oar = /* @__PURE__ */ import_react8.default.createElement(AgyOar, { key: email, email, cache: recentPage, note, rpc, models: nativeSelection(models, data?.oarModels), en: en2, loading, failed: data === null });
  return { editor, visibility, oar, headerExtra, scanning, en: en2, email, connected, status, rows, busy, version: data?.version };
}
function AgyModels({ models, en: en2, busy, saveFailed, save, onClose, t, note }) {
  const { dialog } = useManagerDialog();
  const title = import_react8.default.useId();
  const [query, setQuery] = import_react8.default.useState("");
  const hidden = models.filter((m) => m.hidden).map((m) => m.id);
  const matches2 = models.filter((m) => `${m.label} ${m.id}`.toLowerCase().includes(query.trim().toLowerCase()));
  const search = en2 ? "Search models" : "搜索模型";
  return /* @__PURE__ */ import_react8.default.createElement(
    "dialog",
    {
      ref: dialog,
      className: "dsh-subscription-manager",
      "aria-labelledby": title,
      onClose,
      style: { width: 900, maxWidth: "calc(100vw - 32px)", maxHeight: "calc(100dvh - 32px)", overflow: "auto" }
    },
    /* @__PURE__ */ import_react8.default.createElement("div", { "data-agy-models": "", style: { ...dialogLayout.stack, padding: 20 } }, /* @__PURE__ */ import_react8.default.createElement("header", { style: { ...dialogLayout.actions, justifyContent: "space-between" } }, /* @__PURE__ */ import_react8.default.createElement("h2", { id: title, style: { margin: 0 } }, t("accountsTitle", { provider: "Antigravity CLI" })), /* @__PURE__ */ import_react8.default.createElement("button", { type: "button", autoFocus: true, onClick: onClose }, t("imageClose"))), /* @__PURE__ */ import_react8.default.createElement("p", null, en2 ? "Checked models are available to subagents. For main chats, turn on Main chat access on the Antigravity CLI card." : "勾选的模型供子智能体使用。如需在主会话中使用，请打开 Antigravity CLI 卡片上的「主会话接入」开关。"), /* @__PURE__ */ import_react8.default.createElement("strong", null, en2 ? "Models" : "模型列表", " · ", models.length - hidden.length, "/", models.length), saveFailed === "set-visibility" && /* @__PURE__ */ import_react8.default.createElement("div", { role: "alert" }, en2 ? "Could not save visibility. Retry or refresh." : "模型显隐保存失败，请重试或刷新。"), note && /* @__PURE__ */ import_react8.default.createElement("small", null, note), !models.length ? /* @__PURE__ */ import_react8.default.createElement("small", null, en2 ? "No models available" : "暂无可用模型") : /* @__PURE__ */ import_react8.default.createElement(import_react8.default.Fragment, null, /* @__PURE__ */ import_react8.default.createElement("div", { style: { display: "flex", gap: 6, flexWrap: "wrap" } }, /* @__PURE__ */ import_react8.default.createElement("input", { "data-agy-search": "", type: "search", "aria-label": search, placeholder: search, value: query, onChange: (e) => setQuery(e.target.value) }), /* @__PURE__ */ import_react8.default.createElement("button", { type: "button", disabled: busy || !hidden.length, onClick: () => save([]) }, en2 ? "Show all" : "恢复全部"), /* @__PURE__ */ import_react8.default.createElement("button", { type: "button", disabled: busy || hidden.length === models.length, onClick: () => save(models.map((m) => m.id)) }, en2 ? "Hide all" : "全部隐藏")), !matches2.length && /* @__PURE__ */ import_react8.default.createElement("small", null, en2 ? "No matching models" : "没有匹配的模型"), matches2.map(({ id, label, hidden: off, efforts }) => /* @__PURE__ */ import_react8.default.createElement("label", { key: id, style: { display: "flex", gap: 8, alignItems: "center" } }, /* @__PURE__ */ import_react8.default.createElement(
      "input",
      {
        type: "checkbox",
        role: "switch",
        checked: !off,
        disabled: busy,
        "aria-label": label,
        onChange: () => save(off ? hidden.filter((key) => key !== id) : [...hidden, id])
      }
    ), /* @__PURE__ */ import_react8.default.createElement("span", { className: "dsh-subscription-model-name" }, label, /* @__PURE__ */ import_react8.default.createElement("span", { className: "dsh-subscription-model-id" }, "ID: ", id), !!efforts?.length && /* @__PURE__ */ import_react8.default.createElement("small", null, en2 ? "Reasoning: " : "推理档位：", efforts.join(" · ")))))))
  );
}
function Agy({ rpc, t, sessionId, model, pill, locked }) {
  const { data, busy, load } = useAgy({ rpc, sessionId, model, pill });
  const last = data?.last;
  const outcome = data?.running ? "running" : last?.outcome;
  const phase = data?.running && ["connecting", "generating", "tool", "approval", "blocked", "delegating", "responding"].includes(last?.phase) && last.phase;
  const count = last?.toolCount;
  const receipt = outcome && [
    t(phase ? "agyPhase_" + phase : "agy_" + outcome),
    Number.isSafeInteger(count) && count >= 0 && `${t("agyToolCount")}: ${count}`,
    last?.model,
    last?.errorReason
  ].filter(Boolean).join(" · ");
  if (pill) return receipt ? /* @__PURE__ */ import_react8.default.createElement("span", { className: "mdk-chat-status-text", "data-model-deck-native-status": "agy", title: String(last?.at ?? "") }, "agy · ", receipt, data?.stale && ` · ${warning(t)}`) : null;
  const unknown = t("agyUnknown");
  return /* @__PURE__ */ import_react8.default.createElement("section", { "data-agy": "", style: { display: "flex", flexWrap: "wrap", gap: 8, padding: 10, alignItems: "center", overflowWrap: "anywhere", fontSize: "13px" } }, /* @__PURE__ */ import_react8.default.createElement("strong", null, "Antigravity CLI ", data?.version, " ", model), /* @__PURE__ */ import_react8.default.createElement("span", { role: "status" }, !data ? data === null ? t("agyFailed") : "…" : [
    data.stale && warning(t),
    data.available ? t("agyAvailable") : t("agyGuide"),
    data.reason === "identity_unknown" ? unknown : data.reason,
    t("agyLogin") + ": " + (data.login === "已登录" && t("language") === "en" ? "Signed in" : data.login || unknown),
    !data.quota && t("agyQuota") + ": " + unknown,
    data.models?.length ? t("agyModels") + ": " + data.models.length : null,
    sessionId && t(data.bound ? "agyBound" : "agyNew"),
    sessionId && receipt
  ].filter(Boolean).join(" · ")), data?.quota && /* @__PURE__ */ import_react8.default.createElement("div", { style: { width: "100%", display: "grid", gap: 5, gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,225px),1fr))" } }, data.quota.split("\n").map((line2, index) => {
    const match = /^(.+) 剩余 (\d+(?:\.\d+)?)%(?: · 重置 (.+))?$/.exec(line2);
    if (!match || +match[2] > 100) return /* @__PURE__ */ import_react8.default.createElement("span", { key: index }, line2);
    const [, name, percent2, reset] = match;
    const en2 = t("language") === "en";
    return /* @__PURE__ */ import_react8.default.createElement("div", { key: index }, name, " · ", en2 ? "Remaining" : "剩余", " ", percent2, "%", /* @__PURE__ */ import_react8.default.createElement("progress", { "aria-label": name, style: { width: "100%", display: "block", height: 6 }, max: 100, value: percent2 }), reset && /* @__PURE__ */ import_react8.default.createElement("small", null, en2 ? "Resets" : "重置", " ", isNaN(Date.parse(reset)) ? reset : new Date(reset).toLocaleString(en2 ? "en" : "zh")));
  })), sessionId && /* @__PURE__ */ import_react8.default.createElement("div", null, t("agyBoundary")), /* @__PURE__ */ import_react8.default.createElement("button", { type: "button", "data-model-deck-source-action": "refresh", disabled: busy, onClick: () => load("refresh") }, t("agyRefresh")), sessionId && /* @__PURE__ */ import_react8.default.createElement(
    "button",
    {
      type: "button",
      "data-model-deck-source-action": "reset",
      disabled: locked || busy || !model || !data?.bound || data.running,
      onClick: () => {
        if (window.confirm(t("agyConfirm"))) load("reset");
      }
    },
    t("agyReset")
  ));
}

// ui/CodeBuddy.jsx
var import_react9 = __toESM(require("react"), 1);

// ui/codebuddy-status.js
async function queryStatus(rpc, signal) {
  try {
    const result = await rpc.call("/model-deck-codebuddy", "codebuddyStatus", {}, signal);
    return result?.ok === true && Array.isArray(result.value) ? result.value : null;
  } catch {
    return null;
  }
}
async function queryIdentity(rpc, region, signal) {
  try {
    const result = await rpc.call("/model-deck-codebuddy", "codebuddyIdentity", { region }, signal);
    const name = result?.value?.name;
    return !signal.aborted && result?.ok === true && typeof name === "string" && name.trim() ? name : null;
  } catch {
    return null;
  }
}
async function openTerminal(rpc, region) {
  try {
    const result = await rpc.call("/model-deck-codebuddy", "codebuddyLogin", { region });
    return result?.ok === true && result.value?.ok === true;
  } catch {
    return false;
  }
}
function creditDetails({ quotaState, state, plan, remaining, total, unlimited, quotaAt }, en2) {
  if (quotaState === "expired" || state === "expired") return [en2 ? "Login expired. Sign in again." : "登录已过期，请重新登录。"];
  if (quotaState === "mismatch") return [en2 ? "Account mismatch. Credits hidden." : "账号不匹配，已隐藏积分。"];
  if (quotaState === "unsupported") return [en2 ? "Online credit checks are not supported." : "暂不支持在线查询积分。"];
  const unavailable = en2 ? "Credits unavailable" : "积分暂不可用";
  if (quotaState !== "ok") return quotaState ? [unavailable] : [];
  const balance = unlimited === true ? [en2 ? "Unlimited credits" : "积分不限量"] : [
    Number.isFinite(remaining) && `${en2 ? "Credits remaining" : "剩余积分"} ${remaining}`,
    Number.isFinite(total) && `${en2 ? "Total credits" : "总积分"} ${total}`
  ].filter(Boolean);
  return [
    typeof plan === "string" && plan && `${en2 ? "Plan" : "套餐"}: ${plan}`,
    ...balance.length ? balance : [unavailable],
    Number.isFinite(quotaAt) && Number.isFinite(new Date(quotaAt).getTime()) && `${en2 ? "Credits updated" : "积分更新时间"}: ${new Date(quotaAt).toLocaleString(en2 ? "en" : "zh")}`
  ];
}
function regionRows(rows, en2) {
  const states = en2 ? { cached: "Cached", missing: "No record", expired: "Expired" } : { cached: "本地缓存", missing: "无记录", expired: "已过期" };
  return ["intl", "cn"].filter((id) => rows?.some((item) => item?.region === id)).map((region) => {
    const row = rows.find((item) => item?.region === region) ?? {};
    const { account, observedAt } = row;
    const details = [
      row.state !== "expired" && (Object.hasOwn(states, row.state) ? states[row.state] : en2 ? "Unknown" : "未知"),
      ...creditDetails(row, en2),
      typeof row.model === "string" && row.model && `${en2 ? "Current model" : "当前模型"}: ${row.model}`,
      Number.isFinite(observedAt) && `${en2 ? "Login record updated" : "登录记录更新时间"}: ${new Date(observedAt).toLocaleString(en2 ? "en" : "zh")}`
    ].filter(Boolean).join(" · ");
    const label = region === "intl" ? en2 ? "International" : "国际版" : en2 ? "China" : "国内版";
    const models = Array.isArray(row.models) ? row.models.filter((m) => typeof m === "string" && m.trim()) : [];
    const { remaining, total, quotaState, state } = row;
    const expired = state === "expired" || quotaState === "expired";
    const percent2 = !expired && quotaState === "ok" && !row.unlimited && Number.isFinite(remaining) && Number.isFinite(total) && total > 0 ? Math.max(0, Math.min(100, remaining / total * 100)) : null;
    const connected = !expired && quotaState !== "mismatch" && (state === "cached" || quotaState === "ok");
    const title = typeof account === "string" && account || (expired ? states.expired : states[state] || label);
    return { region, label, details, title, connected, percent: percent2, enabled: row.canLaunch === true, models, model: row.model ?? null };
  });
}
async function saveModel(rpc, { region, model: expectedModel, models }, model) {
  if (!models.includes(model) || model === expectedModel) return false;
  try {
    const result = await rpc.call("/model-deck-codebuddy", "codebuddySetModel", { region, model, expectedModel });
    return result?.ok === true && result.value?.ok === true;
  } catch {
    return false;
  }
}

// ui/CodeBuddy.jsx
var line = { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" };
function DefaultModel({ rpc, en: en2, row, busy, setBusy, onSaved }) {
  const { model, models, label } = row;
  const [choice, select] = import_react9.default.useState(models.includes(model) ? model : "");
  const [failed, fail] = import_react9.default.useState(false);
  async function save() {
    fail(false);
    setBusy(true);
    if (await saveModel(rpc, row, choice)) onSaved(choice);
    else fail(true);
    setBusy(false);
  }
  return /* @__PURE__ */ import_react9.default.createElement(import_react9.default.Fragment, null, /* @__PURE__ */ import_react9.default.createElement("label", { style: { minWidth: 0, maxWidth: "100%" } }, en2 ? "Default model" : "默认模型", " ", /* @__PURE__ */ import_react9.default.createElement(
    "select",
    {
      "aria-label": `${label} · ${en2 ? "Default model" : "默认模型"}`,
      style: { maxWidth: "min(180px, 100%)", font: "inherit", colorScheme: "inherit" },
      value: choice,
      disabled: busy,
      onChange: (e) => {
        fail(false);
        select(e.target.value);
      }
    },
    !choice && /* @__PURE__ */ import_react9.default.createElement("option", { disabled: true, value: "" }, en2 ? "Select" : "请选择"),
    models.map((m) => /* @__PURE__ */ import_react9.default.createElement("option", { key: m, value: m }, m))
  )), /* @__PURE__ */ import_react9.default.createElement("button", { style: { font: "inherit", maxWidth: "100%", colorScheme: "inherit" }, type: "button", disabled: busy || !choice || choice === model, onClick: save }, en2 ? "Save" : "保存"), failed && /* @__PURE__ */ import_react9.default.createElement("span", { role: "alert" }, en2 ? "Save failed. Refresh and retry." : "保存失败，请刷新后重试。"));
}
function useCodeBuddyPage(rpc, en2) {
  const [rows, setRows] = import_react9.default.useState();
  const [revision, refresh] = import_react9.default.useReducer((n) => n + 1, 0);
  const [opening, setOpening] = import_react9.default.useState(false);
  const [opened, setOpened] = import_react9.default.useState();
  const [loading, load] = import_react9.default.useState(false);
  const [failed, fail] = import_react9.default.useState(false);
  import_react9.default.useEffect(() => {
    const controller = new AbortController();
    load(true);
    setOpened(void 0);
    queryStatus(rpc, controller.signal).then((result) => {
      if (controller.signal.aborted) return;
      if (result) setRows(result);
      fail(!result);
      load(false);
    });
    return () => controller.abort();
  }, [rpc, revision]);
  async function launch(region) {
    setOpening(true);
    setOpened(void 0);
    setOpened(await openTerminal(rpc, region));
    setOpening(false);
  }
  const login = en2 ? "Open login terminal" : "打开登录终端";
  const regions = regionRows(rows, en2);
  if (!regions.length) return null;
  const busy = opening || loading;
  return {
    connected: regions.some((row) => row.connected),
    render: ({ handle, styles: styles4, usageBarColor, cardRef }) => /* @__PURE__ */ import_react9.default.createElement(
      "section",
      {
        key: "deck-codebuddy",
        ref: cardRef,
        tabIndex: -1,
        "data-provider-id": "deck-codebuddy",
        "data-subscription-provider": "deck-codebuddy",
        className: "dsh-subscription-settings-card dsh-subscription-provider-card",
        style: { ...styles4.card, minWidth: 0, overflowWrap: "anywhere" }
      },
      /* @__PURE__ */ import_react9.default.createElement("div", { className: "dsh-subscription-provider-header" }, /* @__PURE__ */ import_react9.default.createElement("div", { className: "dsh-subscription-provider-identity" }, /* @__PURE__ */ import_react9.default.createElement("div", { style: { ...styles4.cardHeader, flexWrap: "wrap" } }, /* @__PURE__ */ import_react9.default.createElement("span", { "aria-hidden": "true", style: { ...styles4.dot, background: regions.some((r) => r.connected) ? usageBarColor(0) : usageBarColor(NaN) } }), handle), /* @__PURE__ */ import_react9.default.createElement("p", { role: "status", style: styles4.statusLine }, failed ? en2 ? "Refresh failed · Previous data" : "刷新失败 · 显示上次数据" : en2 ? "Local accounts · Online credits on open or refresh" : "本地账号 · 打开或刷新时在线查询积分")), /* @__PURE__ */ import_react9.default.createElement("button", { type: "button", disabled: busy, onClick: () => {
        load(true);
        refresh();
      } }, loading ? "…" : en2 ? "Refresh" : "刷新")),
      regions.map((row) => /* @__PURE__ */ import_react9.default.createElement(
        Region,
        {
          ready: !loading && !failed,
          revision,
          key: row.region,
          usageBarColor,
          ...{ row, rpc, styles: styles4, en: en2, busy, login },
          setBusy: setOpening,
          launch: () => launch(row.region),
          onSaved: (model) => setRows((list) => list.map((item) => item.region === row.region ? { ...item, model } : item))
        }
      )),
      opened === true && /* @__PURE__ */ import_react9.default.createElement("div", { role: "status" }, en2 ? "Terminal launch requested. Authorization is not confirmed. Run /login in the terminal or follow its prompts, then refresh here." : "仅已请求打开终端，不代表授权成功。请在终端输入 /login 或按提示完成登录，再回到这里刷新。"),
      opened === false && /* @__PURE__ */ import_react9.default.createElement("div", { role: "alert" }, en2 ? "Could not open the terminal." : "无法打开登录终端。")
    )
  };
}
function ExpandedName({ rpc, region, fallback }) {
  const [name, setName] = import_react9.default.useState(null);
  import_react9.default.useEffect(() => {
    const controller = new AbortController();
    queryIdentity(rpc, region, controller.signal).then((value) => {
      if (!controller.signal.aborted) setName(value);
    });
    return () => controller.abort();
  }, [rpc, region]);
  return name ?? fallback;
}
function Region({ ready, revision, usageBarColor, row, rpc, styles: styles4, en: en2, busy, login, setBusy, launch, onSaved }) {
  const [open, toggle] = import_react9.default.useReducer((value) => !value, false);
  const id = import_react9.default.useId();
  const group = `deck-codebuddy-${row.region}`;
  const { percent: percent2 } = row;
  return /* @__PURE__ */ import_react9.default.createElement("div", { className: "dsh-subscription-account-group", "data-account-group": group, "data-expanded": String(open) }, /* @__PURE__ */ import_react9.default.createElement("button", { type: "button", className: "dsh-subscription-account-summary", "data-account-toggle": group, "aria-expanded": open, "aria-controls": id, onClick: toggle }, /* @__PURE__ */ import_react9.default.createElement("span", { className: "dsh-subscription-account-summary-main", style: { minWidth: 0 } }, /* @__PURE__ */ import_react9.default.createElement("span", { className: "dsh-subscription-account-summary-name", style: { whiteSpace: "normal", overflowWrap: "anywhere", minWidth: 0 } }, row.label, " · ", open && ready ? /* @__PURE__ */ import_react9.default.createElement(ExpandedName, { key: revision, rpc, region: row.region, fallback: row.title }) : row.title, percent2 !== null && ` · ${en2 ? "Remaining" : "剩余"} ${Math.round(percent2)}%`)), /* @__PURE__ */ import_react9.default.createElement("span", { "aria-hidden": "true" }, open ? "▾" : "▸")), open && /* @__PURE__ */ import_react9.default.createElement("div", { className: "dsh-subscription-account-details", id }, /* @__PURE__ */ import_react9.default.createElement("small", { style: styles4.statusLine }, row.details), percent2 !== null && /* @__PURE__ */ import_react9.default.createElement("div", { style: styles4.usageRow }, /* @__PURE__ */ import_react9.default.createElement("div", { style: styles4.usageMeta }, /* @__PURE__ */ import_react9.default.createElement("span", null, en2 ? "Credits remaining" : "剩余积分"), /* @__PURE__ */ import_react9.default.createElement("span", null, Math.round(percent2), "%")), /* @__PURE__ */ import_react9.default.createElement("div", { style: styles4.usageTrack, "aria-hidden": "true" }, /* @__PURE__ */ import_react9.default.createElement("div", { style: { ...styles4.usageFill, width: `${percent2}%`, background: usageBarColor(100 - percent2) } }))), /* @__PURE__ */ import_react9.default.createElement("div", { style: line }, row.models.length > 0 && /* @__PURE__ */ import_react9.default.createElement(DefaultModel, { key: JSON.stringify([row.model, row.models]), ...{ rpc, en: en2, row, busy, setBusy, onSaved } }), row.enabled && /* @__PURE__ */ import_react9.default.createElement("button", { type: "button", disabled: busy, "aria-label": `${row.label} · ${login}`, onClick: launch }, login))));
}

// ui/main.jsx
var import_react14 = __toESM(require("react"), 1);

// ui/Deck.jsx
var import_react10 = __toESM(require("react"), 1);
var custom = { id: "custom", name: "", baseUrl: "", models: [] };
function groupName(group, t) {
  if (/^(cn|china|domestic)$/i.test(group)) return t("domestic");
  if (/^(intl|international|global|overseas|foreign|us)$/i.test(group)) return t("global");
  if (/^local$/i.test(group)) return t("local");
  return group || t("other");
}
function matches(query, ...fields) {
  const text2 = fields.join(" ").toLowerCase();
  return query.trim().toLowerCase().split(/\s+/).every((part) => text2.includes(part));
}
function groups(items, classify, t) {
  const result = /* @__PURE__ */ new Map();
  for (const item of items) {
    const name = groupName(classify(item), t);
    if (!result.has(name)) result.set(name, []);
    result.get(name).push(item);
  }
  return [...result];
}
function newProvider(preset, providers) {
  let name = preset.id === custom.id ? "" : preset.name;
  for (let n = 2; name && providers.some((p) => p.name === name); n++) {
    name = `${preset.name} ${n}`;
  }
  return { preset: preset.id, name, baseUrl: preset.baseUrl, hidden: false, models: [] };
}
function urlProblem(value, hasKey, t) {
  let url;
  try {
    url = new URL(value);
  } catch {
    return t("urlRequired");
  }
  if (!/^https?:\/\//i.test(value) || /[\s\\?#]/.test(value) || url.username || url.password) {
    return t("urlInvalid");
  }
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (url.protocol === "http:" && !local) return t("https");
  if (/\/chat\/completions(?:\/|$)/i.test(url.pathname)) {
    return t("path");
  }
  if (!local && !hasKey) return t("required");
}
function savePayload(revision, draft, key) {
  const { id, name, preset, baseUrl, hidden, models } = draft;
  const provider = { name: name.trim(), preset, baseUrl: baseUrl.trim(), hidden, models };
  if (id != null) provider.id = id;
  const payload = { action: "save", revision, provider };
  if (key?.trim()) payload.key = key.trim();
  if (draft.clearKey && !payload.key) payload.clearKey = true;
  return payload;
}
function appendModel(models, id) {
  if (!id || models.some((m) => m.id === id)) return models;
  return [...models, { id, hidden: false }];
}
function toggleModel(models, id) {
  return models.map((m) => m.id === id ? { ...m, hidden: !m.hidden } : m);
}
function Icon({ name }) {
  const paths = {
    plus: "M4 12h16M12 4v16",
    back: "M10 5l-7 7 7 7M3 12h18",
    next: "M9 5l7 7-7 7",
    tick: "M4 12l5 5L20 6",
    search: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6",
    stack: "M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5",
    refresh: "M20 10a8 8 0 1 0-1 7M20 4v6h-6"
  };
  return /* @__PURE__ */ import_react10.default.createElement(
    "svg",
    {
      width: "16",
      height: "16",
      viewBox: "0 0 24 24",
      fill: "none",
      "aria-hidden": "true",
      stroke: "currentColor",
      strokeWidth: "1.8",
      strokeLinecap: "round",
      strokeLinejoin: "round"
    },
    /* @__PURE__ */ import_react10.default.createElement("path", { d: paths[name] })
  );
}
function Button({ children, ...props }) {
  return /* @__PURE__ */ import_react10.default.createElement("button", { type: "button", ...props }, children);
}
function Search({ value, setValue, label }) {
  return /* @__PURE__ */ import_react10.default.createElement("label", { className: "finder line" }, /* @__PURE__ */ import_react10.default.createElement(Icon, { name: "search" }), /* @__PURE__ */ import_react10.default.createElement(
    "input",
    {
      type: "search",
      placeholder: label,
      "aria-label": label,
      value,
      onChange: (event) => setValue(event.target.value)
    }
  ));
}
function Catalog({ t, presets: presets2, choose, cancel }) {
  const [query, setQuery] = import_react10.default.useState("");
  const found = presets2.filter((p) => p.id !== custom.id && matches(
    query,
    p.name,
    p.id,
    p.keywords,
    groupName(p.group, t),
    p.baseUrl,
    ...p.models
  ));
  return /* @__PURE__ */ import_react10.default.createElement(import_react10.default.Fragment, null, /* @__PURE__ */ import_react10.default.createElement("div", { className: "line wrap" }, /* @__PURE__ */ import_react10.default.createElement(Button, { className: "plain", onClick: cancel }, /* @__PURE__ */ import_react10.default.createElement(Icon, { name: "back" }), t("back")), /* @__PURE__ */ import_react10.default.createElement("strong", { className: "grow title" }, t("addProvider")), /* @__PURE__ */ import_react10.default.createElement(Button, { onClick: () => choose(custom) }, /* @__PURE__ */ import_react10.default.createElement(Icon, { name: "plus" }), t("custom"))), /* @__PURE__ */ import_react10.default.createElement(Search, { value: query, setValue: setQuery, label: t("search") }), /* @__PURE__ */ import_react10.default.createElement("div", { className: "note" }, t("presets")), !found.length && /* @__PURE__ */ import_react10.default.createElement("div", { className: "empty" }, t("noPreset")), groups(found, (p) => p.group, t).map(([group, entries]) => /* @__PURE__ */ import_react10.default.createElement("div", { key: group }, /* @__PURE__ */ import_react10.default.createElement("div", { className: "caption" }, group, " · ", entries.length), /* @__PURE__ */ import_react10.default.createElement("div", { className: "directory" }, entries.map((p) => /* @__PURE__ */ import_react10.default.createElement(Button, { className: "plain option", key: p.id, onClick: () => choose(p) }, /* @__PURE__ */ import_react10.default.createElement("span", { className: "grow" }, /* @__PURE__ */ import_react10.default.createElement("strong", null, p.name), /* @__PURE__ */ import_react10.default.createElement("span", { className: "note clip" }, (query.trim() && p.models.some((id) => matches(query, id)) ? p.models.filter((id) => matches(query, id)) : p.models).slice(0, 2).join(" · ") || p.baseUrl)), /* @__PURE__ */ import_react10.default.createElement(Icon, { name: "next" })))))));
}
function Editor({ t, initial, preset, cancel, save, remove, error, busy }) {
  const [draft, setDraft] = import_react10.default.useState(initial);
  const [input, setInput] = import_react10.default.useState("");
  const [confirm, setConfirm] = import_react10.default.useState(false);
  const [issue, setIssue] = import_react10.default.useState("");
  const secret = import_react10.default.useRef(null);
  const editing = initial.id != null;
  const changed = editing && draft.baseUrl.trim() !== initial.baseUrl;
  const { models } = draft;
  const pending = input.trim();
  const selected = new Set(models.map((m) => m.id));
  const duplicate = selected.has(pending);
  const examples = [...new Set(preset.models)];
  function patch(fields) {
    setIssue("");
    setDraft({ ...draft, ...fields });
  }
  function add() {
    if (!pending || duplicate) return;
    patch({ models: appendModel(models, pending) });
    setInput("");
  }
  function submit() {
    const key = secret.current.value.trim();
    const next = appendModel(models, pending);
    const problem = !draft.name.trim() && t("nameRequired") || urlProblem(draft.baseUrl.trim(), key || !changed && initial.hasKey && !draft.clearKey, t) || !next.length && t("one");
    if (problem) return setIssue(problem);
    save({ ...draft, models: next }, key);
  }
  return /* @__PURE__ */ import_react10.default.createElement(import_react10.default.Fragment, null, /* @__PURE__ */ import_react10.default.createElement("div", { className: "line wrap" }, /* @__PURE__ */ import_react10.default.createElement(Button, { className: "plain", onClick: cancel }, /* @__PURE__ */ import_react10.default.createElement(Icon, { name: "back" }), t("back")), /* @__PURE__ */ import_react10.default.createElement("strong", { className: "title grow" }, editing ? t("editProvider") : t("addProvider")), /* @__PURE__ */ import_react10.default.createElement("span", { className: "note" }, preset.id === custom.id ? t("custom") : preset.name, initial.hidden && t("hiddenTag"))), /* @__PURE__ */ import_react10.default.createElement("label", null, t("base"), /* @__PURE__ */ import_react10.default.createElement(
    "input",
    {
      className: "mono",
      value: draft.baseUrl,
      spellCheck: false,
      autoComplete: "off",
      placeholder: "https://example.com/v1",
      onChange: (e) => {
        secret.current.value = "";
        patch({ baseUrl: e.target.value });
      }
    }
  ), /* @__PURE__ */ import_react10.default.createElement("span", { className: "note" }, t("baseHint")), changed && /* @__PURE__ */ import_react10.default.createElement("span", { className: "danger" }, t("changed"))), /* @__PURE__ */ import_react10.default.createElement("div", { className: "fields" }, /* @__PURE__ */ import_react10.default.createElement("label", null, t("provider"), /* @__PURE__ */ import_react10.default.createElement("input", { value: draft.name, placeholder: t("name"), onChange: (e) => patch({ name: e.target.value }) })), /* @__PURE__ */ import_react10.default.createElement("label", null, t("key"), /* @__PURE__ */ import_react10.default.createElement(
    "input",
    {
      type: "password",
      ref: secret,
      autoComplete: "new-password",
      spellCheck: false,
      onChange: () => setIssue(""),
      placeholder: changed ? t("keyHint") : initial.hasKey ? t("keep") : t("keyHint")
    }
  ))), initial.hasKey && !changed && !urlProblem(draft.baseUrl.trim(), false, t) && /* @__PURE__ */ import_react10.default.createElement("label", null, /* @__PURE__ */ import_react10.default.createElement("input", { type: "checkbox", checked: !!draft.clearKey, onChange: (e) => patch({ clearKey: e.target.checked }) }), t("clear")), /* @__PURE__ */ import_react10.default.createElement("div", { className: "line rule wrap" }, /* @__PURE__ */ import_react10.default.createElement("strong", null, t("models"), models.length), /* @__PURE__ */ import_react10.default.createElement("span", { className: "note" }, t("hideHint"))), examples.length > 0 && /* @__PURE__ */ import_react10.default.createElement("div", { className: "line wrap samples" }, /* @__PURE__ */ import_react10.default.createElement("span", { className: "note" }, t("examples")), examples.map((id) => /* @__PURE__ */ import_react10.default.createElement(Button, { key: id, "aria-pressed": selected.has(id), onClick: () => patch({
    models: selected.has(id) ? models.filter((m) => m.id !== id) : appendModel(models, id)
  }) }, /* @__PURE__ */ import_react10.default.createElement(Icon, { name: selected.has(id) ? "tick" : "plus" }), /* @__PURE__ */ import_react10.default.createElement("span", null, id)))), /* @__PURE__ */ import_react10.default.createElement("div", { className: "line" }, /* @__PURE__ */ import_react10.default.createElement(
    "input",
    {
      className: "mono grow",
      placeholder: t("idHint"),
      "aria-label": t("id"),
      spellCheck: false,
      value: input,
      onChange: (e) => setInput(e.target.value),
      onKeyDown: (e) => {
        if (e.key === "Enter" && !e.nativeEvent.isComposing) {
          e.preventDefault();
          add();
        }
      }
    }
  ), /* @__PURE__ */ import_react10.default.createElement(Button, { disabled: !pending || duplicate, onClick: add }, duplicate ? t("added") : t("addModel"))), models.length > 0 ? /* @__PURE__ */ import_react10.default.createElement("div", null, models.map((m) => /* @__PURE__ */ import_react10.default.createElement("div", { className: "line row", key: m.id }, /* @__PURE__ */ import_react10.default.createElement("span", { className: "grow mono" + (m.hidden ? " muted" : "") }, m.id, m.hidden && t("hiddenTag")), /* @__PURE__ */ import_react10.default.createElement("label", { className: "note" }, t("tokens"), " ", /* @__PURE__ */ import_react10.default.createElement(
    "input",
    {
      type: "number",
      min: 1024,
      max: 1e8,
      placeholder: t("estimate"),
      style: { width: 132 },
      "aria-label": `${m.id} ${t("context")}`,
      value: m.contextWindow ?? "",
      onChange: (e) => {
        const contextWindow = e.target.value === "" ? void 0 : Number(e.target.value);
        patch({ models: models.map((row) => row.id === m.id ? { ...row, contextWindow } : row) });
      }
    }
  )), /* @__PURE__ */ import_react10.default.createElement(Button, { className: "plain", onClick: () => patch({ models: toggleModel(models, m.id) }) }, m.hidden ? t("restore") : t("hide")), /* @__PURE__ */ import_react10.default.createElement(
    Button,
    {
      className: "plain danger",
      "aria-label": `${t("deleteModel")} ${m.id}`,
      onClick: () => patch({ models: models.filter((item) => item.id !== m.id) })
    },
    t("delete")
  )))) : /* @__PURE__ */ import_react10.default.createElement("div", { className: "note" }, editing ? t("keepOne") : t("choose")), (issue || error) && /* @__PURE__ */ import_react10.default.createElement("div", { role: "alert", className: "danger" }, issue || error), confirm ? /* @__PURE__ */ import_react10.default.createElement("div", { className: "line rule wrap", role: "alert" }, /* @__PURE__ */ import_react10.default.createElement("span", { className: "grow" }, t("warning", { name: initial.name })), /* @__PURE__ */ import_react10.default.createElement(Button, { onClick: () => setConfirm(false) }, t("cancel")), /* @__PURE__ */ import_react10.default.createElement(Button, { className: "danger", onClick: () => remove(initial.id) }, t("confirm"))) : /* @__PURE__ */ import_react10.default.createElement("div", { className: "line rule wrap" }, /* @__PURE__ */ import_react10.default.createElement("div", { className: "grow" }, editing && /* @__PURE__ */ import_react10.default.createElement(Button, { className: "plain danger", onClick: () => {
    setIssue("");
    setConfirm(true);
  } }, t("remove"))), /* @__PURE__ */ import_react10.default.createElement(Button, { onClick: cancel }, t("cancel")), /* @__PURE__ */ import_react10.default.createElement(Button, { className: "primary", onClick: submit, disabled: !models.length && !pending }, busy ? t("saving") : t("save"))));
}
function Library({ data, busy, error, refresh, ...props }) {
  const { t } = props;
  return /* @__PURE__ */ import_react10.default.createElement(import_react10.default.Fragment, null, /* @__PURE__ */ import_react10.default.createElement("fieldset", { disabled: busy, "aria-busy": busy }, error && /* @__PURE__ */ import_react10.default.createElement("div", { className: "line wrap", role: "alert" }, /* @__PURE__ */ import_react10.default.createElement("span", { className: "danger grow" }, error), /* @__PURE__ */ import_react10.default.createElement(Button, { onClick: refresh }, t("reload"))), data ? /* @__PURE__ */ import_react10.default.createElement(Providers, { ...props, providers: data.providers, refresh }) : busy && /* @__PURE__ */ import_react10.default.createElement("div", { className: "note", role: "status" }, t("loading"))));
}
function Providers({ t, providers, presets: presets2, add, edit, update, refresh, hidden, switchView, status }) {
  const [query, setQuery] = import_react10.default.useState("");
  const catalog = new Map(presets2.map((p) => [p.id, p]));
  const mine = providers.filter((p) => !p.hidden);
  const archived = providers.filter((p) => p.hidden || p.models.some((m) => m.hidden));
  const found = (hidden ? archived : mine).filter((p) => {
    const preset = catalog.get(p.preset);
    return matches(
      query,
      p.name,
      p.baseUrl,
      preset?.name,
      preset?.keywords,
      groupName(preset?.group, t),
      ...p.models.filter((m) => !hidden || p.hidden || m.hidden).map((m) => m.id)
    );
  });
  return /* @__PURE__ */ import_react10.default.createElement(import_react10.default.Fragment, null, /* @__PURE__ */ import_react10.default.createElement("div", { className: "line wrap" }, /* @__PURE__ */ import_react10.default.createElement("div", { className: "line tabs", role: "group", "aria-label": t("showProviders") }, /* @__PURE__ */ import_react10.default.createElement(Button, { className: "plain", "aria-pressed": !hidden, onClick: () => switchView(false) }, t("providers"), " ", mine.length), /* @__PURE__ */ import_react10.default.createElement(Button, { className: "plain", "aria-pressed": hidden, onClick: () => switchView(true) }, t("hidden"), " ", archived.length)), /* @__PURE__ */ import_react10.default.createElement(Button, { className: "primary", onClick: add }, /* @__PURE__ */ import_react10.default.createElement(Icon, { name: "plus" }), t("addProvider"))), /* @__PURE__ */ import_react10.default.createElement("div", { className: "line" }, /* @__PURE__ */ import_react10.default.createElement(Search, { value: query, setValue: setQuery, label: t("find") }), /* @__PURE__ */ import_react10.default.createElement(Button, { className: "plain", "aria-label": t("refresh"), title: t("refresh"), onClick: refresh }, /* @__PURE__ */ import_react10.default.createElement(Icon, { name: "refresh" }))), status && /* @__PURE__ */ import_react10.default.createElement("div", { className: "note", role: "status" }, status), !found.length ? /* @__PURE__ */ import_react10.default.createElement("div", { className: "empty" }, /* @__PURE__ */ import_react10.default.createElement(Icon, { name: "stack" }), query.trim() ? t("noneFound") : hidden ? t("noneHidden") : t("noneVisible")) : /* @__PURE__ */ import_react10.default.createElement(import_react10.default.Fragment, null, /* @__PURE__ */ import_react10.default.createElement("div", { className: "note" }, hidden ? t("restoreHint") : t("hiddenHint")), groups(found, (p) => catalog.get(p.preset)?.group, t).map(([group, items]) => /* @__PURE__ */ import_react10.default.createElement("div", { key: group }, /* @__PURE__ */ import_react10.default.createElement("div", { className: "caption" }, group, " · ", items.length), items.map((p) => {
    const concealed = p.models.filter((m) => m.hidden);
    const visible = p.models.filter((m) => !m.hidden);
    const partial = hidden && !p.hidden;
    return /* @__PURE__ */ import_react10.default.createElement("div", { className: "entry", key: p.id }, /* @__PURE__ */ import_react10.default.createElement("div", { className: "line wrap" }, /* @__PURE__ */ import_react10.default.createElement("div", { className: "grow summary" }, /* @__PURE__ */ import_react10.default.createElement("strong", null, p.name), /* @__PURE__ */ import_react10.default.createElement("span", { className: "note" }, p.hidden ? t("providerHidden") : `${visible.length}/${p.models.length} ${t("visible")}`), /* @__PURE__ */ import_react10.default.createElement("div", { className: "clip note" }, p.baseUrl)), /* @__PURE__ */ import_react10.default.createElement("div", { className: "line" }, /* @__PURE__ */ import_react10.default.createElement(Button, { onClick: () => edit(p) }, t("edit")), !partial && /* @__PURE__ */ import_react10.default.createElement(Button, { className: "plain", onClick: () => update(
      { ...p, hidden: !p.hidden },
      p.hidden ? t("restored") : t("undo")
    ) }, p.hidden ? t("restore") : t("hide")))), partial ? concealed.map((m) => /* @__PURE__ */ import_react10.default.createElement("div", { className: "line", key: m.id }, /* @__PURE__ */ import_react10.default.createElement("span", { className: "mono muted grow" }, m.id), /* @__PURE__ */ import_react10.default.createElement(Button, { className: "plain", onClick: () => update({ ...p, models: toggleModel(p.models, m.id) }, t("modelRestored")) }, t("restoreModel")))) : /* @__PURE__ */ import_react10.default.createElement("div", { className: "line wrap samples" }, p.models.map((m) => /* @__PURE__ */ import_react10.default.createElement("span", { className: m.hidden ? "muted" : "", key: m.id }, m.id, m.hidden && t("hiddenTag")))));
  })))));
}
function Deck(props) {
  const controls = import_react10.default.useId();
  const [expanded, setExpanded] = import_react10.default.useState(false);
  const [mounted, setMounted] = import_react10.default.useState(false);
  return /* @__PURE__ */ import_react10.default.createElement("section", { className: "mdk" }, /* @__PURE__ */ import_react10.default.createElement("style", null, styles2), /* @__PURE__ */ import_react10.default.createElement(
    Button,
    {
      className: "disclosure",
      "aria-expanded": expanded,
      "aria-controls": controls,
      onClick: () => {
        setMounted(true);
        setExpanded((value) => !value);
      }
    },
    /* @__PURE__ */ import_react10.default.createElement(Icon, { name: "next" }),
    props.t("api")
  ), /* @__PURE__ */ import_react10.default.createElement("div", { id: controls, hidden: !expanded }, mounted && /* @__PURE__ */ import_react10.default.createElement(ApiManager, { ...props })));
}
function ApiManager({ t, request, presets: presets2 = [] }) {
  const [data, setData] = import_react10.default.useState(null);
  const [hidden, setHidden] = import_react10.default.useState(false);
  const [adding, setAdding] = import_react10.default.useState(false);
  const [initial, setInitial] = import_react10.default.useState(null);
  const [busy, setBusy] = import_react10.default.useState(true);
  const [error, setError] = import_react10.default.useState("");
  const [status, setStatus] = import_react10.default.useState("");
  const active = import_react10.default.useRef(false);
  function resetMessages() {
    setError("");
    setStatus("");
  }
  async function run(payload, message) {
    if (active.current) return;
    active.current = true;
    setBusy(true);
    resetMessages();
    try {
      const next = await request(payload);
      setData(next);
      if (initial) {
        setInitial(null);
        setAdding(false);
        if (adding) setHidden(false);
      }
      setStatus(message || "");
    } catch (cause) {
      const text2 = cause?.message || t("failed");
      setError(payload.key ? text2.replaceAll(payload.key, "••••") : text2);
    } finally {
      active.current = false;
      setBusy(false);
    }
  }
  const refresh = () => run({ action: "list" });
  import_react10.default.useEffect(() => {
    refresh();
  }, []);
  return /* @__PURE__ */ import_react10.default.createElement(import_react10.default.Fragment, null, initial || adding ? /* @__PURE__ */ import_react10.default.createElement("fieldset", { disabled: busy, "aria-busy": busy }, initial && error.includes("配置已更新") && /* @__PURE__ */ import_react10.default.createElement(Button, { onClick: refresh }, t("discard")), initial ? /* @__PURE__ */ import_react10.default.createElement(
    Editor,
    {
      t,
      initial,
      preset: presets2.find((p) => p.id === initial.preset) || custom,
      busy,
      error,
      cancel: () => {
        resetMessages();
        setInitial(null);
      },
      save: (draft, key) => run(savePayload(data.revision, draft, key), t("saved")),
      remove: (id) => run({ action: "delete", id, revision: data.revision }, t("deleted"))
    }
  ) : /* @__PURE__ */ import_react10.default.createElement(
    Catalog,
    {
      t,
      presets: presets2,
      cancel: () => setAdding(false),
      choose: (preset) => setInitial(newProvider(preset, data.providers))
    }
  )) : /* @__PURE__ */ import_react10.default.createElement(
    Library,
    {
      t,
      data,
      busy,
      error,
      presets: presets2,
      refresh,
      hidden,
      status: busy ? t("updating") : status,
      switchView: (value) => {
        resetMessages();
        setHidden(value);
      },
      add: () => {
        resetMessages();
        setAdding(true);
      },
      edit: (p) => {
        resetMessages();
        setInitial(p);
      },
      update: (p, message) => run(savePayload(data.revision, p), message)
    }
  ));
}
var styles2 = `
.mdk {
  --ink: var(--dsw-alias-label-primary, CanvasText);
  --muted: var(--dsw-alias-label-secondary, GrayText);
  --edge: var(--dsw-alias-border-l2, color-mix(in srgb, currentColor 16%, transparent));
  --tint: var(--dsw-alias-interactive-bg-hover, color-mix(in srgb, currentColor 6%, transparent));
  --accent: var(--dsw-alias-border-selected, Highlight);
  width:100%; min-width:0; color:var(--ink); font:inherit; font-size:var(--dsh-content-font-size,14px);
  line-height:1.5; overflow-wrap:anywhere; text-align:start;
}
.mdk * { box-sizing:border-box; min-width:0 }
.mdk fieldset { display:flex; flex-direction:column; gap:13px; padding:2px; margin:0; border:0 }
.mdk strong { font-weight:600 }
.mdk .line { display:flex; align-items:center; gap:8px }
.mdk .wrap { flex-wrap:wrap }
.mdk .grow { flex:1 }
.mdk .note, .mdk .caption { color:var(--muted); font-size:.89em }
.mdk .caption { font-weight:600; letter-spacing:.04em; margin:5px 0 }
.mdk .clip { display:block; overflow:hidden; white-space:nowrap; text-overflow:ellipsis }
.mdk .title { font-size:1.1em }
.mdk .rule, .mdk .entry, .mdk .row { border-top:1px solid var(--edge); padding-top:12px }
.mdk .row { padding:4px 0 }
.mdk .entry { display:grid; gap:6px; padding:11px 0 }
.mdk .summary { flex-basis:155px }
.mdk .summary strong { margin-inline-end:10px }
.mdk .fields, .mdk .directory { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr)); gap:10px }
.mdk .directory { gap:2px 12px; border-top:1px solid var(--edge); padding-top:4px }
.mdk :is(input,button) { font:inherit; color:inherit; background:transparent; border:1px solid var(--edge); border-radius:8px; padding:6px 10px }
.mdk button { display:inline-flex; justify-content:center; align-items:center; gap:5px; cursor:pointer; font-size:.94em; max-width:100%; line-height:1.4 }
.mdk button.plain { border-color:transparent; padding:6px 8px }
.mdk button.disclosure { width:100%; justify-content:flex-start; padding:9px 12px; font-weight:600 }
.mdk button.disclosure[aria-expanded=true] { margin-bottom:10px }
.mdk button.disclosure[aria-expanded=true] svg { transform:rotate(90deg) }
.mdk button.option { text-align:start; padding:9px 8px }
.mdk button:enabled:hover, .mdk button[aria-pressed=true] { background:var(--tint) }
.mdk button.primary { background:var(--dsw-alias-button-primary-fill,var(--ink)); color:var(--dsw-alias-label-primary-inverted,Canvas); font-weight:600; padding:7px 12px }
.mdk button.primary:enabled:hover { background:var(--dsw-alias-button-primary-hover,var(--ink)); opacity:.88 }
.mdk button:disabled { opacity:.5; cursor:default }
.mdk button:focus-visible, .mdk input:focus, .mdk .finder:focus-within { outline:2px solid var(--accent); outline-offset:1px }
.mdk svg { flex:none }
.mdk label { display:grid; gap:5px }
.mdk input { width:100% }
.mdk .mono, .mdk .samples { font-family:var(--ds-font-family-code,monospace); font-size:.92em }
.mdk .samples { gap:6px }
.mdk .samples > span:not(.note) { padding:2px 6px; border-radius:5px; background:var(--tint) }
.mdk .samples button { padding:4px 8px; border-radius:7px }
.mdk .samples button[aria-pressed=true] { border-color:var(--accent) }
.mdk .finder { flex:1; gap:0; padding-inline:10px 0; border-radius:9px; background:var(--tint) }
.mdk .finder input { border:none; outline:none; color:var(--ink) }
.mdk .tabs { gap:2px; margin-inline-end:auto; flex-wrap:wrap }
.mdk .tabs button, .mdk .muted, .mdk .finder { color:var(--muted) }
.mdk .tabs button[aria-pressed=true] { color:var(--ink); font-weight:600 }
.mdk .danger { color:var(--dsw-alias-state-error-primary,#c44444) }
.mdk button.danger:enabled:hover { background:var(--dsw-alias-interactive-bg-hover-danger,var(--tint)) }
.mdk .empty { display:grid; justify-items:center; gap:10px; padding:34px 14px; color:var(--muted); text-align:center }
.mdk .empty svg { width:28px; height:28px }
`;

// ui/panel-locale.js
var panelLocale = {
  zh: {
    language: "zh",
    retry: "重试",
    saving: "正在保存…",
    apiError: "无法访问 Model Deck，请刷新页面或检查权限。",
    mountError: "订阅未加载。请检查连接和订阅插件冲突。",
    quotaError: "额度暂不可用",
    agy_ok: "上次成功",
    agy_running: "运行中",
    agy_aborted: "已中止",
    agy_error: "运行失败",
    agyUnknown: "未知",
    agyFailed: "请求失败，请刷新",
    agyAvailable: "可用",
    agyGuide: "不可用，请检查 agy 安装并在终端登录后刷新",
    agyLogin: "登录",
    agyQuota: "额度",
    agyModels: "模型数",
    agyBound: "已绑定线程",
    agyNew: "未绑定线程",
    agyPhase_connecting: "连接中",
    agyPhase_generating: "生成中",
    agyPhase_tool: "正在调用工具",
    agyPhase_approval: "等待确认",
    agyPhase_blocked: "已阻止",
    agyPhase_delegating: "正在委派",
    agyPhase_responding: "正在回复",
    agyToolCount: "工具调用",
    agyBoundary: "使用本机默认账号续聊，不导入 DSH 历史。当前工作区的工具使用遵循会话策略。全权限下，“实测调用 Codex 和 CodeBuddy”仅发送固定 OK 探测，可能消耗额度。委派指定任务需单次确认。",
    agyRefresh: "刷新",
    agyReset: "重置线程",
    agyConfirm: "断开当前模型的线程？下次对话将开启新线程。",
    agySource: "agy · 本机默认登录 · 原生",
    sourceRowLabel: "本会话来源",
    sourceTitle: "本会话来源",
    sourceValueAuto: "自动账号池",
    sourceValueNative: "本机 Codex 原生",
    sourceAccountGone: "账号不可用",
    sourceScopeNote: "只影响本会话；不切换模型。",
    sourceCurrentModel: "当前模型：{model}",
    sourceAuto: "账号池自动",
    sourceAutoHint: "按额度与粘性自动调度，不锁定账号。",
    sourceNativeCandidate: "静态检查通过，候选可用。启动时将验证沙箱。",
    sourceNativeUnknown: "未提供静态检查结果，沙箱尚未验证。",
    sourceNativeBlocked: "原生暂不可用。选择自动或账号可关闭原生模式。",
    sourceNative: "本机 Codex 原生续聊（只读）",
    sourceNativeHint: "使用本机 CLI 默认登录，不走账号池；只接管直接输入的纯文本，无 DSH 工具，不导入旧聊天，关闭期间对话不回填。",
    sourceBack: "返回模型",
    sourceLoading: "正在读取本会话来源…",
    sourceLoadError: "无法读取本会话来源，请重试。",
    sourceRowLoadError: "无法读取本会话来源，点击重试。",
    sourceRowRetry: "读取失败 · 重试",
    sourceRestored: "已恢复之前的来源。",
    sourceRollbackUncertain: "回退未确认，已重新读取实际状态，请检查选项。",
    sourceReloadFailed: "未能重新读取状态；请关闭菜单后重新打开。",
    sourceStale: "当前会话锁定的账号已不适用于此模型或已失效，请改选账号或账号池自动。",
    sourceSaveFailed: "未能保存本会话来源，请重试。",
    sourceNativeFailed: "无法开启本机 Codex 原生续聊：平台、CLI 或沙箱未就绪；已保留订阅模式。",
    sourceNativeDisableFailed: "无法关闭本机 Codex 原生续聊，请先停止当前回合或刷新后重试。",
    sourceNativeClearFailed: "已开启本机 Codex 原生续聊，但未能清除本会话账号锁定；请重新打开模型菜单重试。",
    sourceNoModel: "未选择模型。",
    statusSessionLocked: "本会话固定账号：{label}",
    statusSessionLockedStale: "本会话固定账号：{label}（已不适用于当前模型，请更改）",
    statusSourceHint: "在模型菜单的「本会话来源」中更改",
    statusNativeRunning: "本机 Codex 原生续聊中…",
    statusNativeOk: "本会话：本机 Codex 原生续聊（只读） · 上轮由本机 Codex 回答",
    statusNativeError: "本会话：本机 Codex 原生续聊（只读） · 上轮原生请求失败",
    statusNativeAborted: "本会话：本机 Codex 原生续聊（只读） · 上轮原生请求已取消",
    statusNativePending: "本机 Codex 待接管；上一轮暂无回执",
    statusNativePendingBound: "本机 Codex 待接管；已有原生线程绑定，上轮来源重启后未知/等待下一轮",
    statusNativePendingDsh: "本机 Codex 待接管；上一轮为 {source}",
    statusNativeAlias: "本机 Codex 已启用，但旧别名 deck-codex 不会接管；请切到 Codex 模型",
    statusNativeClosedOk: "上轮由本机 Codex 回答；本机续聊已关闭",
    statusNativeClosedError: "上轮本机 Codex 原生请求失败；本机续聊已关闭",
    statusNativeClosedAborted: "上轮本机 Codex 原生请求已取消；本机续聊已关闭",
    statusDshPool: "DSH 账号池",
    statusDshProvider: "DSH · {provider}",
    statusDshRunning: "DSH 模型请求进行中；本机 Codex 未接管本轮",
    statusDshError: "本机 Codex 待接管；上一轮 DSH 请求失败",
    statusDshAborted: "本机 Codex 待接管；上一轮 DSH 请求已取消"
  },
  en: {
    language: "en",
    retry: "Retry",
    saving: "Saving…",
    apiError: "Cannot reach Model Deck. Refresh or check permissions.",
    mountError: "Subscriptions unavailable. Check the connection and conflicting plugins.",
    quotaError: "Quota unavailable",
    agy_ok: "Last turn succeeded",
    agy_running: "Running",
    agy_aborted: "Aborted",
    agy_error: "Turn failed",
    agyUnknown: "Unknown",
    agyFailed: "Request failed. Refresh to retry.",
    agyAvailable: "Available",
    agyGuide: "Unavailable. Check agy installation, sign in from the terminal and refresh.",
    agyLogin: "Login",
    agyQuota: "Quota",
    agyModels: "Models",
    agyBound: "Thread linked",
    agyNew: "No linked thread",
    agyPhase_connecting: "Connecting",
    agyPhase_generating: "Generating",
    agyPhase_tool: "Using a tool",
    agyPhase_approval: "Awaiting approval",
    agyPhase_blocked: "Blocked",
    agyPhase_delegating: "Delegating",
    agyPhase_responding: "Responding",
    agyToolCount: "Tool calls",
    agyBoundary: "Native thread with the default local login. DSH history is not imported. Workspace tools follow session policy. With full access, “Test Codex and CodeBuddy” sends only a fixed OK probe and may use quota. Delegating a specific task requires one-time approval.",
    agyRefresh: "Refresh",
    agyReset: "Reset thread",
    agyConfirm: "Unlink this model’s thread? The next turn starts a new one.",
    agySource: "agy · Default local login · Native",
    sourceRowLabel: "Session source",
    sourceTitle: "Session source",
    sourceValueAuto: "Account pool (auto)",
    sourceValueNative: "Local Codex native",
    sourceAccountGone: "Account unavailable",
    sourceScopeNote: "Affects this session only; does not switch models.",
    sourceCurrentModel: "Current model: {model}",
    sourceAuto: "Account pool (auto)",
    sourceAutoHint: "Schedules automatically by quota and stickiness; no account lock.",
    sourceNativeCandidate: "Static checks passed. The sandbox will be verified at startup.",
    sourceNativeUnknown: "Static checks unknown. Sandbox not verified.",
    sourceNativeBlocked: "Native unavailable. Select Auto or an account to turn it off.",
    sourceNative: "Local Codex native chat (read-only)",
    sourceNativeHint: "Uses the local CLI default login and bypasses the account pool; handles only directly typed plain text, has no DSH tools, does not import old chats, and does not backfill chats while off.",
    sourceBack: "Back to models",
    sourceLoading: "Loading session source…",
    sourceLoadError: "Could not load the session source. Try again.",
    sourceRowLoadError: "Could not load the session source. Click to retry.",
    sourceRowRetry: "Load failed · Retry",
    sourceRestored: "The previous source was restored.",
    sourceRollbackUncertain: "Rollback is unconfirmed; the current state was reloaded. Check the selection.",
    sourceReloadFailed: "Could not reload the state; reopen the model menu.",
    sourceStale: "The locked account is unavailable or does not support this model; pick another account or the automatic pool.",
    sourceSaveFailed: "Could not save the session source. Try again.",
    sourceNativeFailed: "Could not enable local Codex native chat: platform, CLI, or sandbox is not ready; subscription mode remains.",
    sourceNativeDisableFailed: "Could not turn off local Codex native chat. Stop the current turn or refresh and try again.",
    sourceNativeClearFailed: "Local Codex native chat is on, but the account lock could not be cleared; reopen the model menu and try again.",
    sourceNoModel: "No model selected.",
    statusSessionLocked: "Session account locked: {label}",
    statusSessionLockedStale: "Session account locked: {label} (not applicable to this model; change it)",
    statusSourceHint: "Change it in the model menu under Session source",
    statusNativeRunning: "Local Codex native chat in progress…",
    statusNativeOk: "This session: local Codex native chat (read-only) · last turn answered by local Codex",
    statusNativeError: "This session: local Codex native chat (read-only) · last native request failed",
    statusNativeAborted: "This session: local Codex native chat (read-only) · last native request canceled",
    statusNativePending: "Local Codex standing by; no receipt from the last turn",
    statusNativePendingBound: "Local Codex standing by; native thread linked, last turn source unknown after restart / waiting for next turn",
    statusNativePendingDsh: "Local Codex standing by; last turn was {source}",
    statusNativeAlias: "Local Codex is on, but the legacy deck-codex alias will not take over; switch to the Codex model",
    statusNativeClosedOk: "Last turn answered by local Codex; native chat is off",
    statusNativeClosedError: "Last local Codex native request failed; native chat is off",
    statusNativeClosedAborted: "Last local Codex native request was canceled; native chat is off",
    statusDshPool: "DSH account pool",
    statusDshProvider: "DSH · {provider}",
    statusDshRunning: "DSH model request in progress; local Codex is not handling this turn",
    statusDshError: "Local Codex standing by; the last DSH request failed",
    statusDshAborted: "Local Codex standing by; the last DSH request was canceled"
  }
};

// ui/api-locale.js
var apiLocale = {
  zh: {
    custom: "自定义兼容服务",
    domestic: "国内",
    global: "海外",
    local: "本地",
    other: "自定义",
    urlRequired: "请输入完整的 API 基础地址。",
    urlInvalid: "请填写 HTTP(S) 地址，不要包含凭据、空格、参数或片段。",
    https: "远程服务必须使用 HTTPS，只有环回地址可使用 HTTP。",
    path: "请移除 /chat/completions，保留版本路径。",
    required: "远程服务需要 API 密钥。",
    back: "返回",
    addProvider: "添加服务商",
    search: "搜索预设、模型或关键词",
    presets: "选择预设后可修改地址和模型。同一服务商可以添加多次。",
    noPreset: "没有匹配的预设，可选择自定义兼容服务。",
    nameRequired: "请填写服务商名称。",
    one: "请添加至少一个模型。",
    editProvider: "编辑服务商",
    hiddenTag: " · 已隐藏",
    base: "API 基础地址",
    baseHint: "保留 /v1 等路径，不含 /chat/completions。仅环回地址可用 HTTP。",
    changed: "地址已变更，原密钥不再沿用。",
    provider: "服务商名称",
    name: "为此实例命名",
    key: "API 密钥",
    keyHint: "远程必填，本地可留空",
    keep: "已配置，留空沿用",
    clear: "清除本地服务密钥",
    models: "模型 · ",
    hideHint: "隐藏后不再出现在主模型选择中",
    examples: "示例 · 可多选",
    idHint: "自定义模型 ID，例如 org/model",
    id: "自定义模型 ID",
    added: "已添加",
    addModel: "添加模型",
    tokens: "上下文 (tokens)",
    estimate: "估算 131072",
    context: "上下文窗口",
    restore: "恢复",
    hide: "隐藏",
    deleteModel: "删除模型",
    delete: "删除",
    keepOne: "请至少保留一个模型。如需全部移除，请删除服务商。",
    choose: "请选择示例或输入模型 ID。",
    cancel: "取消",
    confirm: "确认删除",
    remove: "删除服务商",
    saving: "保存中…",
    save: "保存",
    reload: "重新加载",
    loading: "正在加载 API 服务商…",
    showProviders: "查看服务商",
    providers: "API 服务商",
    hidden: "已隐藏",
    find: "搜索服务商或模型 ID",
    refresh: "刷新列表",
    noneFound: "没有匹配的 API 服务商或模型。",
    noneHidden: "暂无隐藏的 API 服务商或模型。",
    noneVisible: "暂无可见的 API 服务商。",
    restoreHint: "恢复服务商时，单独隐藏的模型会保持隐藏。",
    hiddenHint: "隐藏服务商或模型后，主模型选择中将不再显示。",
    providerHidden: "服务商已隐藏",
    visible: "个模型可见",
    edit: "编辑",
    restored: "服务商已恢复",
    undo: "服务商已隐藏，可在“已隐藏”中恢复",
    modelRestored: "模型已恢复",
    restoreModel: "恢复模型",
    failed: "操作失败，请重试。",
    discard: "放弃本次编辑并重新加载",
    saved: "已保存",
    deleted: "服务商已删除",
    updating: "正在更新…",
    api: "自定义 API",
    warning: "删除「{name}」及其所有模型和密钥？此操作无法撤销。"
  },
  en: {
    custom: "Custom compatible service",
    domestic: "China",
    global: "International",
    local: "Local",
    other: "Custom",
    urlRequired: "Enter a complete API base URL.",
    urlInvalid: "Use an HTTP(S) URL without credentials, spaces, queries or fragments.",
    https: "Remote services require HTTPS. HTTP is only allowed on loopback.",
    path: "Remove /chat/completions but keep the version path.",
    required: "Remote services require an API key.",
    back: "Back",
    addProvider: "Add provider",
    search: "Search presets, models or keywords",
    presets: "Edit the URL and models after choosing a preset. You can add a provider more than once.",
    noPreset: "No matching presets. Try a custom compatible service.",
    nameRequired: "Enter a provider name.",
    one: "Add at least one model.",
    editProvider: "Edit provider",
    hiddenTag: " · Hidden",
    base: "API base URL",
    baseHint: "Keep /v1 or similar paths, without /chat/completions. HTTP is for loopback only.",
    changed: "URL changed. The old API key will not be reused.",
    provider: "Provider name",
    name: "Name this instance",
    key: "API key",
    keyHint: "Required for remote services",
    keep: "Leave blank to reuse the saved key",
    clear: "Clear the local service key",
    models: "Models · ",
    hideHint: "Hidden models are excluded from the model picker",
    examples: "Examples · select multiple",
    idHint: "Custom model ID, e.g. org/model",
    id: "Custom model ID",
    added: "Already added",
    addModel: "Add model",
    tokens: "Context (tokens)",
    estimate: "Estimate: 131072",
    context: "context window",
    restore: "Restore",
    hide: "Hide",
    deleteModel: "Remove model",
    delete: "Remove",
    keepOne: "Keep at least one model, or delete the provider.",
    choose: "Choose an example or enter a model ID.",
    cancel: "Cancel",
    confirm: "Confirm deletion",
    remove: "Delete provider",
    saving: "Saving…",
    save: "Save",
    reload: "Reload",
    loading: "Loading API providers…",
    showProviders: "View providers",
    providers: "API providers",
    hidden: "Hidden",
    find: "Search providers or model IDs",
    refresh: "Refresh list",
    noneFound: "No matching providers or models.",
    noneHidden: "No hidden providers or models.",
    noneVisible: "No visible API providers.",
    restoreHint: "Individually hidden models stay hidden when a provider is restored.",
    hiddenHint: "Hidden providers and models do not appear in the model picker.",
    providerHidden: "Provider hidden",
    visible: "models visible",
    edit: "Edit",
    restored: "Provider restored",
    undo: "Provider hidden. Restore it under Hidden.",
    modelRestored: "Model restored",
    restoreModel: "Restore model",
    failed: "Operation failed. Try again.",
    discard: "Discard edits and reload",
    saved: "Saved",
    deleted: "Provider deleted",
    updating: "Updating…",
    api: "Custom API",
    warning: "Delete {name}, all its models and its key? This cannot be undone."
  }
};

// ui/quota-ui.js
var dock = "conversation.composer.dock";
var AUTH_CHANNEL = "/api";
var AUTH_PREFIX = "subscriptions-auth.";
var SUBSCRIPTION_PROVIDERS = /* @__PURE__ */ new Set(["codex", "claude", "grok", "copilot", "google-ai-ultra"]);
var UNLOADED_MESSAGE = "订阅额度暂不可用";
var FAILED_MESSAGE = "额度读取失败";
var DEFAULT_RETRY_BASE_MS = 2e3;
var DEFAULT_RETRY_MAX_MS = 3e4;
function toDisposer(handle) {
  if (typeof handle === "function") return () => handle();
  if (handle && typeof handle.dispose === "function") return () => handle.dispose();
  return null;
}
function isSubscriptionsAuthCall(channel, endpoint) {
  return channel === AUTH_CHANNEL && typeof endpoint === "string" && endpoint.startsWith(AUTH_PREFIX);
}
function isUnloadedRouteError(error) {
  if (!error) return false;
  if (typeof error === "object") {
    if (error.status === 404 || error.code === "NOT_FOUND" || error.code === "not-found") return true;
  }
  const text2 = typeof error === "string" ? error : error.message || String(error);
  return /\b404\b|not\s+found|unmounted|unknown\s+\/subscriptions-auth/i.test(text2);
}
function createBadgeState() {
  let hasSucceeded = false;
  let matchedSubscription = false;
  let snapshot2 = { degraded: false, showFallback: false, label: "", reason: "", routeUnloaded: false };
  const listeners = /* @__PURE__ */ new Set();
  function publish(next) {
    const showFallback = next.degraded && matchedSubscription && !hasSucceeded;
    if (snapshot2.degraded === next.degraded && snapshot2.showFallback === showFallback && snapshot2.label === next.label && snapshot2.reason === next.reason && snapshot2.routeUnloaded === next.routeUnloaded) return;
    snapshot2 = { ...next, showFallback };
    for (const listener of listeners) {
      try {
        listener(snapshot2);
      } catch {
      }
    }
  }
  return {
    get: () => snapshot2,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    setProvider(provider) {
      matchedSubscription = Boolean(provider && SUBSCRIPTION_PROVIDERS.has(provider));
      publish(snapshot2);
    },
    succeed() {
      hasSucceeded = true;
      publish({ degraded: false, label: "", reason: "", routeUnloaded: false });
    },
    fail(reason, unloaded = false) {
      publish({
        degraded: true,
        label: unloaded ? UNLOADED_MESSAGE : FAILED_MESSAGE,
        reason: reason || (unloaded ? UNLOADED_MESSAGE : FAILED_MESSAGE),
        routeUnloaded: Boolean(unloaded)
      });
    },
    clearUnloaded() {
      if (!snapshot2.routeUnloaded) return;
      publish({ ...snapshot2, routeUnloaded: false });
    },
    dispose() {
      listeners.clear();
    }
  };
}
function wrapEffectCall(target, fn, rest, isDisposed, track, skip) {
  if (isDisposed() || typeof target?.effect !== "function") return skip();
  let innerCleanup;
  let innerCleaned = false;
  const runInner = () => {
    if (innerCleaned) return;
    innerCleaned = true;
    if (typeof innerCleanup === "function") return innerCleanup();
  };
  const handle = target.effect(() => {
    if (isDisposed()) return;
    const result = fn();
    if (typeof result === "function") {
      innerCleanup = result;
      return runInner;
    }
    return result;
  }, ...rest);
  return track(handle ?? runInner);
}
function createSubscriptionContext(ctx, options = {}) {
  const skip = () => () => {
  };
  const now = typeof options.now === "function" ? options.now : Date.now;
  const retryBaseMs = typeof options.retryBaseMs === "number" && options.retryBaseMs >= 0 ? options.retryBaseMs : DEFAULT_RETRY_BASE_MS;
  const retryMaxMs = typeof options.retryMaxMs === "number" && options.retryMaxMs >= retryBaseMs ? options.retryMaxMs : Math.max(DEFAULT_RETRY_MAX_MS, retryBaseMs);
  let disposed = false;
  const disposers = /* @__PURE__ */ new Set();
  const badgeState = createBadgeState();
  const wrappedRpcs = /* @__PURE__ */ new WeakMap();
  const wrappedDirectories = /* @__PURE__ */ new WeakMap();
  let consecutive404s = options.routeAvailable === false ? 1 : 0;
  let retryAt = options.routeAvailable === false ? now() + retryBaseMs : 0;
  function normalizeCodexSelection(state) {
    if (!state || state.current?.provider !== "deck-codex") return state;
    return { ...state, current: { ...state.current, provider: "codex" } };
  }
  function wrapModelDirectory(dir) {
    if (!dir || typeof dir !== "object") return dir;
    return new Proxy(dir, {
      get(target, prop) {
        if (prop === "load" && typeof target.load === "function") {
          return async (...args) => normalizeCodexSelection(await target.load(...args));
        }
        if (prop === "store" && target.store && typeof target.store.getSnapshot === "function") {
          return new Proxy(target.store, {
            get(sTarget, sProp) {
              if (sProp === "getSnapshot") {
                return (...args) => normalizeCodexSelection(sTarget.getSnapshot(...args));
              }
              const sVal = Reflect.get(sTarget, sProp, sTarget);
              return typeof sVal === "function" ? sVal.bind(sTarget) : sVal;
            }
          });
        }
        const value = Reflect.get(target, prop, target);
        return typeof value === "function" ? value.bind(target) : value;
      }
    });
  }
  function wrapModelDirectories(directories) {
    if (!directories || typeof directories.directoryFor !== "function") return directories;
    const existing = wrappedDirectories.get(directories);
    if (existing) return existing;
    const wrapped = new Proxy(directories, {
      get(target, prop) {
        if (prop === "directoryFor") {
          return (...args) => wrapModelDirectory(target.directoryFor(...args));
        }
        const value = Reflect.get(target, prop, target);
        return typeof value === "function" ? value.bind(target) : value;
      }
    });
    wrappedDirectories.set(directories, wrapped);
    return wrapped;
  }
  function isCircuitOpen() {
    return retryAt > 0 && now() < retryAt;
  }
  function clearCircuit() {
    consecutive404s = 0;
    retryAt = 0;
  }
  function tripCircuit(detail) {
    const alreadyOpen = isCircuitOpen();
    let delay = 0;
    if (!alreadyOpen) {
      consecutive404s = Math.min(consecutive404s + 1, 10);
      delay = Math.min(retryMaxMs, retryBaseMs * 2 ** (consecutive404s - 1));
      retryAt = now() + delay;
    }
    badgeState.fail(detail || UNLOADED_MESSAGE, true);
    if (!alreadyOpen && !disposed) options.onRouteUnavailable?.(delay);
  }
  function resetRoute({ keepBackoff = false } = {}) {
    if (disposed) return;
    retryAt = 0;
    if (!keepBackoff) consecutive404s = 0;
    badgeState.clearUnloaded();
  }
  function track(handle) {
    const fn = toDisposer(handle);
    if (!fn) return skip();
    if (disposed) {
      try {
        fn();
      } catch {
      }
      return skip();
    }
    let done = false;
    const release = () => {
      if (done) return;
      done = true;
      disposers.delete(release);
      return fn();
    };
    disposers.add(release);
    return release;
  }
  function wrapBadgeRpc(baseRpc) {
    if (!baseRpc || typeof baseRpc.call !== "function") return baseRpc;
    const existing = wrappedRpcs.get(baseRpc);
    if (existing) return existing;
    const wrapped = {
      ...baseRpc,
      async call(channel, endpoint, ...rest) {
        if (!isSubscriptionsAuthCall(channel, endpoint)) {
          return baseRpc.call(channel, endpoint, ...rest);
        }
        if (disposed) {
          return { ok: false, error: { code: "unavailable", message: UNLOADED_MESSAGE, details: {} } };
        }
        if (isCircuitOpen()) {
          badgeState.fail(UNLOADED_MESSAGE, true);
          return { ok: false, error: { code: "unavailable", message: UNLOADED_MESSAGE, details: {} } };
        }
        try {
          const result = await baseRpc.call(channel, endpoint, ...rest);
          if (result && result.ok === false) {
            const err = result.error;
            if (isUnloadedRouteError(err)) {
              tripCircuit(err?.message || UNLOADED_MESSAGE);
              return { ok: false, error: { code: "unavailable", message: UNLOADED_MESSAGE, details: {} } };
            }
            clearCircuit();
            badgeState.fail(err?.message || FAILED_MESSAGE, false);
            return result;
          }
          if (result && result.ok === true) {
            clearCircuit();
            badgeState.succeed();
          }
          return result;
        } catch (error) {
          const unloaded = isUnloadedRouteError(error);
          const msg = unloaded ? UNLOADED_MESSAGE : FAILED_MESSAGE;
          const detail = error instanceof Error && error.message ? `${msg}：${error.message}` : msg;
          if (unloaded) {
            tripCircuit(detail);
          } else {
            clearCircuit();
            badgeState.fail(detail, false);
          }
          return { ok: false, error: { code: "unavailable", message: msg, details: {} } };
        }
      }
    };
    wrappedRpcs.set(baseRpc, wrapped);
    return wrapped;
  }
  const slots = {
    inject(name, setup) {
      if (disposed) return skip();
      return track(ctx.slots.inject(name, () => disposed ? skip() : setup()));
    },
    register(spec, component) {
      if (disposed) return skip();
      if (spec.name === "main" && spec.key === "subscriptions" && options.wrapPage) {
        return track(ctx.slots.register(spec, options.wrapPage(component)));
      }
      if (spec.name !== dock || spec.id !== "subscription-usage") {
        return track(ctx.slots.register(spec, component));
      }
      const wrappedComponent = typeof options.wrapBadge === "function" ? options.wrapBadge(component, badgeState) : component;
      return track(ctx.slots.register({
        ...spec,
        inject(sessionId) {
          let props;
          try {
            props = typeof spec.inject === "function" ? spec.inject(sessionId) : {};
          } catch {
            props = {};
          }
          const baseCurrentModel = props?.currentModel;
          const hasRpc = props && Object.hasOwn(props, "rpc");
          const safeRpc = hasRpc ? wrapBadgeRpc(props.rpc) : void 0;
          return {
            ...props,
            ...hasRpc ? { rpc: safeRpc } : {},
            async currentModel() {
              if (disposed || typeof baseCurrentModel !== "function") return void 0;
              let model;
              try {
                model = await baseCurrentModel();
              } catch {
                return void 0;
              }
              const resolved = model?.provider === "deck-codex" ? { ...model, provider: "codex" } : model;
              if (resolved !== void 0) badgeState.setProvider(resolved?.provider);
              return resolved;
            }
          };
        }
      }, wrappedComponent));
    }
  };
  const adapted = {
    slots,
    locale: ctx.locale,
    get: (key) => {
      if (key === "modelDeck") return options.modelDeck;
      const value = ctx.get?.(key);
      return key === "modelDirectories" ? wrapModelDirectories(value) : value;
    },
    effect: (fn, ...args) => wrapEffectCall(ctx, fn, args, () => disposed, track, skip),
    inject: (deps, callback, ...rest) => {
      if (disposed || typeof ctx.inject !== "function") return skip();
      const handle = ctx.inject(deps, (scope, ...cbRest) => {
        if (disposed || typeof callback !== "function") return;
        const wrappedScope = scope && typeof scope === "object" ? new Proxy(scope, {
          get(target, prop) {
            if (prop === "effect") {
              return (fn, ...eArgs) => wrapEffectCall(target, fn, eArgs, () => disposed, track, skip);
            }
            const value = Reflect.get(target, prop, target);
            return typeof value === "function" ? value.bind(target) : value;
          }
        }) : scope;
        return callback(wrappedScope, ...cbRest);
      }, ...rest);
      return track(handle);
    }
  };
  function dispose() {
    if (disposed) return;
    disposed = true;
    const list = [...disposers].reverse();
    disposers.clear();
    for (const release of list) {
      try {
        release();
      } catch {
      }
    }
    badgeState.dispose();
  }
  return { ctx: adapted, dispose, badgeState, resetRoute };
}

// ui/subscription-mount.js
function mountSubscriptions(ctx, { getMode, modelDeck, loadSubscriptions: loadSubscriptions2, wrapBadge: wrapBadge2, wrapPage }) {
  let mounted, pending, timer, error = null;
  let disposed = false;
  const listeners = /* @__PURE__ */ new Set();
  function report(message) {
    error = message;
    for (const listener of listeners) listener();
  }
  async function start() {
    let candidate;
    try {
      if (getMode) {
        let state;
        try {
          state = await getMode();
        } catch (cause) {
          if (cause?.status === "external-conflict" || /external-conflict/i.test(cause?.message || "")) throw cause;
          state = null;
        }
        if (disposed) return;
        if (state && (state.mode === "external" || state.mode === "conflict" || state.status === "external-conflict")) {
          throw Object.assign(Error(state.mode || "external-conflict"), { status: "external-conflict" });
        }
        if (state && state.mode !== "embedded") throw Error(state.mode || "unavailable");
      }
      if (disposed) return;
      await modelDeck.listProviderVisibility();
      if (disposed) return;
      candidate = createSubscriptionContext(ctx, {
        modelDeck,
        wrapBadge: wrapBadge2,
        wrapPage,
        onRouteUnavailable(delay) {
          clearTimeout(timer);
          timer = setTimeout(() => candidate.resetRoute({ keepBackoff: true }), delay);
        }
      });
      loadSubscriptions2().apply(candidate.ctx);
      mounted = candidate;
      report(null);
    } catch (cause) {
      clearTimeout(timer);
      candidate?.dispose();
      if (!disposed) report(`订阅未加载：${cause?.message || "请检查插件是否冲突。"}`);
    }
  }
  function retry() {
    if (!disposed && !mounted) pending ??= start().finally(() => {
      pending = null;
    });
    return pending;
  }
  function dispose() {
    disposed = true;
    clearTimeout(timer);
    mounted?.dispose();
    listeners.clear();
  }
  ctx.effect(() => dispose);
  return {
    ready: retry(),
    retry,
    dispose,
    getError: () => error,
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    }
  };
}

// ui/subscriptions-panel.js
var PROVIDER_MAP = /* @__PURE__ */ new Set(["codex", "claude", "grok", "copilot", "google-ai-ultra"]);
function validProvider(item) {
  return PROVIDER_MAP.has(item?.provider) && typeof item.hidden === "boolean";
}
function isValidManageResponse(action, data) {
  if (!data || data.error) return false;
  if (action === "subscription-refresh") return PROVIDER_MAP.has(data.subscription?.provider) && Number.isInteger(data.subscription.visibleCount);
  if (action === "subscription-provider-visibility") return validProvider(data);
  if (action === "subscription-provider-list") return Array.isArray(data.providers) && data.providers.every(validProvider);
  return Array.isArray(data.providers);
}

// ui/model-deck-bridge.js
function createModelDeckBridge(request) {
  return {
    async refreshCatalog(provider) {
      if (!PROVIDER_MAP.has(provider)) throw new Error("未知订阅服务商。");
      const { subscription } = await request({ action: "subscription-refresh", provider });
      if (subscription.provider !== provider || subscription.error) throw new Error("目录暂不可用");
      return subscription.visibleCount;
    },
    async listProviderVisibility() {
      const data = await request({ action: "subscription-provider-list" });
      const providers = Array.isArray(data?.providers) ? data.providers : [];
      return providers.filter((item) => item && typeof item.provider === "string").map((item) => ({ provider: item.provider, hidden: Boolean(item.hidden) }));
    },
    async setProviderVisibility(provider, hidden) {
      if (!PROVIDER_MAP.has(provider)) throw new Error("未知订阅服务商。");
      if (typeof hidden !== "boolean") throw new Error("服务商显示状态参数无效。");
      const data = await request({ action: "subscription-provider-visibility", provider, hidden });
      return {
        provider: typeof data?.provider === "string" ? data.provider : provider,
        hidden: typeof data?.hidden === "boolean" ? data.hidden : hidden
      };
    }
  };
}

// ui/ChatStatus.jsx
var import_react12 = __toESM(require("react"), 1);

// ui/native-session.js
var RECEIPT_KINDS = /* @__PURE__ */ new Set(["native", "dsh"]);
var RECEIPT_OUTCOMES = /* @__PURE__ */ new Set(["running", "ok", "error", "aborted"]);
function isValidNativeReceipt(value) {
  return !!value && typeof value === "object" && !Array.isArray(value) && RECEIPT_KINDS.has(value.kind) && typeof value.provider === "string" && typeof value.model === "string" && RECEIPT_OUTCOMES.has(value.outcome) && typeof value.at === "number" && Number.isFinite(value.at) && (value.errorReason === void 0 || typeof value.errorReason === "string" && value.errorReason.length <= 120);
}
function normalizeNativeSnapshot(value, sessionId) {
  if (!value || typeof value !== "object" || value.sessionId !== void 0 && value.sessionId !== sessionId || !["enabled", "bound", "running"].every((key) => typeof value[key] === "boolean")) {
    throw new Error("Invalid native response");
  }
  const hasLast = Object.hasOwn(value, "last");
  if (hasLast && value.last !== null && !isValidNativeReceipt(value.last)) {
    throw new Error("Invalid native response");
  }
  return {
    enabled: value.enabled,
    bound: value.bound,
    running: value.running,
    ...hasLast ? { last: value.last ?? null } : {}
  };
}

// ui/routing.js
var text = (value) => typeof value === "string" && value.trim() ? value : null;
var providerNames = /* @__PURE__ */ new Map([
  ["codex", "Codex"],
  ["claude", "Claude"],
  ["grok", "Grok"],
  ["copilot", "GitHub Copilot"],
  ["google-ai-ultra", "Google AI Ultra"]
]);
function scopedRouting(data, sessionId) {
  if (!Array.isArray(data?.accounts) || !Array.isArray(data.pools) || !Array.isArray(data.rules)) {
    throw new Error("Invalid routing snapshot");
  }
  const id = text(sessionId);
  const accounts = data.accounts.filter((a) => text(a?.provider) && text(a.id));
  const labels = /* @__PURE__ */ new Set(), duplicates = /* @__PURE__ */ new Set();
  for (const account of accounts) {
    const key = JSON.stringify([account.provider, account.label]);
    if (labels.has(key)) duplicates.add(key);
    labels.add(key);
  }
  return {
    accounts: accounts.map((a) => ({
      ...a,
      pooled: a.pooled !== false,
      label: !text(a.label) ? a.id : duplicates.has(JSON.stringify([a.provider, a.label])) ? `${a.label} · ${a.id}` : a.label,
      windows: Array.isArray(a.windows) ? a.windows.filter((w) => text(w?.label)) : []
    })),
    // Session scope is the only active pin level; legacy workspace/task rules
    // stay in the snapshot for compatibility but are ignored by the UI.
    rules: id ? data.rules.filter((r) => text(r?.provider) && text(r.accountId) && r.scope === "session" && r.value === id) : [],
    pools: data.pools.filter((p) => text(p?.provider) && text(p.model) && Number.isInteger(p.count) && p.count >= 0).map((p) => ({
      provider: p.provider,
      model: p.model,
      count: p.count,
      accountIds: Array.isArray(p.accountIds) ? [...new Set(p.accountIds.filter((accountId) => typeof accountId === "string" && accountId))] : []
    }))
  };
}
function poolFor(pools, current) {
  const provider = current?.provider === "deck-codex" ? "codex" : current?.provider;
  return (Array.isArray(pools) ? pools : []).find((p) => p.provider === provider && p.model === current?.model);
}
function percent(value) {
  return Number.isFinite(value) && value >= 0 && value <= 100 ? `${+value.toFixed(2)}%` : null;
}

// ui/chat-status.js
function createChatStatusWatcher({ sessionId, rpc, onChange, intervalMs = 2e3, timers = globalThis }) {
  let disposed = false, timer = null, inflight = null, snapshot2 = null, signature = null;
  async function refresh() {
    if (disposed || !sessionId || typeof rpc?.call !== "function" || inflight) return false;
    const controller = new AbortController();
    inflight = controller;
    try {
      const [nativeResult, routingResult] = await Promise.all([
        Promise.resolve().then(() => rpc.call(
          "/model-deck",
          "native",
          { sessionId, provider: "codex", action: "status" },
          controller.signal
        )).catch(() => null),
        Promise.resolve().then(() => rpc.call(
          "/api",
          "model-deck/routing",
          { sessionId },
          controller.signal
        )).catch(() => null)
      ]);
      if (disposed || controller.signal.aborted) return false;
      let native = null;
      if (nativeResult?.ok === true) {
        try {
          native = normalizeNativeSnapshot(nativeResult.value, sessionId);
        } catch {
          native = null;
        }
      }
      let routing = null;
      if (routingResult?.ok === true) {
        try {
          routing = scopedRouting(routingResult.value, sessionId);
        } catch {
          routing = null;
        }
      }
      const next = { native, routing };
      const nextSignature = signatureOf(next);
      if (nextSignature !== signature) {
        signature = nextSignature;
        snapshot2 = next;
        try {
          onChange?.(next);
        } catch {
        }
      }
      return true;
    } finally {
      if (inflight === controller) inflight = null;
    }
  }
  if (sessionId && typeof rpc?.call === "function") {
    timer = timers.setInterval(() => {
      void refresh();
    }, intervalMs);
    void refresh();
  }
  return {
    refresh,
    getSnapshot: () => snapshot2,
    dispose() {
      if (disposed) return;
      disposed = true;
      if (timer !== null) timers.clearInterval(timer);
      timer = null;
      inflight?.abort();
      inflight = null;
    }
  };
}
function signatureOf({ native, routing }) {
  const nativePart = native ? JSON.stringify([native.enabled, native.bound, native.running, native.last ?? null]) : "null";
  const routingPart = routing ? JSON.stringify({
    accounts: routing.accounts.map((account) => [
      account.id,
      account.provider,
      account.label,
      account.pooled,
      Array.isArray(account.windows) ? account.windows.map((w) => [w.label, w.remaining ?? null]) : []
    ]),
    rules: routing.rules.map((rule) => [rule.provider, rule.scope, rule.value, rule.accountId]),
    pools: routing.pools.map((pool) => [pool.provider, pool.model, pool.count, pool.accountIds ?? []])
  }) : "null";
  return `${nativePart}|${routingPart}`;
}
function dshSource(last, t) {
  if (!last.provider || last.provider === "codex" || last.provider === "deck-codex") return t("statusDshPool");
  return t("statusDshProvider", { provider: last.provider || "DSH" });
}
function describeChatStatus({ snapshot: snapshot2, model, t }) {
  if (!snapshot2) return null;
  const native = snapshot2.native ?? (typeof snapshot2.enabled === "boolean" ? snapshot2 : null);
  const routing = snapshot2.routing ?? null;
  const provider = model?.provider;
  const routeProvider = provider === "deck-codex" ? "codex" : provider;
  const codex = provider === "codex";
  const alias = provider === "deck-codex";
  const build = (kind, tone, text2, reason2) => ({
    kind,
    tone,
    text: text2,
    title: reason2 ? `${text2} · ${reason2} · ${t("statusSourceHint")}` : `${text2} · ${t("statusSourceHint")}`
  });
  const last = native && isValidNativeReceipt(native.last) ? native.last : null;
  const enabled = native?.enabled === true;
  const reason = (last?.kind === "native" || last?.kind === "dsh") && (last.outcome === "error" || last.outcome === "aborted") ? last.errorReason : void 0;
  const rules = Array.isArray(routing?.rules) ? routing.rules : [];
  const rule = routeProvider ? rules.find((row) => row && row.provider === routeProvider && row.scope === "session" && typeof row.accountId === "string" && row.accountId) : null;
  const lockedAccountId = rule?.accountId || "";
  const account = lockedAccountId ? (Array.isArray(routing?.accounts) ? routing.accounts : []).find((row) => row.provider === routeProvider && row.id === lockedAccountId) || null : null;
  const pool = routing && model ? poolFor(routing.pools, model) : void 0;
  const poolIds = Array.isArray(pool?.accountIds) ? pool.accountIds : [];
  const lockedStale = !!lockedAccountId && (!account || account.pooled === false || !poolIds.includes(lockedAccountId));
  const lockedView = () => {
    if (!lockedAccountId) return null;
    const label = account?.label || t("sourceAccountGone");
    return lockedStale ? build("locked-stale", "warn", t("statusSessionLockedStale", { label })) : build("locked", "info", t("statusSessionLocked", { label }));
  };
  if (codex) {
    if (!native) return lockedView();
    if (native.running || last?.kind === "native" && last.outcome === "running") {
      return build("running", "running", t("statusNativeRunning"));
    }
    if (enabled) {
      if (!last) {
        return native.bound ? build("pending-bound", "info", t("statusNativePendingBound")) : build("pending", "info", t("statusNativePending"));
      }
      if (last.kind === "dsh") {
        if (last.outcome === "running") return build("dsh-running", "running", t("statusDshRunning"));
        if (last.outcome === "error") return build("dsh-error", "error", t("statusDshError"), reason);
        if (last.outcome === "aborted") return build("dsh-aborted", "warn", t("statusDshAborted"), reason);
        return build("pending-dsh", "info", t("statusNativePendingDsh", { source: dshSource(last, t) }));
      }
      if (last.outcome === "ok") return build("native-ok", "ok", t("statusNativeOk"));
      if (last.outcome === "error") return build("native-error", "error", t("statusNativeError"), reason);
      if (last.outcome === "aborted") return build("native-aborted", "warn", t("statusNativeAborted"), reason);
    }
    if (lockedAccountId) return lockedView();
    if (last?.kind === "native") {
      if (last.outcome === "ok") return build("closed-ok", "warn", t("statusNativeClosedOk"));
      if (last.outcome === "error") return build("closed-error", "error", t("statusNativeClosedError"), reason);
      return build("closed-aborted", "warn", t("statusNativeClosedAborted"), reason);
    }
    return null;
  }
  if (alias) {
    if (enabled) {
      if (native?.running || last?.kind === "native" && last.outcome === "running") {
        return build("running", "running", t("statusNativeRunning"));
      }
      return build("legacy-alias", "warn", t("statusNativeAlias"));
    }
    if (lockedAccountId) return lockedView();
    if (last?.kind === "native") {
      if (last.outcome === "ok") return build("closed-ok", "warn", t("statusNativeClosedOk"));
      if (last.outcome === "error") return build("closed-error", "error", t("statusNativeClosedError"), reason);
      return build("closed-aborted", "warn", t("statusNativeClosedAborted"), reason);
    }
    return null;
  }
  return lockedView();
}

// ui/use-model.js
var import_react11 = __toESM(require("react"), 1);
function useRawCurrentModel(models, sessionId) {
  const modelsRef = import_react11.default.useRef(models);
  modelsRef.current = models;
  const [model, setModel] = import_react11.default.useState(null);
  import_react11.default.useEffect(() => {
    let alive = true;
    let directory;
    try {
      const source = modelsRef.current;
      const service = typeof source === "function" ? source() : source;
      directory = service?.directoryFor?.(sessionId);
    } catch {
      directory = null;
    }
    if (!directory) {
      setModel(null);
      return;
    }
    const read = () => {
      try {
        const current = directory.store?.getSnapshot?.()?.current ?? null;
        if (alive) setModel(current);
      } catch {
        if (alive) setModel(null);
      }
    };
    read();
    let unsubscribe;
    try {
      unsubscribe = directory.store?.subscribe?.(read);
    } catch {
    }
    try {
      Promise.resolve(directory.load?.()).then(read, () => {
      });
    } catch {
    }
    return () => {
      alive = false;
      try {
        unsubscribe?.();
      } catch {
      }
    };
  }, [sessionId]);
  return model;
}

// ui/ChatStatus.jsx
function ChatStatus({ sessionId, rpc, models, t }) {
  const model = useRawCurrentModel(models, sessionId);
  const agy = model?.provider === "deck-agy" && !!sessionId;
  const [snapshot2, setSnapshot] = import_react12.default.useState(void 0);
  import_react12.default.useEffect(() => {
    setSnapshot(void 0);
    if (agy || !sessionId || typeof rpc?.call !== "function") return;
    const watcher = createChatStatusWatcher({ sessionId, rpc, onChange: setSnapshot });
    return watcher.dispose;
  }, [rpc, sessionId, agy]);
  if (agy) return /* @__PURE__ */ import_react12.default.createElement(import_react12.default.Fragment, null, /* @__PURE__ */ import_react12.default.createElement("style", null, styles3), /* @__PURE__ */ import_react12.default.createElement(Agy, { pill: true, key: JSON.stringify([sessionId, model.model]), ...{ sessionId, rpc, t }, model: model.model }));
  const view = describeChatStatus({ snapshot: snapshot2, model, t });
  if (!view) return null;
  return /* @__PURE__ */ import_react12.default.createElement(
    "span",
    {
      className: "mdk-chat-status",
      "data-model-deck-native-status": view.kind,
      "data-tone": view.tone,
      title: view.title
    },
    /* @__PURE__ */ import_react12.default.createElement("style", null, styles3),
    /* @__PURE__ */ import_react12.default.createElement("span", { className: "mdk-chat-status-text", "data-tone": view.tone }, view.text)
  );
}
var styles3 = `
.mdk-chat-status { display:inline-flex; min-width:0; max-width:100%; font-size:calc(var(--dsh-content-font-size-secondary,13px) - 1px); line-height:calc(20px + var(--dsh-content-font-delta-secondary,0px)) }
.mdk-chat-status-text { box-sizing:border-box; max-width:100%; padding:1px 8px; border-radius:999px; background:transparent; color:var(--dsw-alias-label-tertiary); line-height:inherit; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; cursor:default }
.mdk-chat-status-text[data-tone=ok] { color:var(--dsw-alias-label-secondary) }
.mdk-chat-status-text[data-tone=info] { color:var(--dsw-alias-label-secondary) }
.mdk-chat-status-text[data-tone=running] { color:var(--dsw-alias-state-business-primary) }
.mdk-chat-status-text[data-tone=warn] { color:var(--dsw-alias-state-warn-label) }
.mdk-chat-status-text[data-tone=error] { color:var(--dsw-alias-state-error-primary) }
`;

// ui/SessionSource.jsx
var import_react13 = __toESM(require("react"), 1);

// ui/session-source.js
function routeProviderOf(provider) {
  return provider === "deck-codex" ? "codex" : typeof provider === "string" && provider ? provider : null;
}
function findSessionRule(data, sessionId, provider) {
  const target = routeProviderOf(provider);
  if (!target || !sessionId || !Array.isArray(data?.rules)) return null;
  return data.rules.find((rule) => rule && rule.provider === target && rule.scope === "session" && rule.value === sessionId && typeof rule.accountId === "string" && rule.accountId) || null;
}
function quotaHint(account) {
  const list = Array.isArray(account?.windows) ? account.windows : [];
  const window2 = list.find((item) => item && typeof item.label === "string" && percent(item.remaining));
  return window2 ? `${window2.label} ${percent(window2.remaining)}` : null;
}
function sessionSourceState({ data, sessionId, model, native } = {}) {
  const provider = typeof model?.provider === "string" && model.provider ? model.provider : null;
  const modelId = typeof model?.model === "string" && model.model ? model.model : null;
  const routeProvider = routeProviderOf(provider);
  const pool = provider && modelId ? poolFor(data?.pools, { provider, model: modelId }) : void 0;
  const poolAccountIds = Array.isArray(pool?.accountIds) ? [...new Set(pool.accountIds.filter((id) => typeof id === "string" && id))] : [];
  const rule = findSessionRule(data, sessionId, provider);
  const lockedAccountId = rule?.accountId || "";
  const accountMap = /* @__PURE__ */ new Map();
  for (const account of Array.isArray(data?.accounts) ? data.accounts : []) {
    if (account && account.provider === routeProvider && typeof account.id === "string") accountMap.set(account.id, account);
  }
  const poolAccounts = poolAccountIds.map((id) => accountMap.get(id)).filter(Boolean);
  const lockedAccount = lockedAccountId ? accountMap.get(lockedAccountId) || null : null;
  const lockedInPool = !!lockedAccountId && poolAccountIds.includes(lockedAccountId);
  const lockedStale = !!lockedAccountId && (!lockedInPool || !lockedAccount || lockedAccount.pooled === false);
  const nativeAvailable = provider === "codex";
  const nativeEnabled = nativeAvailable && native?.enabled === true;
  const accounts = poolAccounts.filter((account) => account.pooled !== false);
  const selection2 = nativeEnabled ? "native" : lockedAccountId ? lockedStale ? "stale" : "locked" : "auto";
  const visible = !!provider && !!modelId && (poolAccountIds.length > 0 || !!lockedAccountId || nativeEnabled || nativeAvailable);
  return {
    provider,
    modelId,
    routeProvider,
    pool,
    poolAccountIds,
    accounts,
    accountMap,
    rule,
    lockedAccountId,
    lockedAccount,
    lockedStale,
    nativeAvailable,
    nativeEnabled,
    selection: selection2,
    visible
  };
}
function sessionSourceValue(state, t) {
  if (state.selection === "native") return t("sourceValueNative");
  if (state.lockedAccountId) return state.lockedAccount?.label || t("sourceAccountGone");
  return t("sourceValueAuto");
}
async function fetchSessionSource({ rpc, sessionId, provider, signal }) {
  if (!rpc || typeof rpc.call !== "function" || !sessionId) throw new Error("Session source unavailable");
  const routingRequest = Promise.resolve().then(() => rpc.call("/api", "model-deck/routing", { sessionId }, signal));
  const nativeRequest = provider === "codex" ? Promise.resolve().then(async () => {
    const status = await rpc.call("/model-deck", "native", { sessionId, provider: "codex", action: "status" }, signal);
    return { status };
  }) : Promise.resolve(null);
  const [routingResult, nativeResult] = await Promise.all([routingRequest, nativeRequest]);
  if (signal?.aborted) throw new Error("Session source unavailable");
  if (routingResult?.ok !== true) throw new Error(routingResult?.error?.message || "Routing unavailable");
  const data = scopedRouting(routingResult.value, sessionId);
  let native = null;
  if (provider === "codex") {
    if (nativeResult.status?.ok !== true) throw new Error(nativeResult.status?.error?.message || "Native unavailable");
    native = normalizeNativeSnapshot(nativeResult.status.value, sessionId);
    if (nativeResult.status.value?.preflight && typeof nativeResult.status.value.preflight === "object") {
      native.preflight = nativeResult.status.value.preflight;
    }
  }
  return { data, native };
}

// ui/SessionSource.jsx
var PANE_KEY = "model-deck-session-source";
function SessionSourceRow({ sessionId, rpc, models, t, locked, openPane }) {
  const model = useRawCurrentModel(models, sessionId);
  const provider = model?.provider;
  const [loaded, setLoaded] = import_react13.default.useState(null);
  const [failed, setFailed] = import_react13.default.useState(false);
  const [retryKey, setRetryKey] = import_react13.default.useState(0);
  import_react13.default.useEffect(() => {
    let alive = true;
    const controller = new AbortController();
    setLoaded(null);
    setFailed(false);
    if (!sessionId || typeof rpc?.call !== "function" || !provider || provider === "deck-agy") {
      return () => {
        alive = false;
        controller.abort();
      };
    }
    fetchSessionSource({ rpc, sessionId, provider, signal: controller.signal }).then((result) => {
      if (alive) setLoaded(result);
    }, () => {
      if (alive) setFailed(true);
    });
    return () => {
      alive = false;
      controller.abort();
    };
  }, [rpc, sessionId, provider, retryKey]);
  const agy = provider === "deck-agy" && sessionId;
  if (!loaded && !agy) {
    if (!failed || !provider || !sessionId) return null;
    return /* @__PURE__ */ import_react13.default.createElement(
      "button",
      {
        type: "button",
        role: "menuitem",
        className: "mdk-source-summary mdk-source-summary-error",
        "data-model-deck-source-retry": "",
        disabled: locked === true,
        title: t("sourceRowLoadError"),
        onClick: () => setRetryKey((key) => key + 1)
      },
      /* @__PURE__ */ import_react13.default.createElement("span", { className: "mdk-source-summary-label" }, t("sourceRowLabel")),
      /* @__PURE__ */ import_react13.default.createElement("span", { className: "mdk-source-summary-value" }, t("sourceRowRetry"))
    );
  }
  const state = agy ? { visible: true } : sessionSourceState({ data: loaded.data, sessionId, model, native: loaded.native });
  if (!state.visible) return null;
  const value = agy ? t("agySource") : sessionSourceValue(state, t);
  return /* @__PURE__ */ import_react13.default.createElement(import_react13.default.Fragment, null, /* @__PURE__ */ import_react13.default.createElement("style", null, sourceStyles), /* @__PURE__ */ import_react13.default.createElement(
    "button",
    {
      type: "button",
      role: "menuitem",
      className: "mdk-source-summary",
      "data-model-menu-pane": PANE_KEY,
      disabled: locked === true,
      title: t("sourceTitle"),
      onClick: () => openPane?.({ key: PANE_KEY, title: t("sourceTitle") })
    },
    /* @__PURE__ */ import_react13.default.createElement("span", { className: "mdk-source-summary-label" }, t("sourceRowLabel")),
    /* @__PURE__ */ import_react13.default.createElement("span", { className: "mdk-source-summary-value" }, value),
    /* @__PURE__ */ import_react13.default.createElement("span", { className: "mdk-source-chevron", "aria-hidden": "true" }, /* @__PURE__ */ import_react13.default.createElement(
      "svg",
      {
        width: "12",
        height: "12",
        viewBox: "0 0 16 16",
        fill: "none",
        stroke: "currentColor",
        strokeWidth: "1.5",
        strokeLinecap: "round",
        strokeLinejoin: "round"
      },
      /* @__PURE__ */ import_react13.default.createElement("path", { d: "M6 3.5 10.5 8 6 12.5" })
    ))
  ));
}
function modelLabelOf(model) {
  if (!model?.provider || !model?.model) return "";
  const provider = model.provider === "deck-codex" ? "codex" : model.provider;
  return `${providerNames.get(provider) || provider} / ${model.model}`;
}
function focusableRows(root) {
  if (!root || typeof root.querySelectorAll !== "function") return [];
  return Array.from(root.querySelectorAll(
    "button[data-source-option]:not([disabled]), button[data-model-deck-source-action]:not([disabled]), button[data-model-deck-source-back]:not([disabled])"
  ));
}
function SessionSourcePane({ sessionId, rpc, models, t, locked, dismiss, reportFailure }) {
  const model = useRawCurrentModel(models, sessionId);
  const provider = model?.provider;
  const paneRef = import_react13.default.useRef(null);
  const mounted = import_react13.default.useRef(true);
  const pendingRef = import_react13.default.useRef(false);
  const [loaded, setLoaded] = import_react13.default.useState(null);
  const [status, setStatus] = import_react13.default.useState("loading");
  const [pending, setPending] = import_react13.default.useState(false);
  const [error, setError] = import_react13.default.useState(null);
  const [reloadKey, setReloadKey] = import_react13.default.useState(0);
  import_react13.default.useEffect(() => () => {
    mounted.current = false;
  }, []);
  import_react13.default.useEffect(() => {
    let alive = true;
    const controller = new AbortController();
    setLoaded(null);
    setStatus("loading");
    setError(null);
    if (!sessionId || typeof rpc?.call !== "function" || !provider || provider === "deck-agy") {
      return () => {
        alive = false;
        controller.abort();
      };
    }
    fetchSessionSource({ rpc, sessionId, provider, signal: controller.signal }).then((result) => {
      if (!alive) return;
      setLoaded(result);
      setStatus("ready");
    }, () => {
      if (alive) setStatus("error");
    });
    return () => {
      alive = false;
      controller.abort();
    };
  }, [rpc, sessionId, provider, reloadKey]);
  const state = import_react13.default.useMemo(() => {
    if (!loaded || !model?.provider || !model?.model) return null;
    return sessionSourceState({ data: loaded.data, sessionId, model, native: loaded.native });
  }, [loaded, sessionId, model]);
  const fail = import_react13.default.useCallback((message) => {
    if (mounted.current) setError(message);
    try {
      reportFailure?.(message);
    } catch {
    }
  }, [reportFailure]);
  const finish = import_react13.default.useCallback(() => {
    pendingRef.current = false;
    if (mounted.current) setPending(false);
  }, []);
  const setNativeSnapshot = import_react13.default.useCallback((next) => {
    setLoaded((prev) => prev ? { ...prev, native: next } : prev);
  }, []);
  async function setNativeMode(enabled) {
    const result = await rpc.call(
      "/model-deck",
      "native",
      { sessionId, provider: "codex", action: "set-mode", enabled }
    );
    if (result?.ok !== true) throw new Error("native unavailable");
    const snapshot2 = normalizeNativeSnapshot(result.value, sessionId);
    if (snapshot2.enabled !== enabled) throw new Error("native mode not confirmed");
    return snapshot2;
  }
  async function writeRoute(routeProvider, accountId) {
    const result = await rpc.call(
      "/api",
      "model-deck/set-route",
      { provider: routeProvider, scope: "session", value: sessionId, accountId }
    );
    if (result?.ok !== true || result.value?.ok !== true) throw new Error("route unavailable");
  }
  function rulesWithout(rules, routeProvider) {
    return (Array.isArray(rules) ? rules : []).filter((rule) => !(rule?.provider === routeProvider && rule?.scope === "session" && rule?.value === sessionId));
  }
  async function reloadActual() {
    try {
      const fresh = await fetchSessionSource({ rpc, sessionId, provider });
      if (mounted.current) {
        setLoaded(fresh);
        setStatus("ready");
      }
      return true;
    } catch {
      if (mounted.current) setStatus("error");
      return false;
    }
  }
  async function commit(accountId) {
    if (!state || pendingRef.current || locked === true) return;
    const routeProvider = state.routeProvider;
    if (!routeProvider) return;
    const wasNative = provider === "codex" && loaded?.native?.enabled === true;
    pendingRef.current = true;
    setPending(true);
    setError(null);
    let nextNative = loaded?.native ?? null;
    let nativeToggled = false;
    let step = "route";
    try {
      if (wasNative) {
        step = "native";
        nextNative = await setNativeMode(false);
        nativeToggled = true;
        if (mounted.current) setNativeSnapshot(nextNative);
        step = "route";
      }
      await writeRoute(routeProvider, accountId);
    } catch {
      let rollbackOk = true;
      if (nativeToggled) {
        try {
          nextNative = await setNativeMode(true);
          if (mounted.current) setNativeSnapshot(nextNative);
        } catch {
          rollbackOk = false;
        }
      }
      const freshOk = await reloadActual();
      let message = step === "native" ? t("sourceNativeDisableFailed") : t("sourceSaveFailed");
      if (nativeToggled) message += " " + t(rollbackOk ? "sourceRestored" : "sourceRollbackUncertain");
      if (!freshOk) message += " " + t("sourceReloadFailed");
      fail(message);
      finish();
      return;
    }
    if (mounted.current) {
      const rules = rulesWithout(loaded.data.rules, routeProvider);
      if (accountId) rules.push({ provider: routeProvider, scope: "session", value: sessionId, accountId });
      setLoaded((prev) => prev ? { data: { ...prev.data, rules }, native: nextNative } : prev);
      finish();
    } else {
      pendingRef.current = false;
    }
    try {
      dismiss?.();
    } catch {
    }
  }
  async function chooseNative() {
    if (!state || !state.nativeAvailable || blocked || pendingRef.current || locked === true) return;
    const routeProvider = state.routeProvider;
    const wasEnabled = loaded?.native?.enabled === true;
    pendingRef.current = true;
    setPending(true);
    setError(null);
    let nextNative = null;
    try {
      nextNative = await setNativeMode(true);
    } catch {
      const freshOk = await reloadActual();
      fail(t("sourceNativeFailed") + (freshOk ? "" : " " + t("sourceReloadFailed")));
      finish();
      return;
    }
    if (mounted.current) setNativeSnapshot(nextNative);
    try {
      await writeRoute(routeProvider, "");
    } catch {
      let rollbackOk = true;
      if (!wasEnabled) {
        try {
          nextNative = await setNativeMode(false);
          if (mounted.current) setNativeSnapshot(nextNative);
        } catch {
          rollbackOk = false;
        }
      }
      const freshOk = await reloadActual();
      let message = t("sourceNativeClearFailed");
      if (!wasEnabled) message += " " + t(rollbackOk ? "sourceRestored" : "sourceRollbackUncertain");
      if (!freshOk) message += " " + t("sourceReloadFailed");
      fail(message);
      finish();
      return;
    }
    if (mounted.current) {
      const rules = rulesWithout(loaded.data.rules, routeProvider);
      setLoaded((prev) => prev ? { data: { ...prev.data, rules }, native: nextNative } : prev);
      finish();
    } else {
      pendingRef.current = false;
    }
    try {
      dismiss?.();
    } catch {
    }
  }
  function onKeyDown(event) {
    if (event.nativeEvent?.isComposing) return;
    const rows = focusableRows(paneRef.current);
    if (!rows.length) return;
    const active = typeof document !== "undefined" && document.activeElement ? document.activeElement : null;
    let index = rows.findIndex((row) => row === event.target || row === active || typeof row.contains === "function" && event.target && row.contains(event.target));
    if (event.key === "Tab") {
      event.preventDefault();
      event.stopPropagation();
      const offset = event.shiftKey ? -1 : 1;
      const next = index < 0 ? event.shiftKey ? rows.length - 1 : 0 : (index + offset + rows.length) % rows.length;
      try {
        rows[next].focus();
      } catch {
      }
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      event.stopPropagation();
      const offset = event.key === "ArrowDown" ? 1 : -1;
      const next = index < 0 ? 0 : (index + offset + rows.length) % rows.length;
      try {
        rows[next].focus();
      } catch {
      }
    }
  }
  const ready = status === "ready" && state;
  const preflight = loaded?.native?.preflight;
  const blocked = preflight?.ready === false;
  const modelLabel = modelLabelOf(model);
  const autoFocusKey = !ready ? null : state.selection === "native" ? "native" : state.selection === "locked" ? `account:${state.lockedAccountId}` : "auto";
  const busy = pending || locked === true;
  if (provider === "deck-agy" && sessionId) return /* @__PURE__ */ import_react13.default.createElement("div", { ref: paneRef, className: "mdk-source-pane", tabIndex: -1, onKeyDown }, /* @__PURE__ */ import_react13.default.createElement("style", null, sourceStyles), /* @__PURE__ */ import_react13.default.createElement(Agy, { key: JSON.stringify([sessionId, model.model]), ...{ sessionId, rpc, t, locked }, model: model.model }), /* @__PURE__ */ import_react13.default.createElement("button", { type: "button", "data-model-deck-source-back": "", onClick: () => dismiss?.() }, t("sourceBack")));
  return /* @__PURE__ */ import_react13.default.createElement("div", { ref: paneRef, className: "mdk-source-pane", tabIndex: -1, autoFocus: true, onKeyDown }, /* @__PURE__ */ import_react13.default.createElement("style", null, sourceStyles), /* @__PURE__ */ import_react13.default.createElement("div", { className: "mdk-source-head" }, /* @__PURE__ */ import_react13.default.createElement("div", { className: "mdk-source-title" }, modelLabel ? t("sourceCurrentModel", { model: modelLabel }) : t("sourceRowLabel")), /* @__PURE__ */ import_react13.default.createElement("div", { className: "mdk-source-note" }, t("sourceScopeNote"))), status === "loading" && /* @__PURE__ */ import_react13.default.createElement("div", { className: "mdk-source-status", role: "status" }, t("sourceLoading")), status === "error" && /* @__PURE__ */ import_react13.default.createElement("div", { className: "mdk-source-alert", role: "alert" }, /* @__PURE__ */ import_react13.default.createElement("span", null, t("sourceLoadError")), " ", /* @__PURE__ */ import_react13.default.createElement(
    "button",
    {
      type: "button",
      className: "mdk-source-link",
      "data-model-deck-source-action": "retry",
      disabled: pending,
      onClick: () => setReloadKey((key) => key + 1)
    },
    t("retry")
  )), status === "ready" && !state && /* @__PURE__ */ import_react13.default.createElement("div", { className: "mdk-source-status", role: "status" }, t("sourceNoModel")), ready && /* @__PURE__ */ import_react13.default.createElement(import_react13.default.Fragment, null, state.lockedStale && /* @__PURE__ */ import_react13.default.createElement("p", { className: "mdk-source-warning", role: "status" }, t("sourceStale")), error && /* @__PURE__ */ import_react13.default.createElement("p", { className: "mdk-source-alert", role: "alert" }, error), /* @__PURE__ */ import_react13.default.createElement(
    "button",
    {
      type: "button",
      role: "menuitemradio",
      className: "mdk-source-option",
      "data-source-option": "auto",
      "aria-checked": state.selection === "auto",
      disabled: busy,
      autoFocus: autoFocusKey === "auto",
      onClick: () => {
        void commit("");
      }
    },
    /* @__PURE__ */ import_react13.default.createElement("span", { className: "mdk-source-check", "aria-hidden": "true" }, state.selection === "auto" ? "✓" : ""),
    /* @__PURE__ */ import_react13.default.createElement("span", { className: "mdk-source-option-copy" }, /* @__PURE__ */ import_react13.default.createElement("span", { className: "mdk-source-option-label" }, t("sourceAuto")), /* @__PURE__ */ import_react13.default.createElement("span", { className: "mdk-source-option-hint" }, t("sourceAutoHint")))
  ), state.accounts.map((account) => {
    const checked = state.selection === "locked" && state.lockedAccountId === account.id;
    const hint = quotaHint(account);
    return /* @__PURE__ */ import_react13.default.createElement(
      "button",
      {
        type: "button",
        role: "menuitemradio",
        className: "mdk-source-option",
        key: account.id,
        "data-source-option": `account:${account.id}`,
        "aria-checked": checked,
        disabled: busy,
        autoFocus: autoFocusKey === `account:${account.id}`,
        onClick: () => {
          void commit(account.id);
        }
      },
      /* @__PURE__ */ import_react13.default.createElement("span", { className: "mdk-source-check", "aria-hidden": "true" }, checked ? "✓" : ""),
      /* @__PURE__ */ import_react13.default.createElement("span", { className: "mdk-source-option-copy" }, /* @__PURE__ */ import_react13.default.createElement("span", { className: "mdk-source-option-label" }, account.label || t("sourceAccountGone")), hint && /* @__PURE__ */ import_react13.default.createElement("span", { className: "mdk-source-option-hint" }, hint))
    );
  }), state.nativeAvailable && /* @__PURE__ */ import_react13.default.createElement(
    "button",
    {
      type: "button",
      role: "menuitemradio",
      className: "mdk-source-option",
      "data-source-option": "native",
      "aria-checked": state.selection === "native",
      disabled: busy || blocked,
      autoFocus: autoFocusKey === "native",
      onClick: () => {
        void chooseNative();
      }
    },
    /* @__PURE__ */ import_react13.default.createElement("span", { className: "mdk-source-check", "aria-hidden": "true" }, state.selection === "native" ? "✓" : ""),
    /* @__PURE__ */ import_react13.default.createElement("span", { className: "mdk-source-option-copy" }, /* @__PURE__ */ import_react13.default.createElement("span", { className: "mdk-source-option-label" }, t("sourceNative")), /* @__PURE__ */ import_react13.default.createElement("span", { className: "mdk-source-option-hint" }, blocked ? t("sourceNativeBlocked") : preflight?.ready === true ? t("sourceNativeCandidate") : t("sourceNativeUnknown"), " ", blocked && typeof preflight.reason === "string" ? preflight.reason : t("sourceNativeHint")))
  )), /* @__PURE__ */ import_react13.default.createElement("hr", { className: "mdk-source-divider" }), /* @__PURE__ */ import_react13.default.createElement(
    "button",
    {
      type: "button",
      className: "mdk-source-back",
      "data-model-deck-source-back": "",
      onClick: () => {
        try {
          dismiss?.();
        } catch {
        }
      }
    },
    t("sourceBack")
  ));
}
var sourceStyles = `
.mdk-source-summary { box-sizing:border-box; display:flex; align-items:center; gap:6px; width:100%; min-width:100%; height:34px; padding:0 8px; border:0; border-radius:var(--dsw-radius-md); outline:none; background:transparent; color:var(--dsw-alias-label-primary); font:inherit; font-size:13px; line-height:20px; text-align:left; cursor:pointer }
.mdk-source-summary:hover:not(:disabled), .mdk-source-summary:focus-visible { background:var(--dsw-alias-interactive-bg-hover) }
.mdk-source-summary:disabled { color:var(--dsw-alias-label-dimmed); cursor:default }
.mdk-source-summary-label { flex:0 0 auto; white-space:nowrap }
.mdk-source-summary-value { flex:1 1 auto; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; text-align:right; color:var(--dsw-alias-label-tertiary) }
.mdk-source-summary-error .mdk-source-summary-value { color:var(--dsw-alias-state-warn-label) }
.mdk-source-chevron { display:inline-flex; align-items:center; flex:none; color:var(--dsw-alias-label-tertiary) }
.mdk-source-pane { display:flex; flex-direction:column; gap:2px; min-width:0; outline:none }
.mdk-source-head { display:grid; gap:2px; padding:4px 8px 6px }
.mdk-source-title { color:var(--dsw-alias-label-primary); font-size:13px; line-height:18px; overflow-wrap:anywhere }
.mdk-source-note { color:var(--dsw-alias-label-secondary); font-size:12px; line-height:17px; overflow-wrap:anywhere }
.mdk-source-option { box-sizing:border-box; display:flex; align-items:flex-start; gap:6px; width:100%; min-width:100%; padding:6px 8px; border:0; border-radius:var(--dsw-radius-md); outline:none; background:transparent; color:var(--dsw-alias-label-primary); font:inherit; font-size:13px; line-height:18px; text-align:left; cursor:pointer }
.mdk-source-option:hover:not(:disabled), .mdk-source-option:focus-visible { background:var(--dsw-alias-interactive-bg-hover) }
.mdk-source-option:disabled { color:var(--dsw-alias-label-dimmed); cursor:default }
.mdk-source-option-copy { display:flex; flex:1; flex-direction:column; gap:2px; min-width:0 }
.mdk-source-option-label { overflow-wrap:anywhere }
.mdk-source-option-hint { color:var(--dsw-alias-label-secondary); font-size:12px; line-height:16px; overflow-wrap:anywhere }
.mdk-source-check { flex:0 0 14px; width:14px; color:var(--dsw-alias-label-primary); text-align:center }
.mdk-source-warning { margin:0; padding:4px 8px; color:var(--dsw-alias-state-warn-label); font-size:12px; line-height:17px; overflow-wrap:anywhere }
.mdk-source-alert { margin:0; padding:4px 8px; color:var(--dsw-alias-state-error-primary); font-size:12px; line-height:17px; overflow-wrap:anywhere }
.mdk-source-status { padding:4px 8px; color:var(--dsw-alias-label-secondary); font-size:12px; line-height:17px }
.mdk-source-link { padding:0; border:0; background:transparent; color:var(--dsw-alias-state-business-primary); font:inherit; text-decoration:underline; cursor:pointer }
.mdk-source-link:disabled { opacity:.6; cursor:default }
.mdk-source-divider { height:1px; margin:4px 0; border:0; background:var(--dsw-alias-border-l1,var(--dsw-alias-border-l2)) }
.mdk-source-back { box-sizing:border-box; display:flex; align-items:center; justify-content:center; gap:6px; width:100%; height:32px; padding:0 8px; border:0; border-radius:var(--dsw-radius-md); outline:none; background:transparent; color:var(--dsw-alias-label-secondary); font:inherit; font-size:13px; cursor:pointer }
.mdk-source-back:hover, .mdk-source-back:focus-visible { background:var(--dsw-alias-interactive-bg-hover); color:var(--dsw-alias-label-primary) }
`;

// catalog.js
var presets = [
  // ── 国内 ────────────────────────────────────────────────────────────────
  {
    id: "zhipu",
    name: "智谱 AI",
    group: "国内",
    baseUrl: "https://open.bigmodel.cn/api/paas/v4",
    models: ["glm-4.6", "glm-4.5-air"],
    keywords: "智谱 智谱AI GLM ChatGLM 清华 大模型 国产"
  },
  {
    id: "dashscope",
    name: "阿里云百炼（通义千问）",
    group: "国内",
    baseUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1",
    models: ["qwen3-max", "qwen-plus", "qwen-turbo"],
    keywords: "阿里 阿里云 百炼 通义 通义千问 千问 Qwen DashScope 兼容模式"
  },
  {
    id: "deepseek",
    name: "DeepSeek 深度求索",
    group: "国内",
    baseUrl: "https://api.deepseek.com/v1",
    models: ["deepseek-chat", "deepseek-reasoner"],
    keywords: "深度求索 DeepSeek V3 R1 推理 国产 官方"
  },
  {
    id: "moonshot",
    name: "月之暗面 Kimi",
    group: "国内",
    baseUrl: "https://api.moonshot.cn/v1",
    models: ["kimi-k2-0905-preview", "moonshot-v1-8k"],
    keywords: "月之暗面 Kimi Moonshot 长文本 国产"
  },
  {
    id: "siliconflow",
    name: "硅基流动 SiliconFlow",
    group: "国内",
    baseUrl: "https://api.siliconflow.cn/v1",
    models: ["deepseek-ai/DeepSeek-V3", "Qwen/Qwen3-8B"],
    keywords: "硅基流动 SiliconFlow 聚合 开源模型 推理加速"
  },
  {
    id: "volcengine",
    name: "火山方舟（豆包）",
    group: "国内",
    baseUrl: "https://ark.cn-beijing.volces.com/api/v3",
    models: ["doubao-seed-1-6", "doubao-1-5-pro-32k"],
    keywords: "字节 火山引擎 火山方舟 豆包 Doubao Ark 国产"
  },
  {
    id: "hunyuan",
    name: "腾讯混元",
    group: "国内",
    baseUrl: "https://api.hunyuan.cloud.tencent.com/v1",
    models: ["hunyuan-turbos-latest", "hunyuan-lite"],
    keywords: "腾讯 混元 Hunyuan 元宝 国产"
  },
  {
    id: "spark",
    name: "讯飞星火",
    group: "国内",
    baseUrl: "https://spark-api-open.xf-yun.com/v1",
    models: ["generalv3.5", "4.0Ultra", "spark-lite"],
    keywords: "讯飞 星火 Spark 科大讯飞 国产"
  },
  {
    id: "minimax",
    name: "MiniMax",
    group: "国内",
    baseUrl: "https://api.minimax.chat/v1",
    models: ["MiniMax-M1", "MiniMax-Text-01"],
    keywords: "MiniMax 稀宇 海螺 abab 国产"
  },
  {
    id: "qianfan",
    name: "百度智能云千帆（文心）",
    group: "国内",
    baseUrl: "https://qianfan.baidubce.com/v2",
    models: ["ernie-4.5-turbo-128k", "ernie-speed-128k"],
    keywords: "百度 千帆 文心 ERNIE 智能云 国产"
  },
  // ── 国际 ────────────────────────────────────────────────────────────────
  {
    id: "openai",
    name: "OpenAI",
    group: "国际",
    baseUrl: "https://api.openai.com/v1",
    models: ["gpt-4o-mini", "gpt-4.1", "o4-mini"],
    keywords: "OpenAI GPT ChatGPT o系列 官方 海外"
  },
  {
    id: "anthropic",
    name: "Anthropic Claude",
    group: "国际",
    baseUrl: "https://api.anthropic.com/v1",
    models: ["claude-sonnet-4-20250514", "claude-3-5-haiku-20241022"],
    keywords: "Anthropic Claude 克劳德 官方 海外 兼容层"
  },
  {
    id: "gemini",
    name: "Google Gemini",
    group: "国际",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    models: ["gemini-2.5-pro", "gemini-2.5-flash"],
    keywords: "Google 谷歌 Gemini 双子星 AI Studio 官方 海外"
  },
  {
    id: "mistral",
    name: "Mistral AI",
    group: "国际",
    baseUrl: "https://api.mistral.ai/v1",
    models: ["mistral-large-latest", "codestral-latest"],
    keywords: "Mistral 米斯特拉尔 Codestral 欧洲 海外"
  },
  {
    id: "xai",
    name: "xAI Grok",
    group: "国际",
    baseUrl: "https://api.x.ai/v1",
    models: ["grok-4", "grok-3-mini"],
    keywords: "xAI Grok 马斯克 海外"
  },
  {
    id: "groq",
    name: "Groq",
    group: "国际",
    baseUrl: "https://api.groq.com/openai/v1",
    models: ["llama-3.3-70b-versatile", "qwen/qwen3-32b"],
    keywords: "Groq LPU 低延迟 开源模型 海外"
  },
  // ── 聚合 ────────────────────────────────────────────────────────────────
  {
    id: "openrouter",
    name: "OpenRouter",
    group: "聚合",
    baseUrl: "https://openrouter.ai/api/v1",
    models: ["openai/gpt-4o-mini", "anthropic/claude-sonnet-4", "google/gemini-2.5-flash"],
    keywords: "OpenRouter 聚合 路由 多模型 统一网关"
  },
  {
    id: "together",
    name: "Together AI",
    group: "聚合",
    baseUrl: "https://api.together.xyz/v1",
    models: ["meta-llama/Llama-3.3-70B-Instruct-Turbo", "Qwen/Qwen2.5-72B-Instruct-Turbo"],
    keywords: "Together 聚合 开源模型 推理 托管"
  },
  {
    id: "fireworks",
    name: "Fireworks AI",
    group: "聚合",
    baseUrl: "https://api.fireworks.ai/inference/v1",
    models: ["accounts/fireworks/models/llama-v3p3-70b-instruct"],
    keywords: "Fireworks 聚合 推理 托管 开源模型"
  },
  {
    id: "github-models",
    name: "GitHub Models",
    group: "聚合",
    baseUrl: "https://models.github.ai/inference",
    models: ["gpt-4o-mini", "gpt-4.1"],
    keywords: "GitHub Models 聚合 多厂商 试用"
  },
  // ── 本地 ────────────────────────────────────────────────────────────────
  {
    id: "ollama",
    name: "Ollama",
    group: "本地",
    baseUrl: "http://127.0.0.1:11434/v1",
    models: ["llama3.2", "qwen2.5:7b", "deepseek-r1:7b"],
    keywords: "Ollama 本地 离线 私有 自托管"
  },
  {
    id: "lmstudio",
    name: "LM Studio",
    group: "本地",
    baseUrl: "http://127.0.0.1:1234/v1",
    models: ["local-model"],
    keywords: "LM Studio 本地 桌面 GUI 离线 私有"
  },
  {
    id: "vllm",
    name: "vLLM",
    group: "本地",
    baseUrl: "http://127.0.0.1:8000/v1",
    models: ["Qwen/Qwen2.5-7B-Instruct"],
    keywords: "vLLM 本地 推理引擎 自托管 GPU"
  },
  {
    id: "llamacpp",
    name: "llama.cpp",
    group: "本地",
    baseUrl: "http://127.0.0.1:8080/v1",
    models: ["local-model"],
    keywords: "llama.cpp GGUF 本地 CPU 离线"
  },
  {
    id: "xinference",
    name: "Xinference",
    group: "本地",
    baseUrl: "http://127.0.0.1:9997/v1",
    models: ["qwen2.5-instruct"],
    keywords: "Xinference 本地 模型服务 自托管 推理"
  },
  // ── 自定义 ──────────────────────────────────────────────────────────────
  {
    id: "custom",
    name: "自定义端点",
    group: "自定义",
    baseUrl: "",
    models: [],
    keywords: "自定义 自建 私有 网关 代理 中转 手动填写"
  }
];

// ui/main.jsx
var DEGRADED_STYLE = { fontSize: "12px", opacity: 0.72, padding: "1px 8px", whiteSpace: "nowrap" };
var BadgeErrorBoundary = class extends import_react14.default.Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed) {
      return /* @__PURE__ */ import_react14.default.createElement(
        "span",
        {
          className: "mdk-quota-degraded",
          role: "status",
          style: DEGRADED_STYLE,
          title: this.props.t("quotaError")
        },
        this.props.t("quotaError")
      );
    }
    return this.props.children;
  }
};
function wrapBadge(Component, badgeState, t) {
  return function GuardedSubscriptionUsageBadge(props) {
    const [status, setStatus] = import_react14.default.useState(() => badgeState.get());
    import_react14.default.useEffect(() => badgeState.subscribe(setStatus), []);
    return /* @__PURE__ */ import_react14.default.createElement(BadgeErrorBoundary, { t }, /* @__PURE__ */ import_react14.default.createElement(Component, { ...props }), status.degraded && status.showFallback && /* @__PURE__ */ import_react14.default.createElement(
      "span",
      {
        className: "mdk-quota-degraded",
        role: "status",
        style: DEGRADED_STYLE,
        title: status.reason || t("quotaError")
      },
      t("quotaError")
    ));
  };
}
async function manage(payload, t) {
  const res = await fetch("/api/model-deck/manage", {
    method: "POST",
    credentials: "same-origin",
    redirect: "error",
    cache: "no-store",
    headers: { "content-type": "application/json", "x-model-deck": "1" },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(15e3)
  });
  const data = await res.json().catch(() => null);
  if (res.ok && payload.action === "subscriptions-mode" && (data?.mode || data?.status === "external-conflict")) return data;
  if (res.status === 409 || data?.error?.startsWith?.("[external-conflict]")) throw Object.assign(Error(t("externalConflict")), { status: "external-conflict" });
  if (res.ok && payload.action === "subscriptions-mode" && !data?.error) return null;
  if (!res.ok || !isValidManageResponse(payload?.action, data)) throw Error(data?.error || t("apiError"));
  return data;
}
var main_default = {
  inject: ["slots", "connection", "locale"],
  apply(ctx) {
    const namespace = "modelDeck.panel";
    ctx.effect(() => ctx.locale.register(namespace, {
      zh: { ...panelLocale.zh, externalConflict: "其他插件已占用订阅路由。agy 和自定义模型仍可用。如需内置订阅，请手动停用 dsh-plugin-subscriptions 后重载 Model Deck。" },
      en: { ...panelLocale.en, externalConflict: "Another plugin owns subscriptions. agy and custom models remain available. For built-in subscriptions, manually disable dsh-plugin-subscriptions and reload Model Deck." }
    }));
    const t = ctx.locale.bind(namespace);
    ctx.effect(() => ctx.locale.register("modelDeck.api", apiLocale));
    const apiText = ctx.locale.bind("modelDeck.api");
    let conflictResponse = false;
    const request = (payload) => manage(payload, t).catch((error) => {
      if (error.status === "external-conflict") conflictResponse = true;
      throw error;
    });
    const modelDeck = createModelDeckBridge(request);
    const subscriptionsUi = mountSubscriptions(ctx, {
      getMode: () => request({ action: "subscriptions-mode" }),
      loadSubscriptions: () => loadSubscriptions(),
      wrapBadge: (Component, state) => wrapBadge(Component, state, t),
      modelDeck,
      wrapPage: (Accounts) => function Subscriptions(props) {
        const rpc = ctx.get("connection")?.rpc;
        const agy = useAgyPage(rpc, t);
        const codebuddy = useCodeBuddyPage(rpc, t("language") === "en");
        return /* @__PURE__ */ import_react14.default.createElement(Accounts, { ...props, agy, codebuddy, accountExtras: /* @__PURE__ */ import_react14.default.createElement(import_react14.default.Fragment, null, /* @__PURE__ */ import_react14.default.createElement(Deck, { t: apiText, request, presets })) });
      }
    });
    let disposed = false;
    function LocalModels() {
      const agy = useAgyPage(ctx.get("connection")?.rpc, t);
      const [editing, setEditing] = import_react14.default.useState(false);
      return /* @__PURE__ */ import_react14.default.createElement(import_react14.default.Fragment, null, /* @__PURE__ */ import_react14.default.createElement("button", { type: "button", onClick: () => setEditing(true) }, "Antigravity CLI · ", agy.status), agy.visibility(t), editing && agy.editor(() => setEditing(false), t), /* @__PURE__ */ import_react14.default.createElement(Deck, { t: apiText, request, presets }));
    }
    const releases = [];
    function track(release) {
      if (typeof release !== "function") return;
      if (disposed) {
        try {
          release();
        } catch {
        }
      } else releases.push(release);
    }
    ctx.effect(() => () => {
      disposed = true;
      for (const release of releases.splice(0).reverse()) {
        try {
          release();
        } catch {
        }
      }
    });
    subscriptionsUi.ready.then(() => {
      if (disposed) return;
      if (subscriptionsUi.getError()) {
        if (conflictResponse) return;
        const notice = t("externalConflict");
        track(ctx.slots.inject("conversation.composer.dock", () => ctx.slots.register({
          name: "conversation.composer.dock",
          id: "model-deck-local",
          locale: namespace
        }, function LocalDeck() {
          const dialog = import_react14.default.useRef(null);
          const [open, setOpen] = import_react14.default.useState(false);
          return /* @__PURE__ */ import_react14.default.createElement(import_react14.default.Fragment, null, /* @__PURE__ */ import_react14.default.createElement("button", { type: "button", title: notice, onClick: () => {
            setOpen(true);
            dialog.current.showModal();
          } }, "Model Deck"), /* @__PURE__ */ import_react14.default.createElement("dialog", { "aria-label": "Model Deck", style: { width: "min(90vw, 840px)", maxHeight: "85vh", overflow: "auto" }, ref: dialog, onClose: () => setOpen(false) }, /* @__PURE__ */ import_react14.default.createElement("button", { type: "button", "aria-label": t("language") === "en" ? "Close" : "关闭", onClick: () => dialog.current.close() }, "×"), /* @__PURE__ */ import_react14.default.createElement("p", { role: "status" }, notice), open && /* @__PURE__ */ import_react14.default.createElement(LocalModels, null)));
        })));
        return;
      }
      const inject = (sessionId) => ({
        sessionId,
        t,
        rpc: ctx.get("connection")?.rpc,
        models: () => ctx.get("modelDirectories")
      });
      track(ctx.slots.inject("conversation.composer.dock", () => ctx.slots.register({
        name: "conversation.composer.dock",
        id: "model-deck-native-status",
        order: 5,
        locale: "modelDeck.panel",
        inject
      }, ChatStatus)));
      track(ctx.slots.inject("conversation.input.model.options", () => ctx.slots.register({
        name: "conversation.input.model.options",
        id: "model-deck-session-source",
        order: 10,
        locale: "modelDeck.panel",
        inject
      }, SessionSourceRow)));
      track(ctx.slots.inject("conversation.input.model.pane", () => ctx.slots.register({
        name: "conversation.input.model.pane",
        key: "model-deck-session-source",
        locale: "modelDeck.panel",
        inject
      }, SessionSourcePane)));
    });
  }
};

return module.exports.default;
}});
