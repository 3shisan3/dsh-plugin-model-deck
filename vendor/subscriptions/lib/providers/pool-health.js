/**
 * Health bookkeeping for pool members: which `(provider, account, model)`
 * member is cooling down after a failure, and for how long. Purely in-memory
 * — a restart re-probes members naturally, so nothing here is persisted.
 *
 * The failure classifier maps the adapters' stable `LlmError` codes (see
 * `httpLlmError`/`mapFetchFailure` in `common.ts`) to one of three actions:
 * switch to another member with a cooldown, switch without recording a
 * cooldown (transport blips and empty completions say nothing about the
 * account), or rethrow
 * (the request itself is at fault and another account would fail alike).
 */
import { ACCOUNT_SUSPENDED_CODE } from './common.js';
import { GOOGLE_ALLOWANCE_LIMIT_CODE } from './google-ai-ultra-errors.js';
import { CONTEXT_WINDOW_EXCEEDED_CODE, isQuotaExceededError, LlmError, QUOTA_EXCEEDED_CODE } from '@deepseek-ai/dsh-llm';
import { codexCreditsFunded, QUOTA_EXHAUSTED_PERCENT, QUOTA_FULL_PERCENT, windowApplies } from './pool-usage.js';
import { RESET_MATCH_TOLERANCE_MS } from '../usage/constants.js';
/** Whether a cooldown reason represents quota or rate-limit throttling (never auth/server/entitlement). */
export function isQuotaCooldownReason(reason) {
    return reason === QUOTA_EXCEEDED_CODE || reason === 'RATE_LIMIT';
}
/** Registry key for one pool member. */
export function memberKey(provider, account, model) {
    return `${provider}/${account}/${model}`;
}
/** Registry key parking EVERY member of one account (account-level failures). */
export function accountKey(provider, account) {
    return `${provider}/${account}/*`;
}
/** Default cooldown when a quota/rate failure carries no `retry-after`. */
export const DEFAULT_QUOTA_COOLDOWN_MS = 5 * 60_000;
/** Auth failures recheck after a day; a re-login clears the record immediately. */
export const AUTH_COOLDOWN_MS = 24 * 60 * 60_000;
/** Transient server-side failures cool down briefly. */
export const TRANSIENT_COOLDOWN_MS = 60_000;
/**
 * Providers whose quota windows are model-scoped, so a quota failure on one
 * model says nothing about its siblings (for example, Claude’s Opus/Sonnet lanes).
 */
const MODEL_SCOPED_QUOTA_PROVIDERS = new Set(['claude']);
/** The `retry-after` an adapter propagated through `httpLlmError`, when any. */
function retryAfterMs(error) {
    return error.failure.providerRetryAfterMs;
}
/**
 * Classify a member failure. Quota and rate-limit failures cool down (using
 * the provider's own `retry-after` when sent, which is more accurate than
 * any fixed guess) — account-wide for account-metered providers, per-member
 * for model-scoped ones; auth failures park the account until re-login
 * (credentials are account-level); server/timeout failures get a short
 * per-member cooldown; transport failures and empty completions switch
 * without a record (an empty completion can follow from the request, and a
 * shared cooldown would stall other sessions that never sent it);
 * everything else — most importantly CONTEXT_WINDOW_EXCEEDED and ABORTED —
 * is the request's own fault and is rethrown untouched.
 * @param error - the failure thrown by a member adapter's stream.
 * @param provider - the failing member's provider (decides the quota scope).
 * @returns the action the pool should take.
 */
export function classifyPoolFailure(error, provider) {
    if (!(error instanceof LlmError))
        return { action: 'throw' };
    switch (error.code) {
        case GOOGLE_ALLOWANCE_LIMIT_CODE: {
            const cooldownMs = retryAfterMs(error);
            return cooldownMs === undefined ? { action: 'switch' }
                : { action: 'switch', cooldownMs, reason: error.code, scope: 'account' };
        }
        case QUOTA_EXCEEDED_CODE:
        case 'RATE_LIMIT':
            return {
                action: 'switch',
                cooldownMs: retryAfterMs(error) ?? DEFAULT_QUOTA_COOLDOWN_MS,
                reason: error.code,
                scope: MODEL_SCOPED_QUOTA_PROVIDERS.has(provider) ? 'member' : 'account',
                ...(error.code === QUOTA_EXCEEDED_CODE || isQuotaExceededError(error.message) ? { quota: true } : {}),
            };
        case ACCOUNT_SUSPENDED_CODE:
        case 'AUTH':
        case 'INVALID_CREDENTIAL':
        case 'MISSING_CREDENTIAL':
            return { action: 'switch', cooldownMs: AUTH_COOLDOWN_MS, reason: error.code, scope: 'account' };
        case 'SERVER':
            // Codex Responses may disclose a member-local overload wait inside an SSE error.
            return { action: 'switch', cooldownMs: (provider === 'codex' ? retryAfterMs(error) : undefined) ?? TRANSIENT_COOLDOWN_MS, reason: error.code, scope: 'member' };
        case 'TIMEOUT':
            return { action: 'switch', cooldownMs: TRANSIENT_COOLDOWN_MS, reason: error.code, scope: 'member' };
        case 'EMPTY_RESPONSE':
        case 'TRANSPORT':
            return { action: 'switch' };
        case 'HTTP_402':
        case 'HTTP_404':
            // Plan/model availability is account-shaped: another account of the
            // same subscription may still serve. A 400 that is not a context-window
            // error stays HTTP_400 and throws (the request itself is at fault).
            return { action: 'switch', cooldownMs: TRANSIENT_COOLDOWN_MS, reason: error.code, scope: 'member' };
        case CONTEXT_WINDOW_EXCEEDED_CODE:
        case 'ABORTED':
        default:
            return { action: 'throw' };
    }
}
/**
 * Cooldown registry keyed by {@link memberKey}. A member whose cooldown has
 * expired is simply available again — recovery is proven by the next real
 * request, not by a background probe.
 */
export class PoolHealthRegistry {
    records = new Map();
    /** Whether a member may serve: neither it nor its whole account is cooling. */
    isMemberAvailable(provider, account, model, now = Date.now()) {
        return this.isAvailable(accountKey(provider, account), now)
            && this.isAvailable(memberKey(provider, account, model), now);
    }
    /** Whether one registry key is clear right now. */
    isAvailable(key, now = Date.now()) {
        return this.activeRecord(key, now) === undefined;
    }
    /** The reason and recovery time for one key, while its cooldown is active. */
    coolingRecord(key, now = Date.now()) {
        const record = this.activeRecord(key, now);
        return record === undefined ? undefined : { key, ...record };
    }
    activeRecord(key, now) {
        const record = this.records.get(key);
        if (record !== undefined && record.unavailableUntil <= now) {
            this.records.delete(key);
            return undefined;
        }
        return record;
    }
    /** Park a member for `cooldownMs`; a longer existing cooldown wins. */
    markUnavailable(key, cooldownMs, reason, now = Date.now(), options) {
        const until = now + cooldownMs;
        const quota = options?.quota === true || reason === QUOTA_EXCEEDED_CODE;
        const existing = this.records.get(key);
        if (existing !== undefined && existing.unavailableUntil > until) {
            if (existing.reason === 'RATE_LIMIT' && !existing.quota && quota) {
                this.records.set(key, {
                    ...existing,
                    quota: true,
                    recordedAt: now,
                    ...(options?.generation === undefined ? {} : { generation: options.generation }),
                });
            }
            return;
        }
        this.records.set(key, {
            unavailableUntil: until,
            reason,
            recordedAt: now,
            ...(quota ? { quota: true } : {}),
            ...(options?.generation === undefined ? {} : { generation: options.generation }),
        });
    }
    /**
     * Whether `member` is blocked solely by an active quota/rate-limit cooldown
     * (no active auth, suspension, server, timeout, or entitlement cooldown).
     */
    hasQuotaCooldown(provider, account, model, now = Date.now()) {
        const accountRecord = this.activeRecord(accountKey(provider, account), now);
        const memberRecord = this.activeRecord(memberKey(provider, account, model), now);
        if ((accountRecord !== undefined && !isQuotaCooldownReason(accountRecord.reason))
            || (memberRecord !== undefined && !isQuotaCooldownReason(memberRecord.reason))) {
            return false;
        }
        return accountRecord !== undefined || memberRecord !== undefined;
    }
    /**
     * Epoch ms at which the earliest cooling record among `keys` recovers;
     * `undefined` when none of them is cooling. The registry is shared by
     * every pool, so the caller passes the keys of ITS members (member and
     * account keys alike) — an unrelated pool's cooldown must not shape this
     * pool's retry hint. Feeds the pool-exhausted error's
     * `providerRetryAfterMs`.
     */
    earliestRecovery(keys, now = Date.now()) {
        return this.earliestRecoveryRecord(keys, now)?.unavailableUntil;
    }
    /**
     * The earliest-recovering cooling record among `keys` (with the failure
     * code that parked it), or `undefined` when none of them is cooling. Lets
     * an exhausted pool say WHY its members are parked, instead of assuming a
     * rate limit.
     */
    earliestRecoveryRecord(keys, now = Date.now()) {
        let earliest;
        for (const [key, record] of this.records) {
            if (record.unavailableUntil <= now) {
                this.records.delete(key);
                continue;
            }
            if (!keys.has(key))
                continue;
            if (earliest === undefined || record.unavailableUntil < earliest.unavailableUntil) {
                earliest = { key, unavailableUntil: record.unavailableUntil, reason: record.reason };
            }
        }
        return earliest;
    }
    /** Drop records of one provider, or of a single account when given (auth changes). */
    clear(provider, account) {
        const prefix = account === undefined ? `${provider}/` : `${provider}/${account}/`;
        for (const key of [...this.records.keys()]) {
            if (key.startsWith(prefix))
                this.records.delete(key);
        }
    }
    /** Drop only active quota/rate-limit records of one account that satisfy `predicate`. */
    clearQuota(provider, account, predicate, now = Date.now()) {
        const prefix = `${provider}/${account}/`;
        let cleared = 0;
        for (const [key, record] of [...this.records.entries()]) {
            if (!key.startsWith(prefix))
                continue;
            if (record.unavailableUntil <= now) {
                this.records.delete(key);
                continue;
            }
            if (!isQuotaCooldownReason(record.reason))
                continue;
            if (predicate === undefined || predicate(key, record)) {
                this.records.delete(key);
                cleared += 1;
            }
        }
        return cleared;
    }
}
function windowMatchesCooldownReset(window, unavailableUntil) {
    return window.resetsAt !== undefined
        && Math.abs(window.resetsAt - unavailableUntil) <= RESET_MATCH_TOLERANCE_MS;
}
function findMatchingWindow(windows, target) {
    return windows.find(candidate => candidate.kind === target.kind && candidate.scope === target.scope);
}
function windowShowsReset(current, prior) {
    if (prior === undefined)
        return false;
    if (current.resetsAt !== undefined && prior.resetsAt !== undefined
        && Math.abs(current.resetsAt - prior.resetsAt) > RESET_MATCH_TOLERANCE_MS) {
        return true;
    }
    return Number.isFinite(prior.usedPercent) && prior.usedPercent - current.usedPercent >= 10;
}
/**
 * Whether a fresh, successful usage snapshot proves quota recovery for one
 * cooling record. Rejects stale/in-flight snapshots, non-quota limits,
 * exhausted windows, eventual-consistency lag on the same reset window, and
 * unrelated burst/RPM 429s that show no reset or exhaustion recovery.
 */
export function isQuotaRecoverySnapshot(provider, account, key, record, event) {
    if (!isQuotaCooldownReason(record.reason))
        return false;
    if (record.generation !== undefined) {
        if (event.startSeq === undefined || event.startSeq <= record.generation)
            return false;
    }
    else if (record.recordedAt !== undefined && event.startedAt < record.recordedAt) {
        return false;
    }
    const { snapshot, priorSnapshot } = event;
    if (!snapshot?.supported)
        return false;
    const prefix = `${provider}/${account}/`;
    const suffix = key.startsWith(prefix) ? key.slice(prefix.length) : '*';
    const model = suffix === '*' ? undefined : suffix;
    const applicable = (list) => (list ?? []).filter(w => Number.isFinite(w.usedPercent)
        && (model === undefined ? w.scope === undefined : windowApplies(w, model, provider)));
    const windows = applicable(snapshot.windows);
    const creditsFunded = codexCreditsFunded(snapshot, provider);
    if (windows.length === 0 && !creditsFunded)
        return false;
    const windowExhausted = windows.some(w => w.usedPercent >= QUOTA_EXHAUSTED_PERCENT);
    if (windowExhausted && !creditsFunded)
        return false;
    const priorWindows = priorSnapshot?.supported ? applicable(priorSnapshot.windows) : [];
    const priorCreditsFunded = priorSnapshot?.supported === true && codexCreditsFunded(priorSnapshot, provider);
    const priorExhausted = priorWindows.some(w => w.usedPercent >= QUOTA_EXHAUSTED_PERCENT) && !priorCreditsFunded;
    if (creditsFunded) {
        return record.quota === true || priorExhausted || !priorCreditsFunded;
    }
    const lagging = windows.some((w) => {
        if (w.usedPercent < QUOTA_FULL_PERCENT || !windowMatchesCooldownReset(w, record.unavailableUntil))
            return false;
        const prior = findMatchingWindow(priorWindows, w);
        return prior === undefined || w.usedPercent >= prior.usedPercent;
    });
    if (lagging)
        return false;
    if (record.quota === true)
        return true;
    if (priorExhausted)
        return true;
    return windows.some(w => windowShowsReset(w, findMatchingWindow(priorWindows, w)));
}
/** Clear only the quota/rate-limit cooldowns proven recovered by a fresh usage snapshot. */
export function reconcileQuotaCooldown(health, event, now = Date.now()) {
    return health.clearQuota(event.provider, event.account, (key, record) => isQuotaRecoverySnapshot(event.provider, event.account, key, record, event), now);
}
