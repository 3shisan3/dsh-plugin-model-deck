import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { callSubscriptionsAuth } from './subscriptions-rpc.js';
import { accountModelRows, accountPoolSelection, mergeAccountChanges, mergeLatestAccounts } from './account-preferences.js';
import { ProviderModelEditor } from './ProviderModelEditor.js';
import { notifyDisplayNameChange } from './display-name-events.js';
import { dialogLayout, providerSettingsCss } from './provider-settings-styles.js';
import { SubscriptionTabs } from './SubscriptionTabs.js';
import { SettingHelp } from './SettingHelp.js';
import { CODEX_DEFAULT_MAX_TOKENS } from '../codex-budget-defaults.js';
import { UsageFreshness } from './quota-display.js';
import { readUsageCache, subscribeUsage } from './usage-cache.js';
import { ProviderActionIcon } from './ProviderActionIcon.js';
import { classifyCodexQuotaDiagnostic, codexAccountMeta, extractCodexAccountInfo, formatCodexTabLabel, redactDiagnosticText, translateCodexCopy } from './codex-workspace.js';
const PROMPT_CACHE_TTLS = ['5m', '1h'];
const { border, stack, actions } = dialogLayout;
function diagBadgeClass(tone) {
    if (tone === 'error' || tone === 'warn' || tone === 'info')
        return `dsh-codex-badge dsh-codex-badge-diag-${tone}`;
    return 'dsh-codex-badge';
}
/** Native top-layer dialog provides keyboard containment, Escape and focus restoration. */
export function useManagerDialog() {
    const dialog = useRef(null);
    const alive = useRef(true);
    useEffect(() => {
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

export function ProviderAccountManager({ provider, name, accountsVersion, statusAccounts, onAddWorkspace, onRefreshStatus, rpc, t, onClose }) {
    const { dialog, alive } = useManagerDialog();
    const title = useId();
    const description = useId();
    const cacheTtlId = useId();
    const displayNameId = useId();
    const tabIdPrefix = useId();
    const [selectedAccount, setSelectedAccount] = useState();
    const selectedAccountRef = useRef();
    selectedAccountRef.current = selectedAccount;
    const tabRefs = useRef({});
    const restoreAccountFocus = useRef(false);
    const initialized = useRef(false);
    const contextWindowId = useId();
    const outputReserveId = useId();
    const [catalog, setCatalog] = useState();
    const [changes, setChanges] = useState({});
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [saveError, setSaveError] = useState('');
    const [attempt, setAttempt] = useState(0);
    const [modelsDirty, setModelsDirty] = useState(false);
    const [displayName, setDisplayName] = useState('');
    const [nameDirty, setNameDirty] = useState(false);
    /** '' follows the plugin config; otherwise an explicit TTL. */
    const [cacheTtl, setCacheTtl] = useState('');
    const [cacheTtlDirty, setCacheTtlDirty] = useState(false);
    const [contextWindow, setContextWindow] = useState('');
    const [outputReserve, setOutputReserve] = useState('');
    const [contextDirty, setContextDirty] = useState(false);
    const [reserveDirty, setReserveDirty] = useState(false);
    const [budgetSubmitted, setBudgetSubmitted] = useState(false);
    const [diagUsages, setDiagUsages] = useState({});
    const [diagErrors, setDiagErrors] = useState({});
    const [diagLoading, setDiagLoading] = useState({});
    const [defaultOverride, setDefaultOverride] = useState(undefined);
    const [defaultBusyKey, setDefaultBusyKey] = useState(undefined);
    const [defaultErrors, setDefaultErrors] = useState({});
    const [addWorkspaceBusy, setAddWorkspaceBusy] = useState(false);
    const [addWorkspaceError, setAddWorkspaceError] = useState('');

    useEffect(() => {
        setDefaultOverride(undefined);
    }, [statusAccounts, catalog]);
    async function handleSetDefault(accountKey) {
        if (!rpc || defaultBusyKey !== undefined)
            return;
        setDefaultBusyKey(accountKey);
        setDefaultErrors(prev => {
            if (!(accountKey in prev))
                return prev;
            const next = { ...prev };
            delete next[accountKey];
            return next;
        });
        try {
            await callSubscriptionsAuth(rpc, 'setDefault', { provider, account: accountKey });
            if (!alive.current)
                return;
            setDefaultOverride(accountKey);
            if (typeof onRefreshStatus === 'function')
                await onRefreshStatus();
            else
                setAttempt(value => value + 1);
        }
        catch (err) {
            if (alive.current) {
                const rawMsg = err instanceof Error ? err.message : String(err);
                const msg = provider === 'codex' ? (redactDiagnosticText(rawMsg) ?? rawMsg) : rawMsg;
                setDefaultErrors(prev => ({ ...prev, [accountKey]: translateCodexCopy(t, 'codexSetDefaultFailed', { message: msg }) }));
            }
        }
        finally {
            if (alive.current)
                setDefaultBusyKey(undefined);
        }
    }
    async function handleAddWorkspace() {
        if (addWorkspaceBusy)
            return;
        setAddWorkspaceError('');
        if (typeof onAddWorkspace === 'function') {
            onAddWorkspace();
            return;
        }
        if (!rpc)
            return;
        setAddWorkspaceBusy(true);
        try {
            const response = await callSubscriptionsAuth(rpc, 'login', { provider: 'codex' });
            if (typeof response?.authorizeUrl === 'string' && response.authorizeUrl !== '')
                window.open(response.authorizeUrl, '_blank', 'noopener');
        }
        catch (err) {
            if (alive.current) {
                const rawMsg = err instanceof Error ? err.message : String(err);
                setAddWorkspaceError(redactDiagnosticText(rawMsg) ?? rawMsg);
            }
        }
        finally {
            if (alive.current)
                setAddWorkspaceBusy(false);
        }
    }
    const saveLock = useRef(false);
    const editor = useRef(null);
    useEffect(() => {
        if (provider !== 'codex' || !rpc || !catalog)
            return;
        const initial = {};
        for (const account of catalog.accounts) {
            const cached = readUsageCache(rpc, `codex:${account.key}`);
            if (cached)
                initial[account.key] = cached;
        }
        if (Object.keys(initial).length > 0)
            setDiagUsages(prev => ({ ...initial, ...prev }));
        return subscribeUsage(rpc, (usageKey, usage) => {
            if (!alive.current || !usageKey.startsWith('codex:'))
                return;
            const accountKey = usageKey.slice('codex:'.length);
            setDiagUsages(prev => ({ ...prev, [accountKey]: usage }));
            if (!usage.refreshFailed) {
                setDiagErrors(prev => {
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
        setDiagLoading(prev => ({ ...prev, [accountKey]: true }));
        try {
            const usage = await callSubscriptionsAuth(rpc, 'usage', { provider: 'codex', account: accountKey, force: true });
            if (!alive.current)
                return;
            setDiagUsages(prev => ({ ...prev, [accountKey]: usage }));
            setDiagErrors(prev => {
                const next = { ...prev };
                delete next[accountKey];
                return next;
            });
        }
        catch (err) {
            if (alive.current)
                setDiagErrors(prev => ({ ...prev, [accountKey]: err instanceof Error ? err.message : String(err) }));
        }
        finally {
            if (alive.current)
                setDiagLoading(prev => ({ ...prev, [accountKey]: false }));
        }
    }

    function applyCatalog(data) {
        // Keep all drafts when another client connects or disconnects an account.
        if (!initialized.current) {
            setDisplayName(data.settings.displayName ?? '');
            setCacheTtl(data.settings.promptCacheTtl ?? '');
            setContextWindow(data.settings.contextWindow?.toString() ?? '');
            setOutputReserve(data.settings.defaultMaxTokens?.toString() ?? '');
            initialized.current = true;
        }
        const previous = selectedAccountRef.current;
        if (previous !== undefined && !data.accounts.some(account => account.key === previous)) {
            const focus = document.activeElement;
            const oldTab = tabRefs.current[previous];
            const oldPanel = oldTab?.getAttribute('aria-controls');
            restoreAccountFocus.current = focus === oldTab || !!(oldPanel && document.getElementById(oldPanel)?.contains(focus));
            setSelectedAccount(data.accounts[0]?.key);
        }
        else if (previous === undefined)
            setSelectedAccount(data.accounts[0]?.key);
        setCatalog(data);
    }
    useEffect(() => {
        let current = true;
        setLoading(true);
        setError('');
        void callSubscriptionsAuth(rpc, 'providerSettings', { provider }).then(data => {
            if (current)
                applyCatalog(data);
        }).catch(error => {
            if (current)
                setError(t('accountsLoadFailed', { message: error instanceof Error ? error.message : String(error) }));
        }).finally(() => { if (current)
            setLoading(false); });
        return () => { current = false; };
    }, [provider, rpc, attempt, accountsVersion]);
    useLayoutEffect(() => {
        if (!restoreAccountFocus.current)
            return;
        restoreAccountFocus.current = false;
        if (selectedAccount !== undefined && tabRefs.current[selectedAccount])
            tabRefs.current[selectedAccount].focus();
        else
            dialog.current?.querySelector('header button')?.focus();
    }, [catalog, selectedAccount]);
    // Empty means no override. Reject exponents, decimals, signs and unsafe integers.
    function parseBudget(value) {
        if (!/^[0-9]+$/.test(value))
            return undefined;
        const parsed = Number(value);
        return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : undefined;
    }
    const contextInvalid = contextWindow !== '' && parseBudget(contextWindow) === undefined;
    const reserveInvalid = outputReserve !== '' && parseBudget(outputReserve) === undefined;
    function edit(key, next) {
        setChanges(current => ({ ...current, [key]: next }));
    }
    /**
     * One submit for both drafts: the model editor's (visibility, effort,
     * context, tools) and this dialog's account edits. A failure keeps the
     * dialog open with every edit intact.
     */
    async function save() {
        if (saveLock.current)
            return;
        if (provider === 'codex' && (contextInvalid || reserveInvalid)) {
            setBudgetSubmitted(true);
            return;
        }
        // An invalid model draft (e.g. a malformed context window) blocks the
        // whole submit; the editor shows the reason next to the field.
        const models = editor.current === null ? { efforts: [] } : editor.current.collect();
        if (models === undefined)
            return;
        saveLock.current = true;
        setSaving(true);
        setSaveError('');
        let savedEfforts = 0;
        try {
            for (const { model, effort } of models.efforts) {
                await callSubscriptionsAuth(rpc, 'setModelDefault', { provider, model, ...(effort ? { effort } : {}) });
                savedEfforts++;
                if (!alive.current)
                    return;
            }
            // Re-read before writing: another client may have saved since this
            // dialog loaded, and a stale snapshot must never be written back.
            const latest = await callSubscriptionsAuth(rpc, 'providerSettings', { provider });
            if (!alive.current)
                return;
            const base = models.settings === undefined ? latest.settings : mergeLatestAccounts(models.settings, latest.settings);
            const { displayName: _staleName, promptCacheTtl: _staleTtl, contextWindow: _staleContext, defaultMaxTokens: _staleReserve, ...rest } = mergeAccountChanges(base, changes);
            const savedName = nameDirty ? displayName.trim() : latest.settings.displayName;
            const savedTtl = cacheTtlDirty ? cacheTtl : latest.settings.promptCacheTtl;
            const savedContext = contextDirty ? parseBudget(contextWindow) : latest.settings.contextWindow;
            const savedReserve = reserveDirty ? parseBudget(outputReserve) : latest.settings.defaultMaxTokens;
            const settings = {
                ...rest,
                ...(savedName ? { displayName: savedName } : {}),
                ...(savedTtl ? { promptCacheTtl: savedTtl } : {}),
                ...(savedContext === undefined ? {} : { contextWindow: savedContext }),
                ...(savedReserve === undefined ? {} : { defaultMaxTokens: savedReserve }),
            };
            await callSubscriptionsAuth(rpc, 'setProviderSettings', { provider, settings });
            notifyDisplayNameChange(provider, settings.displayName);
            if (alive.current)
                onClose();
        }
        catch (error) {
            if (alive.current) {
                const message = error instanceof Error ? error.message : String(error);
                setSaveError((savedEfforts ? t('modelsPartialSave') + ' ' : '') + t('accountsSaveFailed', { message }));
            }
        }
        finally {
            saveLock.current = false;
            if (alive.current)
                setSaving(false);
        }
    }
    const activeAccount = catalog?.accounts.some(account => account.key === selectedAccount)
        ? selectedAccount : catalog?.accounts[0]?.key;
    const statusByKey = new Map((statusAccounts ?? []).map(item => [item.key, item]));
    const enrichAccount = (account) => {
        const match = statusByKey.get(account.key);
        const mergedIsDefault = defaultOverride !== undefined
            ? account.key === defaultOverride
            : (account.isDefault ?? match?.isDefault);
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
            readError: account.readError ?? match?.readError,
        };
    };
    // Encode UTF-16 units rather than using raw account identifiers in DOM ids.
    const accountId = (key) => Array.from({ length: key.length }, (_, index) => key.charCodeAt(index).toString(16).padStart(4, '0')).join('') || 'empty';
    return _jsxs("dialog", { className: "dsh-subscription-manager", ref: dialog, "aria-labelledby": title, "aria-describedby": description, onCancel: event => { if (saveLock.current)
            event.preventDefault(); }, onClose: onClose, style: { width: 900, maxWidth: 'calc(100vw - 32px)', maxHeight: 'calc(100dvh - 32px)', overflow: 'auto' }, children: [_jsx("style", { children: providerSettingsCss }), _jsxs("div", { style: { ...stack, padding: 20 }, children: [_jsxs("header", { style: { ...actions, justifyContent: 'space-between' }, children: [_jsx("h2", { id: title, style: { margin: 0 }, children: t('accountsTitle', { provider: name }) }), _jsx("button", { type: "button", autoFocus: true, disabled: saving, onClick: onClose, children: t('imageClose') })] }), _jsx("p", { id: description, className: "dsh-subscription-hint", children: t('accountsHint') }), error && _jsx("p", { role: "alert", children: error }), loading && _jsx("p", { role: "status", className: "dsh-subscription-hint", children: t('accountsLoading') }), !loading && (!catalog || !!error) && _jsx("button", { type: "button", onClick: () => setAttempt(value => value + 1), children: t('modelDefaultsRetry') }), catalog && _jsxs("fieldset", { disabled: saving, style: { ...stack, border: 0, margin: 0, padding: 0 }, children: [_jsxs("section", { style: { ...stack, gap: 6, paddingBottom: 8 }, children: [_jsxs("div", { style: { ...actions, gap: 4 }, children: [_jsx("label", { htmlFor: displayNameId, children: _jsx("strong", { children: t('subscriptionDisplayName') }) }), _jsx(SettingHelp, { title: t('subscriptionDisplayName'), hint: t('subscriptionDisplayNameHint'), t: t, portal: false })] }), _jsxs("div", { style: actions, children: [_jsx("input", { id: displayNameId, maxLength: 80, value: displayName, placeholder: name, style: { flex: '1 1 200px' }, onChange: event => { setDisplayName(event.target.value); setNameDirty(true); } }), _jsx("button", { type: "button", disabled: !displayName, onClick: () => { setDisplayName(''); setNameDirty(true); }, children: t('displayNameReset') })] })] }), provider === 'claude' && _jsxs("section", { style: { ...stack, gap: 6, paddingBottom: 8 }, children: [_jsx("label", { htmlFor: cacheTtlId, children: _jsx("strong", { children: t('claudePromptCacheTtl') }) }), _jsxs("select", { id: cacheTtlId, value: cacheTtl, style: { justifySelf: 'start' }, onChange: event => { setCacheTtl(event.target.value); setCacheTtlDirty(true); }, children: [_jsx("option", { value: "", children: t('claudePromptCacheTtlDefault', { ttl: catalog.promptCacheTtlDefault ?? '5m' }) }), PROMPT_CACHE_TTLS.map(ttl => _jsx("option", { value: ttl, children: t(`claudePromptCacheTtl${ttl}`) }, ttl))] }), _jsx("small", { className: "dsh-subscription-hint", children: t('claudePromptCacheTtlHint') })] }), catalog.accounts.length === 0 && _jsx("p", { className: "dsh-subscription-hint", children: t('accountsEmpty') }), provider === 'codex' && _jsxs("div", { role: "note", className: "dsh-codex-workspace-guide", children: [_jsxs("div", { className: "dsh-codex-diag-row", children: [_jsx("span", { children: translateCodexCopy(t, 'codexAddWorkspaceHint') }), _jsxs("button", { type: "button", "data-codex-add-workspace": "true", disabled: saving || addWorkspaceBusy, onClick: () => { void handleAddWorkspace(); }, children: [_jsx(ProviderActionIcon, { icon: "add" }), translateCodexCopy(t, 'codexAddWorkspace')] })] }), addWorkspaceError && _jsx("p", { role: "alert", children: addWorkspaceError })] }), catalog.accounts.length > 0 && _jsx(SubscriptionTabs, { prefix: tabIdPrefix, label: t('accountsTabs'), scrollLeftLabel: t('scrollAccountsLeft'), scrollRightLabel: t('scrollAccountsRight'), active: activeAccount, onSelect: setSelectedAccount, tabRefs: tabRefs, tabs: catalog.accounts.map(rawAccount => {
                                    const account = enrichAccount(rawAccount);
                                    const alias = (changes[account.key] ?? catalog.settings.accounts?.[account.key])?.alias?.trim();
                                    if (provider === 'codex' || account.workspaceHint !== undefined) {
                                        const tab = formatCodexTabLabel(account, alias, t);
                                        return { key: account.key, id: accountId(account.key), label: tab.label, ariaLabel: tab.ariaLabel };
                                    }
                                    return { key: account.key, id: accountId(account.key), label: alias || account.label,
                                        ariaLabel: alias ? alias + ' — ' + account.label : account.label };
                                }) }), catalog.accounts.map(rawAccount => {
                                const account = enrichAccount(rawAccount);
                                const preferences = changes[account.key] ?? catalog.settings.accounts?.[account.key] ?? {};
                                const selected = accountPoolSelection(preferences, account.models);
                                const models = accountModelRows(account, preferences).sort((a, b) => b.name.localeCompare(a.name, undefined, { sensitivity: 'base', numeric: true }) || b.id.localeCompare(a.id));
                                const usage = diagUsages[account.key];
                                const codexInfo = provider === 'codex' ? extractCodexAccountInfo(account, undefined, usage, t) : undefined;
                                const meta = codexInfo ?? codexAccountMeta(account, usage);
                                const codexDiag = provider === 'codex'
                                    ? classifyCodexQuotaDiagnostic({ usage, error: diagErrors[account.key], loading: diagLoading[account.key] === true })
                                    : undefined;
                                const defaultErr = defaultErrors[account.key];
                                return _jsx("div", { role: "tabpanel", id: `${tabIdPrefix}-panel-${accountId(account.key)}`, "aria-labelledby": `${tabIdPrefix}-tab-${accountId(account.key)}`, hidden: activeAccount !== account.key, tabIndex: 0, "data-account-key": account.key, children: _jsxs("fieldset", { style: { ...stack, border, borderRadius: 'var(--dsw-radius-lg, 12px)', padding: 14, margin: 0 }, children: [_jsx("legend", { style: { padding: '0 6px', overflowWrap: 'anywhere', maxWidth: '100%' }, children: provider === 'codex' ? (codexInfo.label || account.label) : account.label }), (provider === 'codex' || meta.workspaceHint !== undefined) && _jsxs("div", { className: "dsh-codex-manager-meta", children: [_jsxs("div", { className: "dsh-codex-diag-row", children: [_jsx("strong", { children: t('codexManagerWorkspaceMeta') }), _jsxs("span", { className: "dsh-codex-badges", children: [provider === 'codex' && codexInfo.isDefault !== undefined ? _jsx("span", { className: codexInfo.isDefault ? 'dsh-codex-badge dsh-codex-badge-default' : 'dsh-codex-badge dsh-codex-badge-muted', children: translateCodexCopy(t, codexInfo.isDefault ? 'codexAccountDefault' : 'codexAccountNonDefault') }) : (meta.isDefault && _jsx("span", { className: "dsh-codex-badge dsh-codex-badge-default", children: t('defaultBadge') })), meta.plan !== undefined && _jsx("span", { className: "dsh-codex-badge dsh-codex-badge-plan", children: meta.plan }), meta.workspaceHint !== undefined && _jsx("span", { className: "dsh-codex-badge dsh-codex-badge-workspace", "aria-label": t('codexWorkspaceTagAria', { hint: meta.workspaceHint }), title: t('codexWorkspaceTagAria', { hint: meta.workspaceHint }), children: t('codexWorkspaceTag', { hint: meta.workspaceHint }) })] }), provider === 'codex' && codexInfo.isDefault === false && _jsx("button", { type: "button", "data-codex-set-default": "true", disabled: saving || defaultBusyKey === account.key, onClick: () => { void handleSetDefault(account.key); }, children: t('setDefault') })] }), provider === 'codex' && _jsxs("div", { className: "dsh-codex-account-meta", children: [_jsx("span", { className: "dsh-codex-meta-item", children: codexInfo.email !== undefined ? translateCodexCopy(t, 'codexAccountEmail', { email: codexInfo.email }) : translateCodexCopy(t, 'codexAccountEmailMissing') }), _jsx("span", { className: "dsh-codex-meta-item", children: codexInfo.rawPlan !== undefined ? translateCodexCopy(t, 'codexAccountPlan', { plan: codexInfo.rawPlan }) : translateCodexCopy(t, 'codexAccountPlanUnknown') }), codexInfo.workspaceHint !== undefined && _jsx("span", { className: "dsh-codex-meta-item", children: t('codexWorkspaceTag', { hint: codexInfo.workspaceHint }) })] }), provider === 'codex' && codexInfo.workspaces.length > 0 && _jsxs("details", { className: "dsh-codex-workspaces", "data-codex-known-workspaces": "true", children: [_jsx("summary", { className: "dsh-codex-workspaces-summary", children: _jsx("span", { className: "dsh-codex-workspaces-title", children: translateCodexCopy(t, 'codexKnownWorkspacesCount', { count: codexInfo.workspaces.length }) }) }), _jsxs("div", { className: "dsh-codex-workspaces-body", children: [_jsx("small", { className: "dsh-subscription-hint", children: translateCodexCopy(t, 'codexKnownWorkspacesNote') }), _jsx("ul", { className: "dsh-codex-workspace-list", children: codexInfo.workspaces.map((ws, wsIndex) => _jsxs("li", { className: "dsh-codex-workspace-item", "data-codex-workspace-item": "true", children: [_jsx("span", { className: "dsh-codex-workspace-title", children: ws.title ?? translateCodexCopy(t, 'codexKnownWorkspaceUntitled') }), _jsxs("span", { className: "dsh-codex-badges", children: [ws.role !== undefined && _jsx("span", { className: "dsh-codex-badge dsh-codex-badge-muted", "data-codex-workspace-role": "true", children: translateCodexCopy(t, 'codexKnownWorkspaceRole', { role: ws.role }) }), ws.isDefault !== undefined && _jsx("span", { className: ws.isDefault ? 'dsh-codex-badge dsh-codex-badge-default' : 'dsh-codex-badge dsh-codex-badge-muted', "data-codex-workspace-default": String(ws.isDefault), children: translateCodexCopy(t, ws.isDefault ? 'codexKnownWorkspaceDefault' : 'codexKnownWorkspaceNonDefault') })] })] }, ws.hint ?? `ws-${wsIndex}`)) })] })] }), provider === 'codex' && codexInfo.diagnostics.length > 0 && _jsx("div", { className: "dsh-codex-account-diags", children: codexInfo.diagnostics.map((diag, diagIndex) => _jsxs("div", { className: `dsh-codex-account-diag dsh-codex-account-diag-${diag.tone}`, role: diag.tone === 'error' ? 'alert' : 'note', "data-codex-account-diagnostic": diag.code, children: [_jsx("span", { children: diag.text }), diag.retryable && _jsx("button", { type: "button", "data-codex-retry-account": "true", onClick: () => { setAttempt(value => value + 1); void onRefreshStatus?.(); }, children: translateCodexCopy(t, 'codexStatusRetry') })] }, `${diag.code}-${diagIndex}`)) }), defaultErr && _jsxs("div", { role: "alert", className: "dsh-codex-error-row", children: [_jsx("span", { children: defaultErr }), _jsx("button", { type: "button", disabled: defaultBusyKey === account.key, onClick: () => { void handleSetDefault(account.key); }, children: translateCodexCopy(t, 'codexStatusRetry') })] }), _jsx("small", { className: "dsh-subscription-hint", children: t('codexManagerWorkspaceDisplayOnly') })] }), provider === 'codex' && codexDiag && _jsxs("div", { className: "dsh-codex-manager-meta", "data-codex-diag-category": codexDiag.category, children: [_jsxs("div", { className: "dsh-codex-diag-row", children: [_jsxs("div", { style: { ...actions, gap: 6 }, children: [_jsx("strong", { children: t('codexDiagToggle') }), _jsx("span", { className: diagBadgeClass(codexDiag.tone), "data-codex-diag-badge": codexDiag.category, children: t(codexDiag.labelKey) })] }), _jsx("button", { type: "button", disabled: diagLoading[account.key] === true, onClick: () => { void refreshCodexDiagnostic(account.key); }, children: diagLoading[account.key] === true ? t('codexDiagRefreshing') : t('codexDiagRefresh') })] }), _jsx("small", { className: "dsh-subscription-hint", children: t(codexDiag.summaryKey) }), usage && _jsx(UsageFreshness, { usage: usage, t: t }), codexDiag.detail !== undefined && _jsx("p", { className: "dsh-codex-diag-detail", children: codexDiag.detail }), _jsx("small", { className: "dsh-subscription-hint", children: t(codexDiag.inferenceNoteKey) })] }), account.unavailable && _jsxs("div", { className: "dsh-codex-error-row", children: [_jsx("p", { className: "dsh-subscription-hint", children: t('accountsCatalogUnavailable') }), _jsx("button", { type: "button", "data-codex-retry-catalog": "true", onClick: () => setAttempt(value => value + 1), children: translateCodexCopy(t, 'codexStatusRetry') })] }), _jsxs("label", { style: { ...stack, gap: 6 }, children: [_jsx("span", { className: "dsh-subscription-label", children: t('accountsAlias') }), _jsx("input", { value: preferences.alias ?? '', placeholder: account.label, onChange: event => {
                                                            const next = { ...preferences };
                                                            if (event.target.value.trim())
                                                                next.alias = event.target.value;
                                                            else
                                                                delete next.alias;
                                                            edit(account.key, next);
                                                        } })] }), _jsxs("label", { children: [_jsx("input", { type: "checkbox", checked: preferences.poolEnabled !== false, onChange: event => edit(account.key, { ...preferences, poolEnabled: event.target.checked }) }), " ", t('accountsPoolEnabled')] }), _jsxs("label", { children: [_jsx("input", { type: "checkbox", checked: preferences.independentEntry === true, onChange: event => edit(account.key, { ...preferences, independentEntry: event.target.checked }) }), " ", t('accountsIndependent')] }), _jsx("p", { className: "dsh-subscription-hint", children: t('accountsIndependentHint') }), _jsxs("details", { children: [_jsxs("summary", { style: { cursor: 'pointer', fontSize: 13 }, children: [t('accountsModels'), " \u00B7 ", preferences.poolModels === undefined
                                                                ? t('accountsModelsAll') : t('accountsModelsCount', { count: selected.size })] }), _jsxs("div", { style: { ...stack, marginTop: 12 }, children: [_jsx("p", { className: "dsh-subscription-hint", children: t('accountsModelsHint') }), _jsxs("label", { children: [_jsx("input", { type: "checkbox", checked: preferences.poolModels === undefined, onChange: event => {
                                                                            const next = { ...preferences };
                                                                            if (event.target.checked)
                                                                                delete next.poolModels;
                                                                            else
                                                                                next.poolModels = account.models.map(model => model.id);
                                                                            edit(account.key, next);
                                                                        } }), " ", t('accountsModelsAutomatic')] }), _jsxs("div", { style: actions, children: [_jsx("button", { type: "button", onClick: () => edit(account.key, { ...preferences, poolModels: models.map(model => model.id) }), children: t('modelsSelectAll') }), _jsx("button", { type: "button", onClick: () => edit(account.key, { ...preferences, poolModels: [] }), children: t('modelsSelectNone') })] }), _jsxs("div", { style: { ...stack, gap: 8, maxHeight: 240, overflowY: 'auto' }, children: [models.map(model => _jsxs("label", { style: { overflowWrap: 'anywhere' }, children: [_jsx("input", { type: "checkbox", checked: selected.has(model.id), onChange: event => {
                                                                                    const next = new Set(selected);
                                                                                    if (event.target.checked)
                                                                                        next.add(model.id);
                                                                                    else
                                                                                        next.delete(model.id);
                                                                                    edit(account.key, { ...preferences, poolModels: [...next] });
                                                                                } }), " ", model.name, model.unavailable && ` (${t('modelsUnavailable')})`] }, model.id)), models.length === 0 && _jsx("p", { className: "dsh-subscription-hint", children: t('accountsNoModels') })] })] })] })] }) }, account.key);
                            }), provider === 'codex' && _jsxs("section", { style: { ...stack, gap: 10, paddingBottom: 8 }, children: [_jsx("h3", { style: { margin: 0 }, children: t('codexModelDefaults') }), _jsxs("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))', gap: 12, alignItems: 'start' }, children: [_jsxs("div", { style: { ...stack, gap: 6 }, children: [_jsxs("div", { style: { ...actions, gap: 4 }, children: [_jsx("label", { htmlFor: contextWindowId, children: t('codexGlobalContext') }), _jsx(SettingHelp, { title: t('codexGlobalContext'), hint: t('codexGlobalContextHint'), t: t, portal: false })] }), _jsx("input", { id: contextWindowId, type: "text", inputMode: "numeric", value: contextWindow, placeholder: t('codexContextDefault'), "aria-describedby": budgetSubmitted && contextInvalid ? contextWindowId + '-error' : undefined, "aria-invalid": budgetSubmitted && contextInvalid || undefined, onChange: event => { setContextWindow(event.target.value); setContextDirty(true); } }), budgetSubmitted && contextInvalid && _jsx("small", { id: contextWindowId + '-error', role: "alert", children: t('codexBudgetInvalid') })] }), _jsxs("div", { style: { ...stack, gap: 6 }, children: [_jsxs("div", { style: { ...actions, gap: 4 }, children: [_jsx("label", { htmlFor: outputReserveId, children: t('codexOutputReserve') }), _jsx(SettingHelp, { title: t('codexOutputReserve'), hint: t('codexOutputReserveHint'), t: t, portal: false })] }), _jsx("input", { id: outputReserveId, type: "text", inputMode: "numeric", value: outputReserve, placeholder: t('codexBudgetDefault', { value: CODEX_DEFAULT_MAX_TOKENS.toLocaleString() }), "aria-describedby": budgetSubmitted && reserveInvalid ? outputReserveId + '-error' : undefined, "aria-invalid": budgetSubmitted && reserveInvalid || undefined, onChange: event => { setOutputReserve(event.target.value); setReserveDirty(true); } }), budgetSubmitted && reserveInvalid && _jsx("small", { id: outputReserveId + '-error', role: "alert", children: t('codexBudgetInvalid') })] })] })] })] }), _jsx(ProviderModelEditor, { ref: editor, provider: provider, rpc: rpc, t: t, disabled: saving, globalContextWindow: parseBudget(contextWindow), onDirtyChange: setModelsDirty, managed: true, externalCatalog: catalog, externalLoading: loading, onCatalogLoaded: applyCatalog }), _jsxs("footer", { style: { ...stack, gap: 8, borderTop: border, padding: '14px 0 8px',
                            position: 'sticky', bottom: 0, background: 'var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-layer-1))' }, children: [saveError && _jsx("p", { role: "alert", children: saveError }), _jsxs("div", { style: { ...actions, justifyContent: 'flex-end' }, children: [_jsx("button", { type: "button", disabled: saving, onClick: onClose, children: t('cancel') }), _jsx("button", { type: "button", className: "dsh-subscription-primary", disabled: loading || saving || (!Object.keys(changes).length && !modelsDirty && !nameDirty && !cacheTtlDirty && !contextDirty && !reserveDirty), onClick: () => { void save(); }, children: saving ? t('modelDefaultsSaving') : t('modelsSave') })] })] })] })] });
}
