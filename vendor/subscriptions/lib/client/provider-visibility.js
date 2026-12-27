/**
 * Model Deck provider visibility switch for the Subscriptions settings page.
 *
 * The upstream subscriptions client renders one card per provider; this
 * module adds a single "show in the model selector" switch to that card. The
 * state lives in a small store shared by every switch of one client mount, so
 * the provider list is read once and a failed read or write stays retryable
 * without breaking the rest of the settings page.
 *
 * The host bridge (`ctx.get('modelDeck')`) owns the transport: the upstream
 * client never calls `fetch` itself.
 */
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from 'react';

/** Copy used when the host locale does not carry the new keys. */
const FALLBACK_COPY = {
    modelSelectorVisibility: 'Show in model selector',
    modelSelectorVisibilityHint: 'Hidden providers keep their accounts and quota; only their models leave the main model picker.',
    modelSelectorVisibilityOn: 'Shown',
    modelSelectorVisibilityOff: 'Hidden',
    modelSelectorVisibilityPending: 'Saving…',
    modelSelectorVisibilityFailed: 'Failed to load the visibility state.',
    modelSelectorVisibilityToggleFailed: 'Failed to update the visibility state.',
    modelSelectorVisibilityRetry: 'Retry',
};

/** Human text of a failure, Error or not. */
function messageOf(error) {
    if (error instanceof Error)
        return error.message;
    if (typeof error === 'string')
        return error;
    return String(error ?? '');
}

/** Copy lookup that falls back to the bundled English strings. */
function resolveT(t) {
    if (typeof t !== 'function')
        return key => FALLBACK_COPY[key] ?? key;
    return key => {
        let value;
        try {
            value = t(key);
        }
        catch {
            value = undefined;
        }
        return typeof value === 'string' && value !== '' && value !== key ? value : (FALLBACK_COPY[key] ?? key);
    };
}

/** Drop one key from a map copy. */
function omit(map, key) {
    if (!(key in map))
        return map;
    const next = { ...map };
    delete next[key];
    return next;
}

/**
 * One visibility store per bridge; every switch of a mount shares it.
 * @param bridge - the Model Deck manage bridge.
 * @returns the shared store.
 */
function createStore(bridge) {
    const listeners = new Set();
    let state = { loading: true, loaded: false, error: undefined, hidden: {}, pending: {}, itemErrors: {} };
    let inflight = null;

    function publish(patch) {
        state = { ...state, ...(typeof patch === 'function' ? patch(state) : patch) };
        for (const listener of [...listeners]) {
            try {
                listener(state);
            }
            catch {
                // A broken listener must not stop the other switches.
            }
        }
        return state;
    }

    async function load({ force = false } = {}) {
        if (inflight)
            return inflight;
        if (state.loaded && !force)
            return state;
        publish({ loading: true, error: undefined });
        inflight = (async () => {
            try {
                const list = await bridge.listProviderVisibility();
                const hidden = {};
                for (const item of Array.isArray(list) ? list : []) {
                    if (item && typeof item.provider === 'string')
                        hidden[item.provider] = Boolean(item.hidden);
                }
                publish({ loading: false, loaded: true, error: undefined, hidden });
            }
            catch (error) {
                publish({ loading: false, loaded: false, error: messageOf(error) });
            }
            finally {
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
        publish(prev => ({ pending: { ...prev.pending, [provider]: true }, itemErrors: omit(prev.itemErrors, provider) }));
        try {
            const result = await bridge.setProviderVisibility(provider, Boolean(targetHidden));
            const confirmed = result && typeof result.hidden === 'boolean' ? result.hidden : Boolean(targetHidden);
            publish(prev => ({ hidden: { ...prev.hidden, [provider]: confirmed }, pending: omit(prev.pending, provider) }));
        }
        catch (error) {
            publish(prev => ({
                hidden: { ...prev.hidden, [provider]: previous },
                pending: omit(prev.pending, provider),
                itemErrors: { ...prev.itemErrors, [provider]: { message: messageOf(error), targetHidden: Boolean(targetHidden) } },
            }));
        }
        return state;
    }

    return {
        getState: () => state,
        subscribe(listener) {
            listeners.add(listener);
            return () => { listeners.delete(listener); };
        },
        load,
        setHidden,
    };
}

const stores = new WeakMap();

/** Shared store of one bridge. */
function getStore(bridge) {
    let store = stores.get(bridge);
    if (!store) {
        store = createStore(bridge);
        stores.set(bridge, store);
    }
    return store;
}

export { styles as visibilityStyles };
const styles = {
    row: {
        display: 'flex', flexDirection: 'column', gap: 4, marginTop: 2,
        paddingTop: 6, borderTop: '0.5px solid var(--dsw-alias-border-l2)',
    },
    bar: {
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        flexWrap: 'wrap', gap: '4px 10px', minWidth: 0,
    },
    label: { fontSize: 12, lineHeight: '18px', fontWeight: 500, color: 'var(--dsw-alias-label-secondary)', minWidth: 0, overflowWrap: 'anywhere' },
    switch: {
        flexShrink: 0, border: '0.5px solid var(--dsw-alias-border-l2)', borderRadius: 999,
        padding: '2px 10px', minHeight: 24, font: 'inherit', fontSize: 12, lineHeight: '18px', cursor: 'pointer',
        background: 'transparent', color: 'var(--dsw-alias-label-primary)',
    },
    switchOn: { border: '0.5px solid var(--dsw-alias-border-selected, var(--dsw-alias-state-business-primary))' },
    error: {
        margin: 0, fontSize: 12, lineHeight: '18px', color: 'var(--dsw-alias-state-error-primary)',
    },
};

/**
 * The "show in the model selector" switch of one provider card.
 * @param props - `{ provider, bridge, t }`; the bridge comes from `ctx.get('modelDeck')`.
 * @returns the switch row, or nothing when the bridge is unavailable.
 */
export function ProviderVisibilitySwitch({ provider, bridge, t }) {
    const translate = resolveT(t);
    const store = bridge && typeof bridge.listProviderVisibility === 'function' ? getStore(bridge) : null;
    const [state, setState] = useState(undefined);
    const [catalog, setCatalog] = useState(null);
    async function refreshCatalog() {
        setCatalog('busy');
        try { setCatalog(await bridge.refreshCatalog(provider)); }
        catch { setCatalog('failed'); }
    }
    useEffect(() => {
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
    const label = translate('modelSelectorVisibility');
    const hint = translate('modelSelectorVisibilityHint');
    return _jsxs("div", { className: "dsh-subscription-provider-visibility", style: styles.row, children: [
        _jsxs("div", { style: styles.bar, title: hint, children: [
            _jsx("span", { style: styles.label, children: label }),
            provider === 'codex' && !hidden && bridge.refreshCatalog && _jsx('button', {
                type: 'button', style: styles.switch, disabled: pending || !current.loaded || catalog === 'busy',
                onClick: refreshCatalog, children: translate(catalog === 'busy' ? 'catalogUpdating' : 'catalogUpdate'),
            }),
            _jsx("button", {
                type: "button",
                role: "switch",
                "aria-checked": !hidden,
                "aria-label": label,
                title: hint,
                disabled: pending || !current.loaded || !Object.hasOwn(current.hidden, provider),
                style: { ...styles.switch, ...(hidden ? undefined : styles.switchOn) },
                onClick: () => { void store.setHidden(provider, !hidden); },
                children: pending ? translate('modelSelectorVisibilityPending')
                    : hidden ? translate('modelSelectorVisibilityOff')
                    : translate('modelSelectorVisibilityOn'),
            }),
        ] }),
        !hidden && catalog !== null && catalog !== 'busy' && _jsx('span', { role: 'status', style: styles.label,
            children: catalog === 'failed' ? translate('catalogError') : catalog === 0 ? translate('catalogEmpty') : `${translate('catalogReady')} · ${catalog}` }),
        loadError && _jsx("p", { role: "alert", style: styles.error, children: [
            translate('modelSelectorVisibilityFailed'), ' ',
            _jsx("button", { type: "button", onClick: () => { void store.load({ force: true }); },
                children: translate('modelSelectorVisibilityRetry') }),
        ] }),
        itemError && _jsx("p", { role: "alert", style: styles.error, children: [
            itemError.message || translate('modelSelectorVisibilityToggleFailed'), ' ',
            _jsx("button", { type: "button", onClick: () => { void store.setHidden(provider, itemError.targetHidden); },
                children: translate('modelSelectorVisibilityRetry') }),
        ] }),
    ] });
}
