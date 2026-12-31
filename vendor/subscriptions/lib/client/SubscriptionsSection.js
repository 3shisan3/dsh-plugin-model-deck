import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
/**
 * Subscriptions settings section: one card per subscription provider with an
 * OAuth login/logout flow driven by the node half's `/subscriptions-auth` RPC
 * channel. Login state lives server-side; the page polls `status` only while
 * a login attempt is busy, so an idle page never polls. Usage snapshots also synchronize
 * through a connection-local memory cache shared with the badge.
 *
 * Every color resolves through a `--dsw-alias-*` design token (the ui-theme
 * design-platform.css values flip under `body[data-ds-dark-theme]`), and
 * every user-visible string goes through the locale-bound `t` of the
 * 'settings.subscriptions' namespace. Buttons and inputs take the
 * native settings vocabulary with shared, scoped control states.
 */
import { creditBalanceText, quotaPercent, quotaText, UsageFreshness, useQuotaClock } from './quota-display.js';
import { useQuotaDisplayMode } from './usage-badge-preferences.js';
import { readUsageCache, subscribeUsage } from './usage-cache.js';
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { en } from './locales.js';
import { resetActionBlock } from './reset-action.js';
import { ProviderAccountManager } from './ProviderAccountManager.js';
import { ProviderActionIcon } from './ProviderActionIcon.js';
import { ProviderRefreshButton } from './ProviderRefreshButton.js';
import { SettingHelp } from './SettingHelp.js';
import { providerSettingsCss } from './provider-settings-styles.js';
import { UsageBadgeDisplaySetting } from './UsageBadgeDisplaySetting.js';
import { callSubscriptionsAuth, SubscriptionsAuthError } from './subscriptions-rpc.js';
export { callSubscriptionsAuth } from './subscriptions-rpc.js';
import { ProviderVisibilitySwitch } from './provider-visibility.js';
import { hideProviderCard, isProviderCardStorageUnavailable, partitionSubscriptionProviders, resetProviderCardDisplay, showAllProviderCards, showProviderCard, useProviderCardDisplay } from './provider-display-preferences.js';
import { classifyCodexQuotaDiagnostic, codexAccountMeta, extractCodexAccountInfo, formatCodexConfirmLabel, formatCodexPlan, groupCodexAccountsByEmail, hasSameEmailWorkspaces, maskEmailInText, redactDiagnosticText, sameEmailWorkspaceCount, summarizeAccountAnomalies, translateCodexCopy } from './codex-workspace.js';
/** Poll cadence while a provider login attempt is busy. */
const POLL_INTERVAL_MS = 2000;
/**
 * Model count above which the expanded default-effort list also offers a name
 * filter; below it the list is short enough to scan.
 */
const MODEL_FILTER_THRESHOLD = 8;
const CLIENT_VERSION_SOURCES = {
    npm: 'clientVersionNpm',
    local: 'clientVersionLocal',
    fallback: 'clientVersionFallback',
    config: 'clientVersionConfig',
};
/** Card display metadata, in page order (names are brand names, not translated). */
const PROVIDERS = [
    { id: 'codex', name: 'Codex (ChatGPT)' },
    { id: 'claude', name: 'Claude' },
    { id: 'grok', name: 'Grok (X Premium)' },
    { id: 'copilot', name: 'GitHub Copilot' },
    { id: 'google-ai-ultra', name: 'Google AI Ultra' },
];
/** Sort connected providers first, then by their display names. */
export function sortedSubscriptionProviders(statuses) {
    const rank = (status) => hasAccount(status) ? 0 : 1;
    return [...PROVIDERS].sort((a, b) => {
        const order = rank(statuses[a.id]) - rank(statuses[b.id]);
        return order || (statuses[a.id]?.displayName || a.name).localeCompare(statuses[b.id]?.displayName || b.name)
            || a.id.localeCompare(b.id);
    });
}
/** Human text of an action failure, SubscriptionsAuthError or not. */
function messageOf(error) {
    return error instanceof Error ? error.message : String(error);
}
/** Copy a keyed map without the entries whose key is not in `live`. */
function dropStale(map, live) {
    const stale = Object.keys(map).filter(key => !live.has(key));
    if (stale.length === 0)
        return map;
    const next = { ...map };
    for (const key of stale)
        delete next[key];
    return next;
}
/**
 * English-dictionary fallback for a missing inject `t` (standalone renders);
 * the slot inject always supplies the locale-bound one.
 * @param key - dictionary key.
 * @param params - `{name}` template params.
 * @returns the template with params substituted.
 */
function fallbackTranslate(key, params) {
    let text = en[key];
    for (const [name, value] of Object.entries(params ?? {})) {
        text = text.replaceAll(`{${name}}`, String(value));
    }
    return text;
}
const styles = {
    section: {
        display: 'flex', flexDirection: 'column', gap: 12, maxWidth: 560,
        color: 'var(--dsw-alias-label-primary)',
    },
    intro: { margin: 0, color: 'var(--dsw-alias-label-tertiary)', fontSize: 14, lineHeight: '22px' },
    card: {
        border: '0.5px solid var(--dsw-alias-settings-card-stroke, var(--dsw-alias-border-l4))',
        borderRadius: 'var(--dsw-radius-xl, 20px)', background: 'var(--dsw-alias-settings-card-fill, var(--dsw-alias-bg-layer-2))',
        padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 6,
    },
    proxyCard: {
        padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 6,
    },
    separator: { borderTop: '0.5px solid var(--dsw-alias-border-l2)' },
    cardHeader: { display: 'flex', alignItems: 'center', gap: 8 },
    dot: { width: 8, height: 8, borderRadius: '50%', flexShrink: 0 },
    name: { fontWeight: 500, fontSize: 14, lineHeight: '22px', color: 'var(--dsw-alias-label-primary)' },
    statusLine: { margin: 0, fontSize: 12, lineHeight: '18px', color: 'var(--dsw-alias-label-tertiary)' },
    clientVersion: { fontSize: 12, lineHeight: '18px', color: 'var(--dsw-alias-label-tertiary)', fontVariantNumeric: 'tabular-nums' },
    errorLine: { margin: 0, fontSize: 12, lineHeight: '18px', color: 'var(--dsw-alias-state-error-primary)' },
    actions: { display: 'flex', gap: 8, marginTop: 4, alignItems: 'center', flexWrap: 'wrap' },
    usage: {
        display: 'flex', flexDirection: 'column', gap: 6, marginTop: 4,
        borderTop: '0.5px solid var(--dsw-alias-border-l2)', paddingTop: 8,
    },
    usageHeader: { display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
    usageTitle: { fontSize: 12, lineHeight: '18px', fontWeight: 500, color: 'var(--dsw-alias-label-secondary)' },
    usagePlan: { fontSize: 12, lineHeight: '18px', color: 'var(--dsw-alias-label-tertiary)' },
    usageRow: { display: 'flex', flexDirection: 'column', gap: 3 },
    usageMeta: {
        display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 4,
        fontSize: 12, lineHeight: '18px', color: 'var(--dsw-alias-label-tertiary)',
    },
    accountRow: {
        display: 'flex', flexDirection: 'column', gap: 6,
        borderTop: '0.5px solid var(--dsw-alias-border-l2)',
        padding: '10px 0 2px', marginTop: 4, minWidth: 0,
    },
    accountHeader: { display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
    accountName: { fontSize: 13, lineHeight: '20px', fontWeight: 500, color: 'var(--dsw-alias-label-primary)', userSelect: 'all', overflowWrap: 'anywhere', minWidth: 0 },
    starButton: {
        border: 'none', padding: 0, width: 24, minHeight: 24,
        font: 'inherit', fontSize: 14, lineHeight: '20px', cursor: 'pointer',
        color: 'var(--dsw-alias-state-warn-label)',
    },
    usageTrack: {
        height: 6, borderRadius: 999, overflow: 'hidden',
        background: 'var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-layer-1))', border: '0.5px solid var(--dsw-alias-border-l2)',
    },
    usageFill: { height: '100%', borderRadius: 999 },
    deviceCode: {
        marginTop: 4, display: 'flex', flexDirection: 'column', gap: 6,
        border: '0.5px solid var(--dsw-alias-border-l2)', borderRadius: 'var(--dsw-radius-lg, 16px)',
        padding: '10px 12px', background: 'var(--dsw-alias-bg-layer-1)',
    },
    deviceCodeText: {
        fontFamily: 'monospace', fontSize: 18, lineHeight: '24px', letterSpacing: 2,
        color: 'var(--dsw-alias-label-primary)', userSelect: 'all',
    },
    proxyField: { display: 'flex', flexDirection: 'column', gap: 4 },
    proxyLabel: { fontSize: 13, fontWeight: 500, lineHeight: '20px', color: 'var(--dsw-alias-label-primary)' },
    proxyInput: { width: '100%' },
    manual: { fontSize: 13, lineHeight: '20px' },
    manualRow: { display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', marginTop: 8 },
    manualInput: { flex: '1 1 200px', minWidth: 0 },
    proxyHint: {
        margin: 0, fontSize: 12, lineHeight: '18px', color: 'var(--dsw-alias-label-tertiary)',
    },
    proxyCheck: {
        display: 'flex', alignItems: 'center', gap: 8,
        fontSize: 13, lineHeight: '20px', color: 'var(--dsw-alias-label-primary)', cursor: 'pointer',
    },
    proxyMessage: { margin: 0, fontSize: 12, lineHeight: '18px' },
    proxyActions: { display: 'flex', gap: 8, alignItems: 'center', justifyContent: 'flex-end', marginTop: 2 },
    modalOverlay: {
        position: 'fixed', inset: 0, zIndex: 1000,
        display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16,
        background: 'var(--dsw-alias-bg-mask-1, #0006)', backdropFilter: 'var(--dsw-mask-blur, none)',
    },
    modal: {
        width: 460, maxWidth: '100%', maxHeight: '90vh', overflowY: 'auto',
        boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: 12,
        padding: '16px 18px', borderRadius: 'var(--dsw-radius-panel, 28px)',
        background: 'var(--dsw-alias-bg-layer-2)', border: 0, boxShadow: 'var(--dsw-elevation-prominent)',
    },
    modalHeader: { display: 'flex', alignItems: 'center', gap: 8 },
    modalTitle: { fontWeight: 500, fontSize: 16, lineHeight: '24px', color: 'var(--dsw-alias-label-primary)' },
    warnBanner: {
        display: 'flex', flexDirection: 'column', gap: 4, marginTop: 4,
        padding: '10px 12px', borderRadius: 'var(--dsw-radius-lg, 12px)',
        border: '0.5px solid var(--dsw-alias-state-warn-label, #d97706)',
        background: 'color-mix(in srgb, var(--dsw-alias-state-warn-label, #d97706) 8%, transparent)',
    },
    warnBannerTitle: {
        fontSize: 12, lineHeight: '18px', fontWeight: 600,
        color: 'var(--dsw-alias-state-warn-label, #b45309)',
    },
    warnBannerBody: {
        margin: 0, fontSize: 12, lineHeight: '18px',
        color: 'var(--dsw-alias-label-secondary)',
    },
};
/** Status dot color for one provider state. */
function dotColor(status) {
    if (status?.busy === true)
        return 'var(--dsw-alias-state-warn-label)';
    if ((status?.accounts.length ?? 0) > 0)
        return 'var(--dsw-alias-state-success-primary)';
    return 'var(--dsw-alias-label-dimmed)';
}
function diagBadgeClass(tone) {
    if (tone === 'error' || tone === 'warn' || tone === 'info')
        return `dsh-codex-badge dsh-codex-badge-diag-${tone}`;
    return 'dsh-codex-badge';
}
/**
 * Whether a provider has at least one connected account. Multi-account made
 * "logged in" a property of the account list rather than a flag, so every
 * logged-in test goes through this one predicate.
 * @param status - the provider's last reported state, possibly absent.
 * @returns true when the provider serves at least one account.
 */
function hasAccount(status) {
    return (status?.accounts.length ?? 0) > 0;
}
export function GoogleOAuthSettings({ status, rpc, t, refresh }) {
    const [open, setOpen] = useState(false);
    const [clientId, setClientId] = useState('');
    const [clientSecret, setClientSecret] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const dialog = useRef(null);
    const title = useId();
    useEffect(() => {
        if (open)
            dialog.current?.showModal();
        else
            dialog.current?.close();
    }, [open]);
    const close = () => { setClientSecret(''); setOpen(false); };
    const save = async (clear = false) => {
        setBusy(true);
        setError('');
        try {
            await callSubscriptionsAuth(rpc, 'setGoogleOAuth', {
                provider: 'google-ai-ultra',
                ...(clear ? { clear: true } : { clientId, ...(clientSecret.trim() ? { clientSecret } : {}) }),
            });
            close();
            await refresh();
        }
        catch (error) {
            setError(messageOf(error));
        }
        finally {
            setBusy(false);
        }
    };
    const sourceLabels = {
        settings: 'googleOAuthSourceSettings', config: 'googleOAuthSourceConfig',
        env: 'googleOAuthSourceEnv', default: 'googleOAuthSourceDefault',
    };
    const source = status?.oauthSource;
    const canKeepSecret = status?.oauthClientSecretSet && clientId.trim() === status.oauthClientId;
    return _jsxs(_Fragment, { children: [status?.oauthError && _jsx("p", { role: "alert", style: styles.errorLine, children: status.oauthError }), _jsxs("details", { className: "dsh-google-oauth-details", children: [_jsxs("summary", { className: "dsh-google-oauth-summary", children: [_jsx("span", { children: translateCodexCopy(t, 'googleOAuthDetailsSummary') }), status?.oauthConfigured && source && _jsx("span", { className: "dsh-codex-badge dsh-codex-badge-muted", children: t(sourceLabels[source]) })] }), _jsxs("div", { className: "dsh-google-oauth-body", children: [_jsx("p", { style: styles.warnBannerBody, children: t('googleOAuthNotice') }), _jsxs("div", { style: styles.actions, children: [_jsx("a", { href: "https://ai.dev/ultra", target: "_blank", rel: "noreferrer", children: t('googlePlans') }), _jsx("a", { href: "https://ai.google.dev/gemini-api/terms#unpaid-services", target: "_blank", rel: "noreferrer", children: t('googleTerms') })] }), _jsxs("div", { style: styles.actions, children: [status?.oauthConfigured && source && _jsx("span", { style: styles.statusLine, children: t('googleOAuthConfigured', { source: t(sourceLabels[source]) }) }), _jsx("button", { type: "button", "aria-haspopup": "dialog", disabled: status?.busy === true, onClick: () => {
                                        setClientId(status?.oauthClientId ?? '');
                                        setClientSecret('');
                                        setError('');
                                        setOpen(true);
                                    }, children: t('googleOAuthEdit') })] })] })] }), _jsx("dialog", { ref: dialog, className: "subscriptions-reset-dialog", "aria-labelledby": title, onCancel: event => { event.preventDefault(); if (!busy)
                    close(); }, onClose: close, style: { ...styles.modal, display: open ? 'flex' : 'none', margin: 'auto', color: 'var(--dsw-alias-label-primary)' }, children: open && _jsxs("form", { style: { display: 'grid', gap: 12, width: '100%' }, onSubmit: event => { event.preventDefault(); void save(); }, children: [_jsx("h3", { id: title, style: styles.modalTitle, children: t('googleOAuthTitle') }), _jsx("p", { style: styles.statusLine, children: t('googleOAuthOverrideHelp') }), _jsxs("label", { style: { ...styles.statusLine, display: 'grid', gap: 4 }, children: [t('googleOAuthClientId'), _jsx("input", { type: "text", value: clientId, onChange: event => setClientId(event.target.value), style: styles.manualInput, autoComplete: "off", spellCheck: false, disabled: busy })] }), _jsxs("label", { style: { ...styles.statusLine, display: 'grid', gap: 4 }, children: [t('googleOAuthClientSecret'), _jsx("input", { type: "password", value: clientSecret, onChange: event => setClientSecret(event.target.value), style: styles.manualInput, autoComplete: "new-password", disabled: busy, placeholder: canKeepSecret ? t('googleOAuthKeepSecret') : undefined })] }), error && _jsx("p", { role: "alert", style: styles.errorLine, children: error }), _jsxs("div", { className: "dsh-subscription-dialog-actions", style: styles.actions, children: [(status?.oauthClientId || status?.oauthClientSecretSet) && _jsx("button", { type: "button", disabled: busy, onClick: () => { void save(true); }, children: t('googleOAuthClear') }), _jsx("button", { type: "button", disabled: busy, onClick: close, children: t('cancel') }), _jsx("button", { className: "dsh-subscription-primary", type: "submit", disabled: busy, children: t('googleOAuthSave') })] })] }) })] });
}
/** The CLI version a route presents, beside the provider name; nothing for routes without one. */
export function ClientVersionTag({ clientVersion, t }) {
    if (clientVersion === undefined)
        return null;
    return (_jsx("span", { style: styles.clientVersion, title: t('clientVersionHint'), children: t('clientVersion', { version: clientVersion.version, source: t(CLIENT_VERSION_SOURCES[clientVersion.source]) }) }));
}
/**
 * One-line status text for one provider state.
 * @param t - section translate.
 * @param status - the provider's last reported state.
 * @returns the localized status line.
 */
function statusText(t, status) {
    if (status === undefined)
        return t('checking');
    if (status.busy)
        return t('loginInProgress');
    if (status.accounts.length > 0)
        return t('loggedInCount', { count: status.accounts.length });
    return t('notLoggedIn');
}
/**
 * Localized label of one usage window (kind, plus the model scope when named).
 * @param t - section translate.
 * @param window - the reported window.
 * @returns e.g. "5-hour window" or "Weekly · Opus".
 */
function usageWindowLabel(t, window) {
    const base = window.kind === 'session'
        ? t('usageSession')
        : window.kind === 'weekly' ? t('usageWeekly') : t('usageWindow');
    return window.scope !== undefined && window.scope !== '' ? `${base} · ${window.scope}` : base;
}
/** Bar fill color: success normally, warn from 80%, error from 95%. Shared with the composer badge. */
export function usageBarColor(usedPercent) {
    if (!Number.isFinite(usedPercent))
        return 'var(--dsw-alias-label-dimmed)';
    if (usedPercent >= 95)
        return 'var(--dsw-alias-state-error-primary)';
    if (usedPercent >= 80)
        return 'var(--dsw-alias-state-warn-label)';
    return 'var(--dsw-alias-state-success-primary)';
}
/** One-line status text of the proxy config card. */
function proxyStatusText(t, proxy, loadError) {
    if (loadError !== undefined)
        return t('proxyLoadFailed', { message: loadError });
    if (proxy === undefined)
        return t('proxyLoading');
    if (proxy.error !== undefined)
        return t('proxyStatusError', { message: proxy.error });
    if (proxy.enabled)
        return t('proxyStatusEnabled', { url: proxy.url });
    return t('proxyStatusNone');
}
/** Feedback-line color of the proxy dialog. */
function messageColor(tone) {
    return tone === 'error'
        ? 'var(--dsw-alias-state-error-primary)'
        : 'var(--dsw-alias-state-success-primary)';
}
/**
 * Derive one provider's default-effort section from its catalog and filter.
 * Pure so the collapsed-header counts and the filter stay testable without a
 * DOM: rows come only from models that advertise levels, the count of the rest
 * rides as one line, and the filter matches display name or model id.
 * @param models - the provider's catalog models, or undefined while loading.
 * @param filter - the raw filter input (trimmed and lowercased here).
 * @returns the section's rows and header counts.
 */
export function deriveModelDefaultsView(models, filter) {
    const all = models ?? [];
    const withEfforts = all.filter(model => model.efforts.length > 0);
    const query = filter.trim().toLowerCase();
    const shown = query === ''
        ? withEfforts
        : withEfforts.filter(model => model.name.toLowerCase().includes(query)
            || model.id.toLowerCase().includes(query));
    return {
        shown,
        total: withEfforts.length,
        overridden: withEfforts.filter(model => model.configured !== undefined).length,
        withoutEfforts: all.length - withEfforts.length,
        showFilter: withEfforts.length > MODEL_FILTER_THRESHOLD,
    };
}
/**
 * Whether the default-effort catalog needs (re)fetching.
 *
 * Fetching is gated on an *attempt* signature rather than on the payload
 * being empty: an empty answer is a legitimate result (a narrowed
 * `config.providers`, or a catalog that is momentarily unavailable), and
 * treating it as "not loaded yet" re-ran this effect forever. The signature
 * also covers the accounts, so logging a second provider in refetches
 * instead of leaving that card on the previous answer.
 * @param input - the decision inputs.
 * @returns true when the caller should start a fetch.
 */
export function shouldFetchModelDefaults(input) {
    if (input.failed)
        return false;
    if (input.loggedIn.length === 0)
        return false;
    // Only an open disclosure pays for the per-model live resolve.
    if (!input.open.some(provider => input.loggedIn.includes(provider)))
        return false;
    return input.loadedFor !== input.signature;
}
/**
 * Stable signature of the accounts a catalog answer depends on. A change
 * means a previous answer is stale (an account arrived or left), so the next
 * open disclosure refetches.
 * @param statuses - the per-provider status snapshot.
 * @returns a signature string, stable across renders with equal accounts.
 */
export function modelDefaultsSignature(statuses) {
    return PROVIDERS
        .map(({ id }) => `${id}:${(statuses[id]?.accounts ?? []).map(account => account.key).sort().join(',')}`)
        .join('|');
}
/**
 * The Subscriptions settings page component.
 * @param props - the slot inject face ({@link SubscriptionsSectionInjected}).
 * @returns the section body, or a notice while the RPC face is absent.
 */
export function SubscriptionsSection(props) {
    const quotaMode = useQuotaDisplayMode();
    const quotaNow = useQuotaClock();
    const displayPref = useProviderCardDisplay();
    const [order, setOrder] = useState(() => {
        try { const ids = JSON.parse(localStorage.getItem("model-deck.provider-order")); return Array.isArray(ids) ? ids : []; }
        catch { return []; }
    });
    const drag = useRef(null);
    const displayPanelId = useId();
    const accountsSectionId = useId();
    const [displayPanelOpen, setDisplayPanelOpen] = useState(false);
    const [displayStorageWarn, setDisplayStorageWarn] = useState(() => isProviderCardStorageUnavailable());
    const [expandedAccounts, setExpandedAccounts] = useState({});
    const toggleAccountGroup = useCallback((groupKey) => {
        setExpandedAccounts(prev => ({ ...prev, [groupKey]: !prev[groupKey] }));
    }, []);
    const { rpc, embedded = false, modelDeck, preferencesOpen = false, preferencesId, onClosePreferences, onAccountsChange, accountsTabId, accountsPanelId, accountsHidden = false } = props;
    const t = props.t ?? fallbackTranslate;
    const [statuses, setStatuses] = useState({});
    const cardRefs = useRef({});
    const focusToRestore = useRef(null);
    const lastAccountsSigRef = useRef(undefined);
    const codexRevision = useRef();
    useEffect(() => {
        const current = statuses.codex;
        if (!current || current.busy || !modelDeck?.refreshCatalog) return;
        const signature = JSON.stringify(current.accounts.map(a => [a.key, a.expiresAt, a.isDefault]));
        if (signature === codexRevision.current) return;
        if (codexRevision.current === undefined || !current.accounts.length) { codexRevision.current = signature; return; }
        // After an account change the immediate DSH read can precede catalog discovery.
        const timer = setTimeout(() => {
            codexRevision.current = signature;
            void modelDeck.refreshCatalog('codex').catch(() => {});
        }, 1200);
        return () => clearTimeout(timer);
    }, [statuses.codex, modelDeck]);
    useLayoutEffect(() => {
        const previous = focusToRestore.current;
        focusToRestore.current = null;
        if (!previous || (document.activeElement !== document.body && document.activeElement !== previous.element))
            return;
        if (previous.element.isConnected)
            previous.element.focus();
        else
            cardRefs.current[previous.provider]?.focus();
    }, [statuses]);
    const sortedProviders = sortedSubscriptionProviders(statuses);
    const [actionErrors, setErrors] = useState({});
    const [pollError, setPollError] = useState();
    const errors = pollError ? { ...Object.fromEntries(PROVIDERS.map(({ id }) => [id, pollError])), ...actionErrors } : actionErrors;
    const statusSequence = useRef(0);
    const appliedSequence = useRef(0);
    const [manualDrafts, setManualDrafts] = useState({
        codex: '', claude: '', grok: '', copilot: '', 'google-ai-ultra': '',
    });
    /** Pending device-flow codes (copilot), shown while the attempt polls. */
    const [deviceCodes, setDeviceCodes] = useState({});
    const [copiedCode, setCopiedCode] = useState(undefined);
    /** Usage snapshots keyed `${provider}:${accountKey}` — every account tracks its own windows. */
    const [usages, setUsages] = useState({});
    const [usageErrors, setUsageErrors] = useState({});
    const [usageLoading, setUsageLoading] = useState({});
    const [resetConfirmation, setResetConfirmation] = useState();
    const [resetBusy, setResetBusy] = useState(false);
    const [resetAcknowledged, setResetAcknowledged] = useState(false);
    const [resetMessage, setResetMessage] = useState('');
    const [resetAccount, setResetAccount] = useState();
    const resetDialogRef = useRef(null);
    useEffect(() => {
        if (resetConfirmation)
            resetDialogRef.current?.showModal();
        else
            resetDialogRef.current?.close();
    }, [resetConfirmation]);
    const resetInflight = useRef(false);
    const mountedRef = useRef(true);
    const pollersRef = useRef(new Map());
    /** Accounts with a `usage` call in flight; guards the auto-fetch effect against re-entry. */
    const usageInflightRef = useRef(new Set());
    /** Proxy config as last answered by `proxyGet`/`proxySet`. */
    const [proxy, setProxy] = useState(undefined);
    const [proxyLoadError, setProxyLoadError] = useState(undefined);
    /** Proxy dialog state (draft fields; the password never pre-fills). */
    const [proxyOpen, setProxyOpen] = useState(false);
    const [managedProvider, setManagedProvider] = useState();
    const [proxyEnabled, setProxyEnabled] = useState(false);
    const [proxyUrl, setProxyUrl] = useState('');
    const [proxyUsername, setProxyUsername] = useState('');
    const [proxyPassword, setProxyPassword] = useState('');
    const [proxyClearPassword, setProxyClearPassword] = useState(false);
    const [proxyBypass, setProxyBypass] = useState('');
    const [proxySaving, setProxySaving] = useState(false);
    const [proxyTesting, setProxyTesting] = useState(false);
    const [proxyMessage, setProxyMessage] = useState(undefined);
    const [proxyTestResult, setProxyTestResult] = useState(undefined);
    const setProviderError = useCallback((provider, message) => {
        if (!mountedRef.current)
            return;
        setErrors((prev) => {
            const next = { ...prev };
            if (message === undefined)
                delete next[provider];
            else
                next[provider] = message;
            return next;
        });
    }, []);
    const stopPolling = useCallback((provider) => {
        const poller = pollersRef.current.get(provider);
        if (poller !== undefined) {
            clearInterval(poller);
            pollersRef.current.delete(provider);
        }
    }, []);
    /** Refetch every provider's status; stop a provider's poller once its attempt settles. */
    const refresh = useCallback(async () => {
        if (rpc === undefined)
            return;
        const seq = ++statusSequence.current;
        let response;
        try {
            response = await callSubscriptionsAuth(rpc, 'status', {});
        }
        catch (error) {
            // A failed poll must not kill the page; busy providers keep polling and
            // the action paths report their own errors. But staying silent turns a
            // persistent failure into an endless "Checking…" — show it instead.
            if (mountedRef.current && seq > appliedSequence.current) {
                appliedSequence.current = seq;
                setPollError(messageOf(error));
            }
            return;
        }
        if (!mountedRef.current || seq <= appliedSequence.current)
            return;
        appliedSequence.current = seq;
        setPollError(undefined);
        const focused = document.activeElement;
        const provider = focused instanceof HTMLElement ? focused.closest('[data-subscription-provider]')?.dataset.subscriptionProvider : undefined;
        focusToRestore.current = focused instanceof HTMLElement && provider ? { element: focused, provider } : null;
        setStatuses(response.providers);
        const accountsSig = modelDefaultsSignature(response.providers);
        if (lastAccountsSigRef.current !== undefined && lastAccountsSigRef.current !== accountsSig) {
            onAccountsChange?.();
        }
        lastAccountsSigRef.current = accountsSig;
        for (const { id } of PROVIDERS) {
            const status = response.providers[id];
            if (status && !status.busy) {
                stopPolling(id);
                // The attempt settled (success, timeout, or cancel): drop the code card.
                setDeviceCodes((prev) => {
                    if (prev[id] === undefined)
                        return prev;
                    const next = { ...prev };
                    delete next[id];
                    return next;
                });
            }
        }
    }, [rpc, stopPolling, onAccountsChange]);
    const startPolling = useCallback((provider) => {
        if (pollersRef.current.has(provider))
            return;
        pollersRef.current.set(provider, setInterval(() => { void refresh(); }, POLL_INTERVAL_MS));
    }, [refresh]);
    // Initial load; every busy provider (e.g. an attempt started before a page
    // reload) resumes polling. Teardown clears pollers and the mounted guard.
    useEffect(() => {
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
    const loadUsage = useCallback(async (provider, account, force = false) => {
        const key = `${provider}:${account}`;
        if (rpc === undefined || usageInflightRef.current.has(key))
            return;
        usageInflightRef.current.add(key);
        setUsageLoading(prev => ({ ...prev, [key]: true }));
        try {
            const usage = await callSubscriptionsAuth(rpc, 'usage', { provider, account, ...force ? { force: true } : {} });
            if (!mountedRef.current)
                return;
            setUsages(prev => ({ ...prev, [key]: usage }));
            setUsageErrors((prev) => {
                const next = { ...prev };
                delete next[key];
                return next;
            });
        }
        catch (error) {
            if (mountedRef.current)
                setUsageErrors(prev => ({ ...prev, [key]: messageOf(error) }));
        }
        finally {
            usageInflightRef.current.delete(key);
            if (mountedRef.current)
                setUsageLoading(prev => ({ ...prev, [key]: false }));
        }
    }, [rpc]);
    // Synchronize existing telemetry without polling providers or invoking routing.
    useEffect(() => {
        if (!rpc)
            return;
        const sync = (key, usage) => {
            const live = PROVIDERS.some(({ id }) => statuses[id]?.accounts.some(account => `${id}:${account.key}` === key));
            if (!live)
                return;
            setUsages(previous => ({ ...previous, [key]: usage }));
            if (!usage.refreshFailed)
                setUsageErrors(previous => {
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
        window.addEventListener('focus', focus);
        return () => { unsubscribe(); window.removeEventListener('focus', focus); };
    }, [rpc, statuses]);
    async function prepareReset(account) {
        if (!rpc || resetInflight.current)
            return;
        resetInflight.current = true;
        setResetBusy(true);
        setResetAccount(account);
        setResetConfirmation(undefined);
        setResetMessage('');
        try {
            const result = await callSubscriptionsAuth(rpc, 'prepareReset', { account });
            setResetAcknowledged(false);
            setResetConfirmation({ ...result, account });
        }
        catch (error) {
            setResetMessage(messageOf(error));
        }
        finally {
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
        setResetConfirmation(undefined);
        try {
            await callSubscriptionsAuth(rpc, 'consumeReset', { account, ticket });
            setResetMessage(t('resetUseSuccess'));
        }
        catch (error) {
            setResetMessage(messageOf(error));
        }
        finally {
            await loadUsage('codex', account, true);
            resetInflight.current = false;
            setResetBusy(false);
        }
    }
    // Fetch usage once an account is logged in; drop the snapshots of accounts
    // that vanished so a re-login refetches. A failed lookup does not auto-retry
    // — the per-account Refresh button is the retry path.
    useEffect(() => {
        const live = new Set();
        for (const { id } of PROVIDERS) {
            if (id === 'google-ai-ultra')
                continue;
            for (const account of statuses[id]?.accounts ?? []) {
                const key = `${id}:${account.key}`;
                live.add(key);
                if (usages[key] === undefined && usageErrors[key] === undefined)
                    void loadUsage(id, account.key);
            }
        }
        setUsages(prev => dropStale(prev, live));
        setUsageErrors(prev => dropStale(prev, live));
    }, [statuses, usages, usageErrors, loadUsage]);
    const login = useCallback(async (provider, method) => {
        if (rpc === undefined)
            return;
        setProviderError(provider, undefined);
        try {
            const response = await callSubscriptionsAuth(rpc, 'login', {
                provider,
                ...method === undefined ? {} : { method },
            });
            if (typeof response.authorizeUrl === 'string' && response.authorizeUrl === '') {
                // Instant login (e.g. imported from Claude Code credentials)
                await refresh();
                return;
            }
            if (typeof response.authorizeUrl !== 'string') {
                throw new SubscriptionsAuthError(t('loginMissingUrl'));
            }
            if (!mountedRef.current)
                return;
            // Optimistic busy so Cancel and the manual fallback appear before the first poll tick.
            appliedSequence.current = ++statusSequence.current;
            setStatuses(prev => ({
                ...prev,
                [provider]: { accounts: prev[provider]?.accounts ?? [], ...prev[provider], busy: true },
            }));
            if (typeof response.userCode === 'string' && response.userCode.length > 0) {
                // Device flow: show the code card instead of opening the page blind —
                // the user copies the code first, then opens the verification page.
                setDeviceCodes(prev => ({ ...prev, [provider]: { userCode: response.userCode, verificationUrl: response.authorizeUrl } }));
            }
            else {
                window.open(response.authorizeUrl, '_blank', 'noopener');
            }
            startPolling(provider);
        }
        catch (error) {
            setProviderError(provider, messageOf(error));
        }
    }, [rpc, t, setProviderError, startPolling]);
    const cancel = useCallback(async (provider) => {
        if (rpc === undefined)
            return;
        stopPolling(provider);
        try {
            await callSubscriptionsAuth(rpc, 'cancel', { provider });
        }
        catch (error) {
            setProviderError(provider, messageOf(error));
        }
        await refresh();
    }, [rpc, stopPolling, setProviderError, refresh]);
    const submitManual = useCallback(async (provider) => {
        if (rpc === undefined)
            return;
        const input = manualDrafts[provider].trim();
        if (input === '')
            return;
        setProviderError(provider, undefined);
        try {
            await callSubscriptionsAuth(rpc, 'manual', { provider, input });
            if (mountedRef.current)
                setManualDrafts(prev => ({ ...prev, [provider]: '' }));
        }
        catch (error) {
            setProviderError(provider, messageOf(error));
        }
        await refresh();
    }, [rpc, manualDrafts, setProviderError, refresh]);
    const logout = useCallback(async (provider, account, display, name, revoke = false) => {
        if (rpc === undefined)
            return;
        if (!window.confirm(t(revoke ? 'googleDisconnectConfirm' : 'logoutAccountConfirm', { provider: name, account: display })))
            return;
        setProviderError(provider, undefined);
        try {
            const result = await callSubscriptionsAuth(rpc, 'logout', { provider, account, ...(revoke ? { revoke } : {}) });
            if (result.warning)
                setProviderError(provider, t('googleDisconnectWarning'));
        }
        catch (error) {
            setProviderError(provider, messageOf(error));
        }
        await refresh();
    }, [rpc, t, setProviderError, refresh]);
    const switching = useRef(new Set());
    const [defaultPending, setDefaultPending] = useState({});
    const setDefault = useCallback(async (provider, account) => {
        if (!rpc || switching.current.has(provider)) return;
        switching.current.add(provider);
        setDefaultPending(curr => ({ ...curr, [provider]: true }));
        setProviderError(provider, undefined);
        try {
            await callSubscriptionsAuth(rpc, 'setDefault', { provider, account });
            if (mountedRef.current) await refresh();
        } catch (error) {
            setProviderError(provider, messageOf(error));
        } finally {
            switching.current.delete(provider);
            if (mountedRef.current)
                setDefaultPending(curr => ({ ...curr, [provider]: false }));
        }
    }, [rpc, setProviderError, refresh]);
    const copyDeviceCode = useCallback((provider, userCode) => {
        void navigator.clipboard?.writeText(userCode).then(() => {
            if (!mountedRef.current)
                return;
            setCopiedCode(provider);
            setTimeout(() => {
                if (mountedRef.current) {
                    setCopiedCode(current => current === provider ? undefined : current);
                }
            }, 1500);
        }).catch(() => undefined);
    }, []);
    // Proxy configuration: load once on mount; the dialog drives proxySet/proxyTest.
    useEffect(() => {
        if (rpc === undefined)
            return;
        let alive = true;
        void callSubscriptionsAuth(rpc, 'proxyGet', {}).then((view) => {
            if (!alive)
                return;
            setProxy(view);
            setProxyLoadError(undefined);
        }).catch((error) => {
            if (alive)
                setProxyLoadError(messageOf(error));
        });
        return () => { alive = false; };
    }, [rpc]);
    useEffect(() => {
        if (!proxyOpen)
            return;
        const onKey = (event) => {
            if (event.key === 'Escape')
                setProxyOpen(false);
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [proxyOpen]);
    useEffect(() => {
        if (!preferencesOpen || proxyOpen || managedProvider !== undefined || resetConfirmation !== undefined || onClosePreferences === undefined)
            return;
        const onKey = (event) => {
            if (event.key === 'Escape')
                onClosePreferences();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [preferencesOpen, proxyOpen, managedProvider, resetConfirmation, onClosePreferences]);
    useEffect(() => {
        if (!displayPanelOpen || accountsHidden || proxyOpen || managedProvider !== undefined || resetConfirmation !== undefined)
            return;
        const onKey = (event) => {
            if (event.key === 'Escape')
                setDisplayPanelOpen(false);
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [displayPanelOpen, accountsHidden, proxyOpen, managedProvider, resetConfirmation]);
    const handleShowProvider = useCallback((provider) => {
        const res = showProviderCard(provider, displayPref);
        setDisplayStorageWarn(!res.saved);
    }, [displayPref]);
    const handleHideProvider = useCallback((provider) => {
        const res = hideProviderCard(provider, displayPref);
        setDisplayStorageWarn(!res.saved);
    }, [displayPref]);
    const handleShowAllProviders = useCallback(() => {
        const res = showAllProviderCards();
        setDisplayStorageWarn(!res.saved);
    }, []);
    const handleResetAutoProviders = useCallback(() => {
        const res = resetProviderCardDisplay();
        setDisplayStorageWarn(!res.saved);
    }, []);
    const openProxyDialog = useCallback(() => {
        if (proxy === undefined)
            return;
        setProxyEnabled(proxy.enabled);
        setProxyUrl(proxy.url);
        setProxyUsername(proxy.username ?? '');
        setProxyPassword('');
        setProxyClearPassword(false);
        setProxyBypass(proxy.bypass.join(', '));
        setProxyMessage(undefined);
        setProxyTestResult(undefined);
        setProxyOpen(true);
    }, [proxy]);
    const saveProxy = useCallback(async () => {
        if (rpc === undefined)
            return;
        setProxySaving(true);
        setProxyMessage(undefined);
        try {
            const view = await callSubscriptionsAuth(rpc, 'proxySet', {
                enabled: proxyEnabled,
                url: proxyUrl.trim(),
                username: proxyUsername,
                ...proxyClearPassword ? { password: null } : proxyPassword !== '' ? { password: proxyPassword } : {},
                bypass: proxyBypass.split(/[,\n]/).map(entry => entry.trim()).filter(entry => entry !== ''),
            });
            setProxy(view);
            setProxyLoadError(undefined);
            setProxyMessage({ tone: 'success', text: t('proxySaved') });
            setProxyOpen(false);
        }
        catch (error) {
            setProxyMessage({ tone: 'error', text: t('proxySaveFailed', { message: messageOf(error) }) });
        }
        finally {
            setProxySaving(false);
        }
    }, [rpc, proxyEnabled, proxyUrl, proxyUsername, proxyPassword, proxyClearPassword, proxyBypass, t]);
    const testProxy = useCallback(async () => {
        if (rpc === undefined || proxyTesting)
            return;
        setProxyTesting(true);
        setProxyTestResult(undefined);
        try {
            // Test the dialog's current inputs (they do not need to be saved first);
            // the host builds a throwaway agent for the probe.
            setProxyTestResult(await callSubscriptionsAuth(rpc, 'proxyTest', {
                proxy: {
                    url: proxyUrl.trim(),
                    ...proxyUsername.trim() !== '' ? { username: proxyUsername.trim() } : {},
                    ...proxyPassword !== '' ? { password: proxyPassword } : {},
                },
            }));
        }
        catch (error) {
            setProxyTestResult({ ok: false, viaProxy: false, error: messageOf(error) });
        }
        finally {
            setProxyTesting(false);
        }
    }, [rpc, proxyTesting, proxyUrl, proxyUsername, proxyPassword]);
    const proxyCardNode = (_jsxs("div", { className: "dsh-subscription-settings-card", style: { ...styles.card, padding: '14px 16px', gap: 8 }, children: [_jsxs("div", { style: styles.cardHeader, children: [_jsx("span", { style: {
                            ...styles.dot,
                            background: proxy?.enabled === true
                                ? 'var(--dsw-alias-state-success-primary)'
                                : 'var(--dsw-alias-label-dimmed)',
                        } }), _jsx("span", { style: styles.name, children: t('proxyTitle') }), _jsx("button", { type: "button", style: { marginLeft: 'auto', flexShrink: 0 }, disabled: proxy === undefined, onClick: openProxyDialog, children: t('proxyConfigure') })] }), _jsx("p", { style: styles.statusLine, children: proxyStatusText(t, proxy, proxyLoadError) })] }));
    const preferencesNode = (_jsxs("section", { id: preferencesId, className: "dsh-subscriptions-preferences-panel", "aria-label": t('preferencesTitle'), children: [_jsxs("div", { className: "dsh-subscriptions-preferences-header", children: [_jsx("h2", { className: "dsh-subscriptions-preferences-title", children: t('preferencesTitle') }), onClosePreferences !== undefined && (_jsx("button", { type: "button", className: "dsh-subscription-quiet", onClick: onClosePreferences, children: t('preferencesClose') }))] }), _jsxs("div", { className: "dsh-subscriptions-preferences-grid", children: [_jsx(UsageBadgeDisplaySetting, { t: t }), rpc !== undefined && proxyCardNode] })] }));
    const outerClassName = embedded ? 'dsh-subscriptions-settings dsh-subscriptions-settings-embedded' : 'dsh-subscriptions-settings';
    const outerStyle = embedded && accountsPanelId !== undefined
        ? { color: 'var(--dsw-alias-label-primary)' }
        : embedded
            ? { ...styles.section, maxWidth: 'none', width: '100%' }
            : styles.section;
    const wrapAccountsPanel = (content) => {
        if (accountsPanelId === undefined)
            return content;
        return (_jsxs("div", { id: accountsPanelId, role: "tabpanel", "aria-labelledby": accountsTabId, "data-subscriptions-tabpanel": "accounts", className: "dsh-subscriptions-accounts-panel", hidden: accountsHidden, children: [content, props.accountExtras] }));
    };
    if (rpc === undefined) {
        return (_jsxs("div", { className: outerClassName, style: outerStyle, children: [_jsx("style", { children: providerSettingsCss }), preferencesOpen && preferencesNode, wrapAccountsPanel(_jsx("p", { style: styles.intro, children: t('unavailable') }))] }));
    }
    const partition = partitionSubscriptionProviders(sortedProviders, statuses, errors, deviceCodes, displayPref);
    const lockReasonLabel = (reason) => {
        if (reason === 'connected')
            return translateCodexCopy(t, 'displayLockedConnected');
        if (reason === 'busy')
            return translateCodexCopy(t, 'displayLockedBusy');
        if (reason === 'error')
            return translateCodexCopy(t, 'displayLockedError');
        return '';
    };
    const renderAccountDetailRow = (id, name, account) => {
        const usageKey = `${id}:${account.key}`;
        const usage = usages[usageKey];
        const shownWindows = usage?.windows ?? [];
        const usageError = usageErrors[usageKey];
        const safeUsageError = id === 'codex' && usageError !== undefined ? (redactDiagnosticText(usageError) ?? usageError) : usageError;
        const display = account.account ?? account.key;
        const codexInfo = id === 'codex' ? extractCodexAccountInfo(account, undefined, usage, t) : undefined;
        const meta = codexInfo ?? codexAccountMeta(account, usage);
        const confirmDisplay = id === 'codex' ? formatCodexConfirmLabel(account, usage, t) : display;
        const sortedCredits = [...(usage?.resetCredits ?? [])].sort((a, b) => (a.expiresAt ?? Infinity) - (b.expiresAt ?? Infinity));
        const balance = id === 'codex' ? creditBalanceText(usage?.credits, t) : undefined;
        const resetCount = sortedCredits.length === 1 ? t('resetCreditAvailable') : t('resetCreditsAvailable', { count: sortedCredits.length });
        const nextReset = sortedCredits.find(c => c.expiresAt === undefined || c.expiresAt > Date.now());
        const resetBlock = usage ? resetActionBlock(usage) : 'resetUseRefresh';
        const resetDisabled = resetBusy || resetBlock !== undefined;
        const isLoadingUsage = usageLoading[usageKey] === true;
        const codexDiag = id === 'codex' ? classifyCodexQuotaDiagnostic({ usage, error: usageError, loading: isLoadingUsage }) : undefined;
        const showUsage = id === 'codex' || usage !== undefined || usageError !== undefined || isLoadingUsage;
        const isDefault = id === 'codex' ? codexInfo.isDefault === true : account.isDefault === true;
        const showSetDefaultAction = id === 'codex' && codexInfo.isDefault === false;
        const visibleDiags = id === 'codex'
            ? codexInfo.diagnostics.filter(diag => diag.tone === 'error' || diag.retryable)
            : [];
        const collapsedDiags = id === 'codex'
            ? codexInfo.diagnostics.filter(diag => diag.tone !== 'error' && !diag.retryable)
            : [];
        return (_jsxs("div", { "data-account-key": account.key, className: "dsh-subscription-account-row", style: { ...styles.accountRow, minWidth: 0, maxWidth: '100%', boxSizing: 'border-box' }, children: [_jsxs("div", { className: "dsh-subscription-account-header", style: styles.accountHeader, children: [_jsx("button", { type: "button", style: styles.starButton, title: isDefault ? t('defaultBadge') : t('setDefault'), disabled: !!defaultPending[id], onClick: () => {
                                if (!isDefault)
                                    void setDefault(id, account.key);
                            }, children: isDefault ? '★' : '☆' }), _jsxs("div", { className: "dsh-subscription-account-identity", children: [_jsx("span", { style: { ...styles.accountName, minWidth: 0, overflowWrap: 'anywhere', wordBreak: 'break-word' }, children: id === 'codex' ? (codexInfo.label || display) : display }), id === 'codex' ? (_jsxs("span", { className: "dsh-codex-badges", children: [codexInfo.isDefault !== undefined && _jsx("span", { className: codexInfo.isDefault ? 'dsh-codex-badge dsh-codex-badge-default' : 'dsh-codex-badge dsh-codex-badge-muted', children: translateCodexCopy(t, codexInfo.isDefault ? 'codexAccountDefault' : 'codexAccountNonDefault') }), codexInfo.plan !== undefined && _jsx("span", { className: "dsh-codex-badge dsh-codex-badge-plan", children: codexInfo.plan }), codexInfo.workspaceHint !== undefined && _jsx("span", { className: "dsh-codex-badge dsh-codex-badge-workspace", "aria-label": t('codexWorkspaceTagAria', { hint: codexInfo.workspaceHint }), title: t('codexWorkspaceTagAria', { hint: codexInfo.workspaceHint }), children: t('codexWorkspaceTag', { hint: codexInfo.workspaceHint }) })] })) : (_jsxs(_Fragment, { children: [account.plan !== undefined && (_jsx("span", { style: styles.usagePlan, children: account.plan })), meta.workspaceHint !== undefined && (_jsx("span", { className: "dsh-codex-badge dsh-codex-badge-workspace", "aria-label": t('codexWorkspaceTagAria', { hint: meta.workspaceHint }), title: t('codexWorkspaceTagAria', { hint: meta.workspaceHint }), children: t('codexWorkspaceTag', { hint: meta.workspaceHint }) }))] })), account.expiresAt !== undefined && (_jsx("span", { style: styles.statusLine, children: t('accountExpires', { date: new Date(account.expiresAt).toLocaleString() }) }))] }), _jsxs("div", { className: "dsh-subscription-account-actions", children: [showSetDefaultAction && _jsx("button", { type: "button", "data-codex-set-default": "true", disabled: !!defaultPending[id], onClick: () => { void setDefault(id, account.key); }, children: t('setDefault') }), _jsx("button", { type: "button", style: { flexShrink: 0 }, onClick: () => { void logout(id, account.key, confirmDisplay, name); }, children: t('logout') }), id === 'google-ai-ultra' && _jsx("button", { type: "button", onClick: () => { void logout(id, account.key, display, name, true); }, children: t('googleDisconnect') })] })] }), id === 'codex' && (_jsxs("div", { className: "dsh-codex-account-meta", children: [_jsx("span", { className: "dsh-codex-meta-item", children: codexInfo.email !== undefined ? translateCodexCopy(t, 'codexAccountEmail', { email: codexInfo.email }) : translateCodexCopy(t, 'codexAccountEmailMissing') }), _jsx("span", { className: "dsh-codex-meta-item", children: codexInfo.rawPlan !== undefined ? translateCodexCopy(t, 'codexAccountPlan', { plan: codexInfo.rawPlan }) : translateCodexCopy(t, 'codexAccountPlanUnknown') }), codexInfo.workspaceHint !== undefined && (_jsx("span", { className: "dsh-codex-meta-item", children: t('codexWorkspaceTag', { hint: codexInfo.workspaceHint }) }))] })), visibleDiags.length > 0 && (_jsx("div", { className: "dsh-codex-account-diags", children: visibleDiags.map((diag, diagIndex) => (_jsxs("div", { className: `dsh-codex-account-diag dsh-codex-account-diag-${diag.tone}`, role: diag.tone === 'error' ? 'alert' : 'note', "data-codex-account-diagnostic": diag.code, children: [_jsx("span", { children: diag.text }), diag.retryable && _jsx("button", { type: "button", "data-codex-retry-account": "true", onClick: () => { void refresh(); if (diag.code === 'usage-failed')
                                    void loadUsage(id, account.key, true); }, children: translateCodexCopy(t, 'codexStatusRetry') })] }, `${diag.code}-${diagIndex}`))) })), showUsage && (_jsxs("div", { style: styles.usage, children: [_jsxs("div", { style: { ...styles.usageHeader, flexWrap: 'wrap', minWidth: 0 }, children: [_jsx("span", { style: styles.usageTitle, children: t('usageTitle') }), usage?.plan !== undefined && (_jsx("span", { style: styles.usagePlan, children: t('usagePlan', { plan: id === 'codex' ? (meta.plan ?? usage.plan) : usage.plan }) })), codexDiag && _jsx("span", { className: diagBadgeClass(codexDiag.tone), "data-codex-diag-badge": codexDiag.category, children: t(codexDiag.labelKey) }), usage?.supported !== false && _jsx(ProviderRefreshButton, { label: t('usageRefresh'), disabled: isLoadingUsage, onClick: () => { void loadUsage(id, account.key, true); } })] }), usage && _jsx(UsageFreshness, { usage: usage, t: t }), usage === undefined && safeUsageError === undefined && (_jsx("p", { style: styles.statusLine, children: t('usageLoading') })), safeUsageError !== undefined && (_jsxs("div", { role: "alert", className: "dsh-codex-error-row", children: [_jsx("span", { style: styles.errorLine, children: t('usageError', { message: safeUsageError }) }), _jsx("button", { type: "button", "data-codex-retry-usage": "true", disabled: isLoadingUsage, onClick: () => { void loadUsage(id, account.key, true); }, children: t('usageRetry') })] })), shownWindows.map((window, index) => {
                            const percent = quotaPercent(window.usedPercent, quotaMode);
                            return (_jsxs("div", { style: styles.usageRow, children: [_jsxs("div", { style: { ...styles.usageMeta, flexWrap: 'wrap', minWidth: 0 }, children: [_jsx("span", { children: usageWindowLabel(t, window) }), _jsxs("span", { style: { color: usageBarColor(window.usedPercent), fontVariantNumeric: 'tabular-nums' }, children: [quotaText(window.usedPercent, quotaMode, t), window.resetsAt !== undefined
                                                        && ` · ${t('usageResets', { date: new Date(window.resetsAt).toLocaleString() })}${window.resetsAt <= quotaNow ? ` · ${t('quotaExpiredWindow')}` : ''}`] })] }), _jsx("div", { style: styles.usageTrack, "aria-hidden": true, children: _jsx("div", { style: { ...styles.usageFill, width: `${percent ?? 0}%`, background: usageBarColor(window.usedPercent) } }) })] }, index));
                        }), id === 'codex' && (balance !== undefined || usage?.resetCredits !== undefined || (resetAccount === account.key && !!resetMessage)) && (_jsxs("div", { className: "subscriptions-credit-summary", style: styles.statusLine, children: [sortedCredits.length > 0 ? (_jsxs("details", { className: "subscriptions-reset-credits", children: [_jsxs("summary", { children: [balance !== undefined && _jsx("span", { children: balance }), _jsxs("span", { className: "subscriptions-reset-count", children: [_jsx("span", { children: resetCount }), _jsxs("span", { className: "subscriptions-reset-disclosure", children: [_jsx("span", { className: "subscriptions-reset-expand", children: t('modelsExpand') }), _jsx("span", { className: "subscriptions-reset-collapse", children: t('modelsCollapse') }), _jsx("svg", { "aria-hidden": "true", width: "12", height: "12", viewBox: "0 0 16 16", children: _jsx("path", { d: "m4 6 4 4 4-4", fill: "none", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round", strokeLinejoin: "round" }) })] })] })] }), _jsx("div", { className: "subscriptions-reset-list", children: sortedCredits.map((credit, index) => (_jsxs("div", { className: "subscriptions-reset-row", children: [_jsx("span", { children: credit.expiresAt === undefined ? t('resetCreditExpiryUnknown') : t('resetCreditExpires', { date: new Date(credit.expiresAt).toLocaleString() }) }), credit === nextReset && (_jsx("button", { type: "button", "aria-disabled": resetDisabled, title: t(resetBusy ? 'resetUseChecking' : resetBlock ?? 'resetUseReady'), style: { height: 22, minHeight: 22, padding: '0 7px',
                                                            opacity: resetDisabled ? 0.35 : 1, cursor: resetDisabled ? 'not-allowed' : 'pointer' }, onClick: () => { if (!resetDisabled)
                                                            void prepareReset(account.key); }, children: resetBusy && resetAccount === account.key ? t('resetUseChecking') : t('resetUseButton') }))] }, credit.id ?? index))) })] })) : (balance !== undefined || usage?.resetCredits !== undefined) && _jsxs("div", { className: "subscriptions-credit-line", children: [balance !== undefined && _jsx("span", { children: balance }), usage?.resetCredits !== undefined && _jsx("span", { className: "subscriptions-reset-count", children: resetCount })] }), resetAccount === account.key && resetMessage && _jsx("p", { role: "status", style: styles.statusLine, children: resetMessage })] })), id === 'codex' && usage?.resetCreditsError !== undefined && (_jsx("p", { style: styles.errorLine, children: t('resetCreditsError', { message: redactDiagnosticText(usage.resetCreditsError) ?? usage.resetCreditsError }) }))] })), id === 'codex' && codexInfo.workspaces.length > 0 && (_jsxs("details", { className: "dsh-codex-workspaces", "data-codex-known-workspaces": "true", children: [_jsx("summary", { className: "dsh-codex-workspaces-summary", children: _jsx("span", { className: "dsh-codex-workspaces-title", children: translateCodexCopy(t, 'codexKnownWorkspacesCount', { count: codexInfo.workspaces.length }) }) }), _jsxs("div", { className: "dsh-codex-workspaces-body", children: [_jsx("small", { className: "dsh-subscription-hint", children: translateCodexCopy(t, 'codexKnownWorkspacesNote') }), _jsx("ul", { className: "dsh-codex-workspace-list", children: codexInfo.workspaces.map((ws, wsIndex) => (_jsxs("li", { className: "dsh-codex-workspace-item", "data-codex-workspace-item": "true", children: [_jsx("span", { className: "dsh-codex-workspace-title", children: ws.title ?? translateCodexCopy(t, 'codexKnownWorkspaceUntitled') }), _jsxs("span", { className: "dsh-codex-badges", children: [ws.role !== undefined && _jsx("span", { className: "dsh-codex-badge dsh-codex-badge-muted", "data-codex-workspace-role": "true", children: translateCodexCopy(t, 'codexKnownWorkspaceRole', { role: ws.role }) }), ws.isDefault !== undefined && _jsx("span", { className: ws.isDefault ? 'dsh-codex-badge dsh-codex-badge-default' : 'dsh-codex-badge dsh-codex-badge-muted', "data-codex-workspace-default": String(ws.isDefault), children: translateCodexCopy(t, ws.isDefault ? 'codexKnownWorkspaceDefault' : 'codexKnownWorkspaceNonDefault') })] })] }, ws.hint ?? `ws-${wsIndex}`))) })] })] })), id === 'codex' && codexDiag && (_jsxs("details", { className: "dsh-codex-diagnostics", "data-codex-diag-category": codexDiag.category, children: [_jsxs("summary", { children: [_jsx("span", { children: t('codexDiagToggle') }), _jsx("span", { className: diagBadgeClass(codexDiag.tone), children: t(codexDiag.labelKey) })] }), _jsxs("div", { className: "dsh-codex-diag-body", children: [collapsedDiags.length > 0 && (_jsx("div", { className: "dsh-codex-account-diags", children: collapsedDiags.map((diag, diagIndex) => (_jsx("div", { className: `dsh-codex-account-diag dsh-codex-account-diag-${diag.tone}`, role: "note", "data-codex-account-diagnostic": diag.code, children: _jsx("span", { children: diag.text }) }, `${diag.code}-${diagIndex}`))) })), _jsxs("div", { className: "dsh-codex-diag-row", children: [_jsxs("span", { style: styles.statusLine, children: [t('codexDiagStatusLabel'), "\uFF1A", t(codexDiag.labelKey)] }), _jsx("button", { type: "button", disabled: isLoadingUsage, onClick: () => { void loadUsage('codex', account.key, true); }, children: isLoadingUsage ? t('codexDiagRefreshing') : t('codexDiagRefresh') })] }), _jsx("p", { style: styles.statusLine, children: t(codexDiag.summaryKey) }), codexDiag.detail !== undefined && (_jsxs("div", { style: { display: 'flex', flexDirection: 'column', gap: 4 }, children: [_jsx("span", { style: styles.statusLine, children: t('codexDiagDetailLabel') }), _jsx("p", { className: "dsh-codex-diag-detail", children: codexDiag.detail })] })), _jsx("p", { style: styles.statusLine, children: t(codexDiag.inferenceNoteKey) })] })] }))] }, account.key));
    };
    const agy = props.agy;
    const ids = partition.visible.map(p => p.id);
    if (agy) ids.push("deck-agy");
    const codebuddy = props.codebuddy;
    const buddyId = "deck-codebuddy";
    let buddyCard;
    if (typeof codebuddy?.render === "function") {
        try {
            buddyCard = codebuddy.render({ handle: handle(buddyId, "CodeBuddy CLI"), styles, usageBarColor, cardRef(node) {
                if (node) cardRefs.current[buddyId] = node;
                else delete cardRefs.current[buddyId];
            } });
        } catch { /* Optional card must not break the accounts grid. */ }
        if (buddyCard?.props?.["data-provider-id"] === buddyId) ids.push(buddyId);
        else buddyCard = null;
    }
    const connected = id => id === buddyId ? !!codebuddy.connected
        : id === "deck-agy" ? !!agy.connected : hasAccount(statuses[id]);
    const rank = id => order.includes(id) ? order.indexOf(id) : order.length + Number(!connected(id));
    ids.sort((a,b) => rank(a) - rank(b));
    function handle(id, name) {
        // The optional card requests its handle before sorting completes.
        const index = () => ids.indexOf(id);
        const title = name + (agy?.en ? " · Drag or use ↑ ↓ to reorder" : " · 上下拖动或按 ↑ ↓ 排序");
        function move(to, button) {
            const from = index();
            if (to < 0 || to >= ids.length || to === from) return;
            const next = ids.slice();
            next.splice(from, 1);
            next.splice(to, 0, id);
            const saved = next.concat(order.filter(key => !ids.includes(key) && (key === buddyId || key === "deck-agy" || PROVIDERS.some(p => p.id === key))));
            setOrder(saved);
            try { localStorage.setItem("model-deck.provider-order", JSON.stringify(saved)); } catch { setDisplayStorageWarn(true); }
            requestAnimationFrame(() => button.focus());
        }
        return _jsx("button", { type: "button", title, "aria-label": title, "data-provider-handle": id,
            style: { font: "inherit", color: "inherit", ...styles.name, cursor: "grab", touchAction: "none", padding: 0, border: 0, background: "transparent" },
            onKeyDown(e) {
                if (!["ArrowUp", "ArrowDown"].includes(e.key)) return;
                e.preventDefault(); e.stopPropagation();
                move(index() + (e.key === "ArrowUp" ? -1 : 1), e.currentTarget);
            },
            onPointerDown(e) {
                if (e.button !== 0) return;
                e.currentTarget.setPointerCapture?.(e.pointerId);
                drag.current = e.pointerId;
            },
            onLostPointerCapture() { drag.current = null; },
            onPointerCancel() { drag.current = null; },
            onPointerUp(e) {
                if (drag.current !== e.pointerId) return;
                drag.current = null;
                const grid = e.currentTarget.closest(".dsh-subscriptions-providers-grid");
                const cards = [...grid.children];
                const to = cards.findIndex(card => e.clientY <= card.getBoundingClientRect().bottom);
                move(to < 0 ? cards.length - 1 : to, e.currentTarget);
            }, children: name });
    }
    const providerCards = partition.visible.map(({ id, name }) => {
        const status = statuses[id];
        const busy = status?.busy === true;
        const deviceCode = deviceCodes[id];
        const accounts = status?.accounts ?? [];
        const providerMeta = partition.metaById[id];
        const canHideCard = providerMeta?.locked !== true;
        const codexSameEmail = id === 'codex' && hasSameEmailWorkspaces(accounts);
        const codexSameEmailCount = codexSameEmail ? sameEmailWorkspaceCount(accounts) : 0;
        const accountGroups = id === 'codex'
            ? groupCodexAccountsByEmail(accounts)
            : accounts.map(account => ({
                id: `account:${account.key}`,
                emailKey: undefined,
                maskedEmail: undefined,
                accounts: [account],
                hasDefault: account.isDefault === true,
            }));
        return (_jsxs("article", { ref: node => {
                if (node)
                    cardRefs.current[id] = node;
                else
                    delete cardRefs.current[id];
            }, "data-provider-id": id, "data-subscription-provider": id, className: "dsh-subscription-settings-card dsh-subscription-provider-card", style: styles.card, tabIndex: -1, children: [_jsxs("div", { className: "dsh-subscription-provider-header", children: [_jsxs("div", { className: "dsh-subscription-provider-identity", children: [_jsxs("div", { style: { ...styles.cardHeader, flexWrap: 'wrap' }, children: [_jsx("span", { style: { ...styles.dot, background: dotColor(status) } }), handle(id, status?.displayName || name), status?.displayName && _jsx("small", { style: styles.statusLine, children: name }), _jsx(ClientVersionTag, { clientVersion: status?.clientVersion, t: t })] }), _jsx("p", { style: styles.statusLine, children: statusText(t, status) })] }), _jsxs("div", { className: "dsh-subscription-provider-actions", children: [!busy && accounts.length === 0 && (_jsx("button", { type: "button", onClick: () => { void login(id); }, children: t('login') })), !busy && accounts.length > 0 && id === 'claude' && (_jsxs(_Fragment, { children: [_jsxs("div", { className: "dsh-subscription-add-account", children: [_jsx(SettingHelp, { title: t('addAccountOAuth'), hint: t('addAccountHint'), t: t }), _jsxs("button", { type: "button", onClick: () => { void login(id, 'oauth'); }, children: [_jsx(ProviderActionIcon, { icon: "add" }), t('addAccountOAuth')] })] }), _jsx("button", { type: "button", onClick: () => { void login(id, 'keychain'); }, children: t('addAccountKeychain') })] })), !busy && accounts.length > 0 && id === 'codex' && (_jsxs("div", { className: "dsh-subscription-add-account", children: [_jsx(SettingHelp, { title: t('codexAddWorkspace'), hint: t('codexAddWorkspaceHint'), t: t }), _jsxs("button", { type: "button", "data-codex-add-workspace": "true", onClick: () => { void login(id); }, children: [_jsx(ProviderActionIcon, { icon: "add" }), t('codexAddWorkspace')] })] })), !busy && accounts.length > 0 && id !== 'claude' && id !== 'codex' && (_jsxs("div", { className: "dsh-subscription-add-account", children: [_jsx(SettingHelp, { title: t('addAccount'), hint: t('addAccountHint'), t: t }), _jsxs("button", { type: "button", onClick: () => { void login(id); }, children: [_jsx(ProviderActionIcon, { icon: "add" }), t('addAccount')] })] })), !busy && _jsxs("button", { type: "button", "aria-haspopup": "dialog", onClick: () => setManagedProvider({ id, name }), children: [_jsx(ProviderActionIcon, { icon: "manage" }), t('accountsManage')] }), canHideCard && (_jsx("button", { type: "button", className: "dsh-subscription-quiet", "data-hide-provider-card": id, title: translateCodexCopy(t, 'displayHideCardTitle'), onClick: () => handleHideProvider(id), children: translateCodexCopy(t, 'displayHideCard') })), busy && (_jsx("button", { type: "button", onClick: () => { void cancel(id); }, children: t('cancel') }))] })] }), _jsx(ProviderVisibilitySwitch, { provider: id, bridge: modelDeck, t: t }), id === 'google-ai-ultra' && _jsx(GoogleOAuthSettings, { status: status, rpc: rpc, t: t, refresh: refresh }), status?.detail !== undefined && status.detail !== '' && (_jsx("p", { style: styles.statusLine, children: id === 'codex' ? (redactDiagnosticText(status.detail) ?? status.detail) : status.detail })), errors[id] !== undefined && (_jsxs("div", { role: "alert", className: "dsh-codex-error-row", children: [_jsx("span", { style: styles.errorLine, children: id === 'codex' ? (redactDiagnosticText(errors[id]) ?? errors[id]) : errors[id] }), _jsx("button", { type: "button", "data-codex-retry-status": "true", onClick: () => { setProviderError(id, undefined); void refresh(); }, children: translateCodexCopy(t, 'codexStatusRetry') })] })), accountGroups.map((group) => {
                        const groupKey = `${id}:${group.id}`;
                        const isExpanded = expandedAccounts[groupKey] === true;
                        const bodyId = `${accountsSectionId}-acct-${groupKey.replace(/[^A-Za-z0-9_-]/g, '_')}`;
                        const isMultiCodexGroup = id === 'codex' && group.accounts.length > 1;
                        let summaryTitle;
                        if (id === 'codex') {
                            if (group.maskedEmail !== undefined) {
                                summaryTitle = group.maskedEmail;
                            }
                            else {
                                const single = group.accounts[0];
                                const singleInfo = extractCodexAccountInfo(single, undefined, usages[`codex:${single.key}`], t);
                                const rawExplicitLabel = (typeof single.accountLabel === 'string' && single.accountLabel.trim())
                                    || (typeof single.label === 'string' && single.label.trim())
                                    || (typeof single.account === 'string' && single.account.trim())
                                    || '';
                                summaryTitle = rawExplicitLabel !== ''
                                    ? (maskEmailInText(rawExplicitLabel) ?? translateCodexCopy(t, 'accountSummaryNoEmail'))
                                    : (singleInfo.workspaceHint !== undefined
                                        ? `${translateCodexCopy(t, 'accountSummaryNoEmail')} · ${t('codexWorkspaceTag', { hint: singleInfo.workspaceHint })}`
                                        : translateCodexCopy(t, 'accountSummaryNoEmail'));
                            }
                        }
                        else {
                            const single = group.accounts[0];
                            const rawDisplay = (typeof single.account === 'string' && single.account.trim()) || single.key || '';
                            summaryTitle = maskEmailInText(rawDisplay) ?? translateCodexCopy(t, 'accountSummaryNoEmail');
                        }
                        const summaryPlans = [];
                        const seenPlans = new Set();
                        for (const acct of group.accounts) {
                            const acctUsage = usages[`${id}:${acct.key}`];
                            const planText = id === 'codex'
                                ? extractCodexAccountInfo(acct, undefined, acctUsage, t).plan
                                : (formatCodexPlan(acct.plan ?? acctUsage?.plan) ?? acct.plan ?? acctUsage?.plan);
                            if (typeof planText === 'string' && planText.trim() !== '') {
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
                            t,
                        });
                        return (_jsxs("div", { className: "dsh-subscription-account-group", "data-account-group": group.id, "data-codex-email-group": isMultiCodexGroup ? 'true' : undefined, "data-account-count": group.accounts.length, "data-expanded": isExpanded ? 'true' : 'false', children: [accountToggle(group, groupKey, bodyId, isExpanded, summaryTitle, isMultiCodexGroup, summaryPlans, anomalySummary), isExpanded && (_jsx("div", { id: bodyId, className: "dsh-subscription-account-details", "data-account-group-body": group.id, children: group.accounts.map(account => renderAccountDetailRow(id, name, account)) }))] }, group.id));
                    }), id === 'codex' && (_jsxs("details", { className: "dsh-codex-workspace-guide", open: busy ? true : undefined, children: [_jsx("summary", { className: "dsh-codex-workspace-guide-summary", children: codexSameEmail ? translateCodexCopy(t, 'codexSameEmailSummary', { count: codexSameEmailCount }) : translateCodexCopy(t, 'codexWorkspaceGuideSummary') }), _jsxs("div", { role: "note", className: "dsh-codex-workspace-guide-body", children: [codexSameEmail && _jsx("span", { style: { fontWeight: 500, color: 'var(--dsw-alias-label-primary)' }, children: t('codexSameEmailNotice', { count: codexSameEmailCount }) }), _jsx("span", { children: busy ? t('codexWorkspaceLoginBusyHint') : t('codexWorkspaceGuidanceBody') }), accounts.length > 0 && _jsx("span", { children: translateCodexCopy(t, 'codexDefaultPriorityNote') })] })] })), busy && deviceCode !== undefined && (_jsxs("div", { style: styles.deviceCode, children: [_jsx("span", { style: styles.statusLine, children: t('deviceCodePrompt') }), _jsx("span", { style: styles.deviceCodeText, children: deviceCode.userCode }), _jsxs("div", { style: styles.actions, children: [_jsx("button", { type: "button", onClick: () => { copyDeviceCode(id, deviceCode.userCode); }, children: copiedCode === id ? t('deviceCodeCopied') : t('deviceCodeCopy') }), _jsx("button", { type: "button", onClick: () => { window.open(deviceCode.verificationUrl, '_blank', 'noopener'); }, children: t('deviceCodeOpenPage') })] })] })), busy && deviceCode === undefined && (_jsxs("details", { style: styles.manual, children: [_jsx("summary", { children: t('manualSummary') }), _jsxs("div", { style: styles.manualRow, children: [_jsx("input", { style: styles.manualInput, value: manualDrafts[id], placeholder: t(id === 'google-ai-ultra' ? 'googleCallbackHint' : 'manualPlaceholder'), onChange: event => setManualDrafts(prev => ({ ...prev, [id]: event.target.value })) }), _jsx("button", { type: "button", onClick: () => { void submitManual(id); }, children: t('submit') })] })] }))] }, id));
    });
    const displayToolbarNode = (_jsxs("div", { className: "dsh-subscriptions-toolbar", children: [_jsx("span", { className: "dsh-subscriptions-toolbar-summary", children: partition.hasAnyConnected
                ? translateCodexCopy(t, 'displayConnectedSummary', { count: partition.connectedCount })
                : translateCodexCopy(t, 'displayAllUnboundSummary') }), _jsxs("div", { className: "dsh-subscriptions-toolbar-actions", children: [partition.isCustomPreference && (_jsx("button", { type: "button", className: "dsh-subscription-quiet", "data-display-action": "reset-auto", onClick: handleResetAutoProviders, children: translateCodexCopy(t, 'displayResetAuto') })), _jsx("button", { type: "button", className: "dsh-subscriptions-display-toggle", "data-subscriptions-display-toggle": "true", "aria-expanded": displayPanelOpen, "aria-controls": displayPanelId, onClick: () => setDisplayPanelOpen(open => !open), children: translateCodexCopy(t, 'displayManage') })] })] }));
    const displayPanelNode = displayPanelOpen && (_jsxs("section", { id: displayPanelId, className: "dsh-subscriptions-display-panel", "data-subscriptions-display-panel": "true", "aria-label": translateCodexCopy(t, 'displayManageTitle'), children: [_jsxs("div", { className: "dsh-subscriptions-display-header", children: [_jsx("strong", { children: translateCodexCopy(t, 'displayManageTitle') }), _jsxs("div", { className: "dsh-subscriptions-display-header-actions", children: [_jsx("button", { type: "button", "data-display-action": "show-all", onClick: handleShowAllProviders, children: translateCodexCopy(t, 'displayShowAll') }), _jsx("button", { type: "button", "data-display-action": "reset-auto", onClick: handleResetAutoProviders, children: translateCodexCopy(t, 'displayResetAuto') }), _jsx("button", { type: "button", className: "dsh-subscription-quiet", onClick: () => setDisplayPanelOpen(false), children: t('preferencesClose') })] })] }), _jsx("p", { className: "dsh-subscription-hint", children: translateCodexCopy(t, 'displayManageHint') }), displayStorageWarn && (_jsx("p", { role: "status", className: "dsh-subscription-hint", "data-display-storage-warning": "true", children: translateCodexCopy(t, 'displayStorageFallback') })), _jsx("div", { className: "dsh-subscriptions-display-list", children: sortedProviders.map(({ id, name }) => {
                const status = statuses[id];
                const meta = partition.metaById[id];
                const label = status?.displayName || name;
                return (_jsxs("div", { className: "dsh-subscriptions-display-row", "data-display-row": id, children: [_jsxs("div", { className: "dsh-subscriptions-display-identity", children: [_jsx("span", { style: { ...styles.dot, background: dotColor(status) } }), _jsx("span", { className: "dsh-subscriptions-display-name", children: label }), meta?.locked && (_jsx("span", { className: meta.lockReason === 'error' ? 'dsh-codex-badge dsh-codex-badge-diag-error' : meta.lockReason === 'busy' ? 'dsh-codex-badge dsh-codex-badge-diag-warn' : 'dsh-codex-badge dsh-codex-badge-muted', children: lockReasonLabel(meta.lockReason) }))] }), _jsxs("div", { className: "dsh-subscriptions-display-controls", children: [!meta?.locked && (_jsx("button", { type: "button", "data-display-login": id, onClick: () => { void login(id); }, children: t('login') })), _jsx("button", { type: "button", "data-display-toggle-provider": id, "aria-pressed": meta?.visible === true, disabled: meta?.locked === true, onClick: () => {
                                if (meta?.locked)
                                    return;
                                if (meta?.visible)
                                    handleHideProvider(id);
                                else
                                    handleShowProvider(id);
                            }, children: meta?.visible ? translateCodexCopy(t, 'displayVisibleState') : translateCodexCopy(t, 'displayHiddenState') })] })] }, id));
            }) })] }));
    const emptyStateNode = partition.statusLoaded && !partition.hasAnyConnected && !(buddyCard && codebuddy.connected) && (_jsxs("section", { className: "dsh-subscriptions-empty-banner", "data-subscriptions-empty-state": "true", "aria-label": translateCodexCopy(t, 'emptyStateTitle'), children: [_jsxs("div", { className: "dsh-subscriptions-empty-copy", children: [_jsx("strong", { children: translateCodexCopy(t, 'emptyStateTitle') }), _jsx("span", { className: "dsh-subscription-hint", children: translateCodexCopy(t, 'emptyStateBody') })] }), _jsx("div", { className: "dsh-subscriptions-empty-actions", children: sortedProviders.map(({ id, name }) => {
                const status = statuses[id];
                const busy = status?.busy === true;
                return (_jsx("button", { type: "button", "data-empty-login": id, disabled: busy, onClick: () => { void login(id); }, children: status?.displayName || name }, id));
            }) })] }));
    const moreProvidersNode = partition.hidden.length > 0 && (_jsxs("details", { className: "dsh-subscriptions-more-providers", "data-more-providers": "true", children: [_jsxs("summary", { className: "dsh-subscriptions-more-summary", children: [_jsx("span", { className: "dsh-subscriptions-more-title", children: translateCodexCopy(t, 'displayMoreProviders', { count: partition.hidden.length }) }), _jsx("span", { className: "dsh-subscriptions-more-preview", children: partition.hidden.map(({ id, name }) => statuses[id]?.displayName || name).join(' · ') })] }), _jsxs("div", { className: "dsh-subscriptions-more-body", children: [displayStorageWarn && (_jsx("p", { role: "status", className: "dsh-subscription-hint", "data-display-storage-warning": "true", children: translateCodexCopy(t, 'displayStorageFallback') })), _jsx("div", { className: "dsh-subscriptions-more-list", children: partition.hidden.map(({ id, name }) => {
                        const status = statuses[id];
                        return (_jsxs("div", { className: "dsh-subscriptions-more-item", "data-more-provider": id, children: [_jsxs("div", { className: "dsh-subscriptions-more-identity", children: [_jsx("span", { style: { ...styles.dot, background: dotColor(status) } }), _jsx("span", { className: "dsh-subscriptions-more-name", children: status?.displayName || name }), _jsx("small", { className: "dsh-subscription-hint", children: statusText(t, status) })] }), _jsxs("div", { className: "dsh-subscriptions-more-actions", children: [_jsx("button", { type: "button", "data-more-login": id, onClick: () => { void login(id); }, children: t('login') }), _jsx("button", { type: "button", "data-more-show": id, onClick: () => handleShowProvider(id), children: translateCodexCopy(t, 'displayShowCard') })] })] }, id));
                    }) }), _jsxs("div", { className: "dsh-subscriptions-more-footer", children: [_jsx("button", { type: "button", "data-more-show-all": "true", onClick: handleShowAllProviders, children: translateCodexCopy(t, 'displayShowAll') }), partition.isCustomPreference && (_jsx("button", { type: "button", className: "dsh-subscription-quiet", "data-more-reset-auto": "true", onClick: handleResetAutoProviders, children: translateCodexCopy(t, 'displayResetAuto') }))] })] })] }));
    const resetTargetAccount = resetConfirmation ? statuses.codex?.accounts.find(a => a.key === resetConfirmation.account) : undefined;
    function accountToggle(group, groupKey, bodyId, isExpanded, summaryTitle, isMultiCodexGroup = false, summaryPlans = [], anomalySummary) {
        return _jsxs("button", { type: "button", className: "dsh-subscription-account-summary", "data-account-toggle": group.id, "aria-expanded": isExpanded, "aria-controls": bodyId, onClick: () => toggleAccountGroup(groupKey), children: [_jsxs("span", { className: "dsh-subscription-account-summary-main", children: [_jsx("span", { className: "dsh-subscription-account-summary-name", children: summaryTitle }), _jsxs("span", { className: "dsh-codex-badges", children: [isMultiCodexGroup && (_jsx("span", { className: "dsh-codex-badge dsh-codex-badge-muted", "data-codex-auth-count": group.accounts.length, children: translateCodexCopy(t, 'codexGroupAuthCount', { count: group.accounts.length }) })), summaryPlans.map((planLabel, pIdx) => (_jsx("span", { className: "dsh-codex-badge dsh-codex-badge-plan", "data-account-summary-plan": "true", children: planLabel }, `${planLabel}-${pIdx}`))), group.hasDefault && (_jsx("span", { className: "dsh-codex-badge dsh-codex-badge-default", "data-account-summary-default": "true", children: t('defaultBadge') })), anomalySummary && (_jsx("span", { className: diagBadgeClass(anomalySummary.tone), "data-account-anomaly-summary": anomalySummary.code, children: anomalySummary.text }))] })] }), _jsxs("span", { className: "dsh-subscription-account-summary-chevron", "aria-hidden": "true", children: [isExpanded ? t('modelsCollapse') : t('modelsExpand'), _jsx("svg", { width: "12", height: "12", viewBox: "0 0 16 16", children: _jsx("path", { d: "m4 6 4 4 4-4", fill: "none", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round", strokeLinejoin: "round" }) })] })] });
    }
    const open = expandedAccounts["deck-agy"] === true;
    const agyBody = `${accountsSectionId}-agy`;
    if (agy) providerCards.push(_jsxs("section", { "data-agy-card": "", "data-provider-id": "deck-agy",
        className: "dsh-subscription-settings-card dsh-subscription-provider-card",
        style: { ...styles.card, minWidth: 0, overflowWrap: "anywhere" }, children: [
            _jsxs("div", { className: "dsh-subscription-provider-header", children: [
                _jsxs("div", { className: "dsh-subscription-provider-identity", children: [
                    _jsxs("div", { style: { ...styles.cardHeader, flexWrap: "wrap" }, children: [
                        _jsx("span", { "aria-hidden": true, style: { ...styles.dot, background: agy.connected
                            ? 'var(--dsw-alias-state-success-primary)'
                            : 'var(--dsw-alias-label-dimmed)' } }),
                        handle("deck-agy", "Antigravity CLI"),
                        _jsx("small", { style: styles.statusLine, children: agy.version })
                    ] }),
                    _jsx("p", { role: "status", style: styles.statusLine, children: agy.status }),
                    agy.scanning && _jsx("p", { role: "status", style: { margin: 0, fontSize: 12, lineHeight: "18px", color: "var(--dsw-alias-label-secondary)" }, children: agy.scanning })
                ] }),
                _jsxs("div", { className: "dsh-subscription-provider-actions", children: [
                    agy.headerExtra,
                    _jsxs("button", { type: "button", "data-agy-manage": "", "aria-haspopup": "dialog",
                        onClick: () => setManagedProvider({ id: "deck-agy" }),
                        children: [_jsx(ProviderActionIcon, { icon: "manage" }), t("accountsManage")] })
                ] })
            ] }),
            _jsxs("div", { className: "dsh-subscription-account-group", "data-account-group": "deck-agy", "data-expanded": String(open), children: [
                accountToggle({ id: "deck-agy" }, "deck-agy", agyBody, open, agy.email || (agy.en ? "Default local account" : "本机默认账号")),
                open && _jsx("div", { id: agyBody, className: "dsh-subscription-account-details", children:
            agy.rows.map(({ name, remaining, date }, index) => {
                const used = 100 - remaining;
                const color = usageBarColor(used);
                return _jsxs("div", { style: styles.usageRow, children: [
                    _jsxs("div", { style: { ...styles.usageMeta, flexWrap: "wrap", minWidth: 0 }, children: [
                        _jsx("span", { children: name }),
                        _jsxs("span", { style: { color, fontVariantNumeric: "tabular-nums" }, children: [
                            quotaText(used, quotaMode, t), date && ` · ${t("usageResets", { date })}`
                        ] })
                    ] }),
                    _jsx("div", { style: styles.usageTrack, "aria-hidden": true, children:
                        _jsx("div", { style: { ...styles.usageFill, width: `${quotaPercent(used, quotaMode)}%`, background: color } }) })
                ] }, index);
            }) })
            ] }),
            agy.oar,
            agy.visibility(t)
        ] }, "deck-agy"));
    if (buddyCard) providerCards.push(buddyCard);
    providerCards.sort((a,b) => ids.indexOf(a.props["data-provider-id"]) - ids.indexOf(b.props["data-provider-id"]));
    const accountsContent = (_jsxs(_Fragment, { children: [displayToolbarNode, displayPanelNode, emptyStateNode, providerCards.length > 0 && _jsx("section", { className: "dsh-subscriptions-providers-grid", style: { gridTemplateColumns: "minmax(0, 1fr)" }, "aria-label": t('providerTabs'), children: providerCards }), moreProvidersNode] }));
    return (_jsxs("div", { className: outerClassName, style: outerStyle, children: [_jsx("style", { children: providerSettingsCss }), preferencesOpen && preferencesNode, wrapAccountsPanel(accountsContent), managedProvider?.id === "deck-agy" ? agy?.editor(() => setManagedProvider(undefined), t) : managedProvider && _jsx(ProviderAccountManager, { provider: managedProvider.id, name: managedProvider.name, rpc: rpc, t: t, statusAccounts: statuses[managedProvider.id]?.accounts, onAddWorkspace: managedProvider.id === 'codex' ? () => { void login('codex'); } : undefined, onRefreshStatus: refresh, accountsVersion: JSON.stringify((statuses[managedProvider.id]?.accounts ?? []).map(account => account.key).sort()), onClose: () => { setManagedProvider(undefined); void refresh(); onAccountsChange?.(); } }), _jsx("style", { children: '.subscriptions-reset-dialog::backdrop { background: var(--dsw-alias-bg-mask-1, #0006); backdrop-filter: var(--dsw-mask-blur, none); }' }), _jsx("dialog", { ref: resetDialogRef, className: "subscriptions-reset-dialog", "aria-labelledby": "subscriptions-reset-title", onCancel: () => setResetConfirmation(undefined), onClose: () => setResetConfirmation(undefined), style: { ...styles.modal, display: resetConfirmation ? 'flex' : 'none', margin: 'auto', color: 'var(--dsw-alias-label-primary)' }, children: resetConfirmation && _jsxs(_Fragment, { children: [_jsx("h3", { id: "subscriptions-reset-title", style: { ...styles.modalTitle, margin: 0 }, children: t('resetUseConfirmTitle') }), _jsx("p", { style: { ...styles.statusLine, overflowWrap: 'anywhere' }, children: resetTargetAccount ? formatCodexConfirmLabel(resetTargetAccount, usages[`codex:${resetTargetAccount.key}`], t) : resetConfirmation.account }), _jsxs("div", { style: { ...styles.usageMeta, gap: 12 }, children: [_jsx("span", { children: t('usageWeekly') }), _jsxs("strong", { children: [Math.round(resetConfirmation.weeklyUsedPercent), "%"] })] }), _jsx("div", { style: styles.usageMeta, children: _jsx("span", { children: resetConfirmation.creditExpiresAt === undefined ? t('resetCreditExpiryUnknown') : t('resetCreditExpires', { date: new Date(resetConfirmation.creditExpiresAt).toLocaleString() }) }) }), _jsx("p", { style: { ...styles.statusLine, margin: '4px 0' }, children: t('resetUseWarning') }), _jsxs("label", { style: { display: 'flex', gap: 8, alignItems: 'flex-start', fontSize: 12 }, children: [_jsx("input", { type: "checkbox", checked: resetAcknowledged, onChange: e => setResetAcknowledged(e.target.checked) }), t('resetUseAcknowledge')] }), _jsxs("div", { className: "dsh-subscription-dialog-actions", style: { ...styles.actions, justifyContent: 'flex-end', marginTop: 8 }, children: [_jsx("button", { type: "button", autoFocus: true, onClick: () => setResetConfirmation(undefined), children: t('cancel') }), _jsx("button", { type: "button", className: "dsh-subscription-primary", style: { opacity: resetAcknowledged ? 1 : 0.35, cursor: resetAcknowledged ? 'pointer' : 'not-allowed' }, disabled: !resetAcknowledged || resetBusy, onClick: () => { void consumeReset(); }, children: t('resetUseConfirm') })] })] }) }), proxyOpen && (_jsx("div", { style: styles.modalOverlay, onClick: () => setProxyOpen(false), children: _jsxs("div", { style: styles.modal, onClick: event => event.stopPropagation(), children: [_jsxs("div", { style: styles.modalHeader, children: [_jsx("span", { style: styles.modalTitle, children: t('proxyDialogTitle') }), _jsx("button", { type: "button", style: { marginLeft: 'auto' }, onClick: () => setProxyOpen(false), children: t('proxyDialogClose') })] }), _jsxs("label", { style: styles.proxyCheck, children: [_jsx("input", { type: "checkbox", checked: proxyEnabled, onChange: event => setProxyEnabled(event.target.checked) }), _jsx("span", { children: t('proxyEnabled') })] }), _jsxs("label", { style: styles.proxyField, children: [_jsx("span", { style: styles.proxyLabel, children: t('proxyUrl') }), _jsx("input", { style: styles.proxyInput, value: proxyUrl, placeholder: t('proxyUrlPlaceholder'), onChange: event => setProxyUrl(event.target.value) }), _jsx("p", { style: styles.proxyHint, children: t('proxyUrlHint') })] }), _jsxs("label", { style: styles.proxyField, children: [_jsx("span", { style: styles.proxyLabel, children: t('proxyUsername') }), _jsx("input", { style: styles.proxyInput, value: proxyUsername, placeholder: t('proxyUsernamePlaceholder'), onChange: event => setProxyUsername(event.target.value) })] }), _jsxs("div", { style: styles.proxyField, children: [_jsx("span", { style: styles.proxyLabel, children: t('proxyPassword') }), _jsx("input", { type: "password", style: styles.proxyInput, value: proxyPassword, placeholder: t('proxyPasswordPlaceholder'), onChange: event => setProxyPassword(event.target.value) }), _jsxs("label", { style: styles.proxyCheck, children: [_jsx("input", { type: "checkbox", checked: proxyClearPassword, onChange: event => setProxyClearPassword(event.target.checked) }), _jsx("span", { children: t('proxyClearPassword') })] })] }), _jsxs("label", { style: styles.proxyField, children: [_jsx("span", { style: styles.proxyLabel, children: t('proxyBypass') }), _jsx("input", { style: styles.proxyInput, value: proxyBypass, placeholder: t('proxyBypassPlaceholder'), onChange: event => setProxyBypass(event.target.value) }), _jsx("p", { style: styles.proxyHint, children: t('proxyBypassHint') })] }), _jsx("p", { style: styles.proxyHint, children: t('proxyNote') }), proxyMessage !== undefined && (_jsx("p", { style: { ...styles.proxyMessage, color: messageColor(proxyMessage.tone) }, children: proxyMessage.text })), proxyTestResult !== undefined && (_jsx("p", { style: {
                                ...styles.proxyMessage,
                                color: proxyTestResult.ok
                                    ? 'var(--dsw-alias-state-success-primary)'
                                    : 'var(--dsw-alias-state-error-primary)',
                            }, children: proxyTestResult.ok
                                ? (proxyTestResult.viaProxy
                                    ? t('proxyTestOk', { status: String(proxyTestResult.status), ms: String(proxyTestResult.latencyMs) })
                                    : t('proxyTestOkDirect', { status: String(proxyTestResult.status), ms: String(proxyTestResult.latencyMs) }))
                                : t('proxyTestFail', { message: proxyTestResult.error ?? '' }) })), _jsxs("div", { className: "dsh-subscription-dialog-actions", style: styles.proxyActions, children: [_jsx("button", { type: "button", disabled: proxyTesting, onClick: () => { void testProxy(); }, children: proxyTesting ? t('proxyTesting') : t('proxyTest') }), _jsx("button", { type: "button", className: "dsh-subscription-primary", disabled: proxySaving, onClick: () => { void saveProxy(); }, children: proxySaving ? t('proxySaving') : t('proxySave') }), _jsx("button", { type: "button", onClick: () => setProxyOpen(false), children: t('proxyCancel') })] })] }) }))] }));
}
