/**
 * Browser-local display preferences for provider cards on the Subscriptions page.
 *
 * Completely independent from Model Deck's model-selector visibility switch
 * (`model-deck/provider-visibility`): this store only controls whether unbound
 * provider cards appear directly on the Subscriptions page or stay grouped
 * under "More providers (N)" / "Manage display".
 *
 * Connected, busy (signing in), and errored providers are always kept visible
 * and cannot be hidden. Storage failures (private mode, SecurityError,
 * QuotaExceededError, or corrupted JSON) degrade cleanly to in-memory session
 * state without throwing.
 */
import { useSyncExternalStore } from 'react';

export const SUBSCRIPTION_PROVIDER_IDS = Object.freeze([
    'codex',
    'claude',
    'grok',
    'copilot',
    'google-ai-ultra',
]);

const VALID_PROVIDER_SET = new Set(SUBSCRIPTION_PROVIDER_IDS);

export const PROVIDER_CARD_DISPLAY_KEY = 'dsh.subscriptions.providerCardDisplay';
const DISPLAY_EVENT = 'dsh:subscriptions:provider-card-display';

export const DEFAULT_PROVIDER_CARD_DISPLAY = Object.freeze({
    mode: 'auto',
    shown: Object.freeze([]),
    hidden: Object.freeze([]),
});

let memoryPref = DEFAULT_PROVIDER_CARD_DISPLAY;
let storageUnavailable = false;
let cachedRaw = '__uninitialized__';
let cachedSnapshot = DEFAULT_PROVIDER_CARD_DISPLAY;

function sanitizeList(list) {
    if (!Array.isArray(list))
        return [];
    const out = [];
    const seen = new Set();
    for (const item of list) {
        if (typeof item !== 'string' || !VALID_PROVIDER_SET.has(item) || seen.has(item))
            continue;
        seen.add(item);
        out.push(item);
    }
    return out;
}

/** Normalize raw persisted or caller-supplied display preferences. */
export function sanitizeProviderCardDisplay(raw) {
    if (!raw || typeof raw !== 'object')
        return DEFAULT_PROVIDER_CARD_DISPLAY;
    const mode = raw.mode === 'all' ? 'all' : 'auto';
    const shown = sanitizeList(raw.shown);
    const shownSet = new Set(shown);
    const hidden = sanitizeList(raw.hidden).filter(id => !(mode === 'auto' && shownSet.has(id)));
    if (mode === 'auto' && shown.length === 0 && hidden.length === 0)
        return DEFAULT_PROVIDER_CARD_DISPLAY;
    return Object.freeze({
        mode,
        shown: Object.freeze(shown),
        hidden: Object.freeze(hidden),
    });
}

function serializePref(pref) {
    if (pref.mode === 'auto' && pref.shown.length === 0 && pref.hidden.length === 0)
        return '';
    return JSON.stringify({ mode: pref.mode, shown: pref.shown, hidden: pref.hidden });
}

function isDefaultPref(pref) {
    return pref.mode === 'auto' && pref.shown.length === 0 && pref.hidden.length === 0;
}

function cacheSnapshot(rawKey, value) {
    if (cachedRaw === rawKey && cachedSnapshot !== undefined)
        return cachedSnapshot;
    cachedRaw = rawKey;
    cachedSnapshot = value;
    return value;
}

function emitChange() {
    if (typeof window === 'undefined')
        return;
    try {
        window.dispatchEvent(new Event(DISPLAY_EVENT));
    }
    catch {
        // Ignore environments without EventTarget support.
    }
}

/** Read browser-local provider card display preferences; never throws. */
export function readProviderCardDisplay() {
    if (typeof window === 'undefined')
        return DEFAULT_PROVIDER_CARD_DISPLAY;
    if (storageUnavailable)
        return cacheSnapshot(`mem:${serializePref(memoryPref)}`, memoryPref);
    let raw = null;
    try {
        raw = window.localStorage.getItem(PROVIDER_CARD_DISPLAY_KEY);
    }
    catch {
        storageUnavailable = true;
        return cacheSnapshot(`mem:${serializePref(memoryPref)}`, memoryPref);
    }
    if (raw === null || raw === '') {
        return cacheSnapshot('default:', DEFAULT_PROVIDER_CARD_DISPLAY);
    }
    if (cachedRaw === `ls:${raw}`)
        return cachedSnapshot;
    try {
        const parsed = JSON.parse(raw);
        const sanitized = sanitizeProviderCardDisplay(parsed);
        return cacheSnapshot(`ls:${raw}`, sanitized);
    }
    catch {
        return cacheSnapshot(`ls:${raw}`, DEFAULT_PROVIDER_CARD_DISPLAY);
    }
}

/** Whether the last storage access failed and preferences are held in memory only. */
export function isProviderCardStorageUnavailable() {
    return storageUnavailable;
}

/**
 * Persist browser-local display preferences with in-memory fallback when
 * localStorage is unavailable or rejects writes. Never throws.
 */
export function setProviderCardDisplay(next) {
    const sanitized = sanitizeProviderCardDisplay(next);
    memoryPref = sanitized;
    const serialized = serializePref(sanitized);
    let saved = true;
    if (typeof window !== 'undefined') {
        try {
            if (isDefaultPref(sanitized))
                window.localStorage.removeItem(PROVIDER_CARD_DISPLAY_KEY);
            else
                window.localStorage.setItem(PROVIDER_CARD_DISPLAY_KEY, serialized);
            storageUnavailable = false;
            cacheSnapshot(serialized === '' ? 'default:' : `ls:${serialized}`, sanitized);
        }
        catch {
            storageUnavailable = true;
            saved = false;
            cacheSnapshot(`mem:${serialized}`, sanitized);
        }
    }
    else {
        cacheSnapshot(`mem:${serialized}`, sanitized);
    }
    emitChange();
    return { saved, value: sanitized };
}

/** Reveal one unbound provider card on the Subscriptions page. */
export function showProviderCard(provider, current = readProviderCardDisplay()) {
    if (!VALID_PROVIDER_SET.has(provider))
        return { saved: true, value: current };
    const base = sanitizeProviderCardDisplay(current);
    const hidden = base.hidden.filter(id => id !== provider);
    const shown = base.mode === 'auto'
        ? (base.shown.includes(provider) ? [...base.shown] : [...base.shown, provider])
        : [...base.shown];
    return setProviderCardDisplay({ mode: base.mode, shown, hidden });
}

/** Hide one unbound provider card into "More providers (N)". */
export function hideProviderCard(provider, current = readProviderCardDisplay()) {
    if (!VALID_PROVIDER_SET.has(provider))
        return { saved: true, value: current };
    const base = sanitizeProviderCardDisplay(current);
    const shown = base.shown.filter(id => id !== provider);
    const hidden = base.hidden.includes(provider) ? [...base.hidden] : [...base.hidden, provider];
    return setProviderCardDisplay({ mode: base.mode, shown, hidden });
}

/** Show all five provider cards on the Subscriptions page. */
export function showAllProviderCards() {
    return setProviderCardDisplay({ mode: 'all', shown: [], hidden: [] });
}

/** Reset provider card display back to automatic (connected-first) mode. */
export function resetProviderCardDisplay() {
    return setProviderCardDisplay(DEFAULT_PROVIDER_CARD_DISPLAY);
}

/** Subscribe to same-tab and cross-tab preference changes. */
export function subscribeProviderCardDisplay(notify) {
    if (typeof window === 'undefined')
        return () => { };
    const onStorage = (event) => {
        if (event.key === PROVIDER_CARD_DISPLAY_KEY || event.key === null) {
            storageUnavailable = false;
            notify();
        }
    };
    window.addEventListener(DISPLAY_EVENT, notify);
    window.addEventListener('storage', onStorage);
    return () => {
        window.removeEventListener(DISPLAY_EVENT, notify);
        window.removeEventListener('storage', onStorage);
    };
}

/** React hook returning the current browser-local provider card display preferences. */
export function useProviderCardDisplay() {
    return useSyncExternalStore(
        subscribeProviderCardDisplay,
        readProviderCardDisplay,
        () => DEFAULT_PROVIDER_CARD_DISPLAY,
    );
}

/**
 * Partition sorted providers into directly visible main cards vs hidden unbound
 * providers in "More providers (N)".
 *
 * Rules:
 * - Connected, busy (signing in), errored, or device-code providers are ALWAYS
 *   visible and cannot be hidden.
 * - When at least one provider is connected:
 *   - `mode === 'auto'` shows connected/locked cards + explicitly `shown` unbound cards.
 *   - `mode === 'all'` shows all cards except explicitly `hidden` unbound cards.
 * - When zero providers are connected (first-time empty state):
 *   - Unbound cards are shown directly by default (direct binding entry) unless
 *     explicitly placed in `hidden`.
 */
export function partitionSubscriptionProviders(sortedProviders, statuses = {}, errors = {}, deviceCodes = {}, pref = DEFAULT_PROVIDER_CARD_DISPLAY) {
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
        const hasError = (errors[id] !== undefined && errors[id] !== '')
            || (status?.oauthError !== undefined && status.oauthError !== '');
        const hasDeviceCode = deviceCodes[id] !== undefined;
        const locked = connected || busy || hasError || hasDeviceCode;
        const lockReason = connected ? 'connected' : busy || hasDeviceCode ? 'busy' : hasError ? 'error' : null;
        let isVisible;
        if (locked) {
            isVisible = true;
        }
        else if (!hasAnyConnected) {
            isVisible = !hiddenSet.has(id);
        }
        else if (normalized.mode === 'all') {
            isVisible = !hiddenSet.has(id);
        }
        else {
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
        isCustomPreference: !isDefaultPref(normalized),
    };
}
