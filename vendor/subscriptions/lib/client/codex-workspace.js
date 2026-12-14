/**
 * Helpers for presenting Codex multi-account / multi-workspace status in the
 * Subscriptions card, ProviderAccountManager dialog, and SubscriptionUsageBadge.
 *
 * All optional fields (`emailAddress`, `planType`, `accountLabel`,
 * `workspaceHint`, `diagnostic`) are handled defensively so missing or partial
 * backend payloads never throw. Routing always stays on the original `key`.
 */
import { en } from './locales.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const INLINE_EMAIL_PATTERN = /([^\s@<>()[\],;:"']+@[^\s@<>()[\],;:"']+\.[^\s@<>()[\],;:"']+)/g;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ORG_ID_PATTERN = /^org-[A-Za-z0-9_-]{8,}$/i;
const JWT_PATTERN = /eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{4,}/g;
const SAFE_HINT_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{1,23}$/;

const PLAN_LABELS = {
    free: 'Free',
    plus: 'Plus',
    pro: 'Pro',
    team: 'Team',
    enterprise: 'Enterprise',
    edu: 'Edu',
    business: 'Business',
    go: 'Go',
};

function normalizeString(value) {
    if (typeof value !== 'string')
        return undefined;
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
}

function isEmailLike(value) {
    const text = normalizeString(value);
    return text !== undefined && EMAIL_PATTERN.test(text);
}

/**
 * Translate a locale key with `{name}` substitution, falling back to the
 * bundled English dictionary when a standalone caller omits a key.
 */
export function translateCodexCopy(t, key, params) {
    let text;
    if (typeof t === 'function') {
        try {
            text = t(key, params);
        }
        catch {
            text = undefined;
        }
    }
    if (typeof text === 'string' && text !== '' && text !== key)
        return text;
    let fallback = en[key] ?? key;
    for (const [name, value] of Object.entries(params ?? {})) {
        fallback = fallback.replaceAll(`{${name}}`, String(value));
    }
    return fallback;
}

/**
 * Sanitize an optional backend-provided `workspaceHint` for display only.
 * Rejects raw UUIDs, JWTs, or overly long/unsafe values so secrets never render.
 */
export function sanitizeWorkspaceHint(raw) {
    const text = normalizeString(raw);
    if (text === undefined)
        return undefined;
    const stripped = text.replace(/^#+/, '').trim();
    if (stripped === '' || UUID_PATTERN.test(stripped) || ORG_ID_PATTERN.test(stripped) || JWT_PATTERN.test(stripped)) {
        JWT_PATTERN.lastIndex = 0;
        return undefined;
    }
    JWT_PATTERN.lastIndex = 0;
    return SAFE_HINT_PATTERN.test(stripped) ? stripped : undefined;
}

/** Format a provider-reported Codex plan name without inventing entitlements. */
export function formatCodexPlan(raw) {
    const text = normalizeString(raw);
    if (text === undefined)
        return undefined;
    return PLAN_LABELS[text.toLowerCase()] ?? text;
}

/** Redact tokens, API keys, JWTs, raw UUIDs, and OAuth callback params from diagnostic strings. */
export function redactDiagnosticText(raw) {
    const text = normalizeString(raw);
    if (text === undefined)
        return undefined;
    let safe = text
        .replace(JWT_PATTERN, '[redacted-jwt]')
        .replace(/(Bearer\s+)[A-Za-z0-9._~+/=-]{6,}/gi, '$1[redacted]')
        .replace(/\bsk-[A-Za-z0-9_-]{8,}\b/g, '[redacted-key]')
        .replace(/\borg-[A-Za-z0-9_-]{8,}\b/gi, '[redacted-id]')
        .replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi, '[redacted-id]')
        .replace(/([?&](?:code|state|access_token|refresh_token|id_token)=)[^&\s]+/gi, '$1[redacted]');
    JWT_PATTERN.lastIndex = 0;
    if (safe.length > 260)
        safe = `${safe.slice(0, 257)}…`;
    return safe;
}

function sanitizeWorkspaceText(raw, maxLength = 120) {
    const text = normalizeString(raw);
    if (text === undefined)
        return undefined;
    if (UUID_PATTERN.test(text) || ORG_ID_PATTERN.test(text))
        return undefined;
    JWT_PATTERN.lastIndex = 0;
    if (JWT_PATTERN.test(text)) {
        JWT_PATTERN.lastIndex = 0;
        return undefined;
    }
    JWT_PATTERN.lastIndex = 0;
    const safe = redactDiagnosticText(text);
    if (safe === undefined)
        return undefined;
    return safe.length > maxLength ? `${safe.slice(0, maxLength - 1)}…` : safe;
}

/**
 * Normalize optional backend-provided `workspaces` entries for display only.
 * Never reads or returns raw organization IDs, never fabricates a bound flag,
 * and safely ignores missing or malformed payloads.
 */
export function normalizeCodexWorkspaces(rawWorkspaces) {
    if (!Array.isArray(rawWorkspaces) || rawWorkspaces.length === 0)
        return [];
    const result = [];
    const seenHints = new Set();
    for (const entry of rawWorkspaces) {
        if (!entry || typeof entry !== 'object')
            continue;
        const hint = sanitizeWorkspaceHint(entry.hint);
        const title = sanitizeWorkspaceText(entry.title, 120);
        const role = sanitizeWorkspaceText(entry.role, 40);
        const isDefault = typeof entry.isDefault === 'boolean' ? entry.isDefault : undefined;
        if (hint === undefined && title === undefined && role === undefined && isDefault === undefined)
            continue;
        if (hint !== undefined) {
            if (seenHints.has(hint))
                continue;
            seenHints.add(hint);
        }
        result.push({
            ...(hint !== undefined ? { hint } : {}),
            ...(title !== undefined ? { title } : {}),
            ...(role !== undefined ? { role } : {}),
            ...(isDefault !== undefined ? { isDefault } : {}),
        });
    }
    return result;
}

/** Normalize camelCase / snake_case / whitespace diagnostic codes to kebab-case. */
export function canonicalDiagnosticCode(raw) {
    return raw
        .trim()
        .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
        .toLowerCase()
        .replace(/[\s_]+/g, '-');
}

function expandDiagnosticItems(raw) {
    if (raw === undefined || raw === null || raw === false || raw === '')
        return [];
    if (Array.isArray(raw))
        return raw.flatMap(expandDiagnosticItems);
    if (typeof raw === 'string') {
        const text = normalizeString(raw);
        return text === undefined ? [] : [{ code: text }];
    }
    if (typeof raw === 'object') {
        const record = raw;
        const code = normalizeString(record.code)
            ?? normalizeString(record.kind)
            ?? normalizeString(record.status)
            ?? normalizeString(record.reason)
            ?? normalizeString(record.type);
        const detail = redactDiagnosticText(
            normalizeString(record.detail)
            ?? normalizeString(record.message)
            ?? normalizeString(record.error),
        );
        const retryable = record.retryable === true;
        if (code !== undefined)
            return [{ code, detail, retryable }];
        if (detail !== undefined)
            return [{ code: 'read-failed', detail, retryable: true }];
    }
    return [];
}

function mapSingleAccountDiagnostic(item, rawPlan, t) {
    const canonical = canonicalDiagnosticCode(item.code);
    switch (canonical) {
        case 'ready':
        case 'ok':
        case 'healthy':
        case 'normal':
            return [{
                code: 'ready',
                tone: 'info',
                retryable: false,
                text: translateCodexCopy(t, 'codexDiagnosticReady'),
            }];
        case 'not-default':
        case 'non-default':
        case 'secondary':
        case 'secondary-account':
            return [{
                code: 'not-default',
                tone: 'info',
                retryable: false,
                text: translateCodexCopy(t, 'codexDiagnosticNotDefault'),
            }];
        case 'plan-free':
        case 'free-plan':
        case 'free':
        case 'free-account':
        case 'plan-free-workspace':
            return [{
                code: 'plan-free',
                tone: 'warn',
                retryable: false,
                text: translateCodexCopy(t, 'codexDiagnosticPlanFree', { plan: rawPlan ?? 'free' }),
            }];
        case 'plan-free-non-default':
        case 'non-default-plan-free':
        case 'not-default-plan-free':
        case 'free-non-default':
            return [
                {
                    code: 'not-default',
                    tone: 'info',
                    retryable: false,
                    text: translateCodexCopy(t, 'codexDiagnosticNotDefault'),
                },
                {
                    code: 'plan-free',
                    tone: 'warn',
                    retryable: false,
                    text: translateCodexCopy(t, 'codexDiagnosticPlanFree', { plan: rawPlan ?? 'free' }),
                },
            ];
        case 'auth-expired':
        case 'token-expired':
        case 'expired':
        case 'reauth-required':
        case 'session-expired':
            return [{
                code: 'auth-expired',
                tone: 'error',
                retryable: true,
                text: translateCodexCopy(t, 'codexDiagnosticAuthExpired'),
            }];
        case 'read-failed':
        case 'status-read-failed':
        case 'session-read-failed':
        case 'account-read-failed':
        case 'load-failed':
        case 'corrupt-session':
        case 'error':
            return [{
                code: 'read-failed',
                tone: 'error',
                retryable: true,
                text: item.detail !== undefined
                    ? translateCodexCopy(t, 'codexDiagnosticReadFailedDetail', { detail: item.detail })
                    : translateCodexCopy(t, 'codexDiagnosticReadFailed'),
            }];
        case 'usage-failed':
        case 'usage-read-failed':
        case 'quota-failed':
        case 'quota-read-failed':
            return [{
                code: 'usage-failed',
                tone: 'error',
                retryable: true,
                text: translateCodexCopy(t, 'codexDiagnosticUsageFailed'),
            }];
        case 'catalog-unavailable':
        case 'models-unavailable':
        case 'discovery-failed':
            return [{
                code: 'catalog-unavailable',
                tone: 'warn',
                retryable: true,
                text: translateCodexCopy(t, 'codexDiagnosticCatalogUnavailable'),
            }];
        case 'unknown':
            return [{
                code: 'unknown',
                tone: 'info',
                retryable: false,
                text: translateCodexCopy(t, 'codexDiagnosticUnknownState'),
            }];
        default:
            return [{
                code: canonical || item.code,
                tone: item.retryable ? 'error' : 'info',
                retryable: Boolean(item.retryable),
                text: item.detail !== undefined
                    ? translateCodexCopy(t, 'codexDiagnosticOtherDetail', { code: item.code, detail: item.detail })
                    : translateCodexCopy(t, 'codexDiagnosticOther', { code: item.code }),
            }];
    }
}

/**
 * Extract normalized metadata and localized account diagnostics for one Codex
 * account. Accepts status accounts, providerSettings accounts, or a merged
 * pair; missing optional fields never throw.
 */
export function extractCodexAccountInfo(account, fallbackAccount, usage, t) {
    const primary = account && typeof account === 'object' ? account : {};
    const fallback = fallbackAccount && typeof fallbackAccount === 'object' ? fallbackAccount : {};
    const key = normalizeString(primary.key) ?? normalizeString(fallback.key) ?? '';
    const hasExplicitEmail = typeof primary.emailAddress === 'string';
    const email = hasExplicitEmail
        ? (isEmailLike(primary.emailAddress) ? normalizeString(primary.emailAddress) : undefined)
        : (isEmailLike(fallback.emailAddress) ? normalizeString(fallback.emailAddress) : undefined)
            ?? (isEmailLike(primary.account) ? normalizeString(primary.account) : undefined)
            ?? (isEmailLike(fallback.account) ? normalizeString(fallback.account) : undefined)
            ?? (isEmailLike(primary.label) ? normalizeString(primary.label) : undefined);
    const label = normalizeString(primary.accountLabel)
        ?? normalizeString(fallback.accountLabel)
        ?? normalizeString(primary.label)
        ?? normalizeString(primary.account)
        ?? normalizeString(fallback.account)
        ?? email
        ?? key;
    const rawPlan = normalizeString(primary.planType)
        ?? normalizeString(primary.plan)
        ?? normalizeString(fallback.planType)
        ?? normalizeString(fallback.plan)
        ?? normalizeString(usage?.plan);
    const plan = formatCodexPlan(rawPlan);
    const isDefault = typeof primary.isDefault === 'boolean'
        ? primary.isDefault
        : typeof fallback.isDefault === 'boolean'
            ? fallback.isDefault
            : undefined;
    const workspaceHint = sanitizeWorkspaceHint(primary.workspaceHint)
        ?? sanitizeWorkspaceHint(fallback.workspaceHint);
    const workspaces = normalizeCodexWorkspaces(primary.workspaces !== undefined ? primary.workspaces : fallback.workspaces);

    const rawDiagnostics = [
        ...expandDiagnosticItems(primary.diagnostic),
        ...expandDiagnosticItems(primary.diagnostics),
        ...(primary.diagnostic === undefined && primary.diagnostics === undefined
            ? [...expandDiagnosticItems(fallback.diagnostic), ...expandDiagnosticItems(fallback.diagnostics)]
            : []),
    ];
    const readError = normalizeString(primary.readError)
        ?? normalizeString(primary.error)
        ?? normalizeString(fallback.readError)
        ?? normalizeString(fallback.error);
    if (readError !== undefined) {
        rawDiagnostics.push({ code: 'read-failed', detail: redactDiagnosticText(readError), retryable: true });
    }

    const diagnostics = [];
    const seen = new Set();
    for (const item of rawDiagnostics) {
        for (const mapped of mapSingleAccountDiagnostic(item, rawPlan, t)) {
            const dedupeKey = `${mapped.code}:${mapped.text}`;
            if (seen.has(dedupeKey))
                continue;
            seen.add(dedupeKey);
            diagnostics.push(mapped);
        }
    }

    // Even when backend reports `not-default` (or omits diagnostic) for a free-plan
    // account, surface the factual plan-free note without asserting no permission.
    if (rawPlan !== undefined && rawPlan.toLowerCase() === 'free' && !diagnostics.some(entry => entry.code === 'plan-free')) {
        diagnostics.push({
            code: 'plan-free',
            tone: 'warn',
            retryable: false,
            text: translateCodexCopy(t, 'codexDiagnosticPlanFree', { plan: rawPlan }),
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
        hasReadError: diagnostics.some(entry => entry.retryable) || primary.unavailable === true,
    };
}

/** Lightweight metadata projection used across card and manager rows. */
export function codexAccountMeta(account, usage) {
    const info = extractCodexAccountInfo(account, undefined, usage);
    return {
        key: info.key,
        email: info.email,
        label: info.label,
        rawPlan: info.rawPlan,
        plan: info.plan,
        isDefault: info.isDefault === true,
        isDefaultKnown: info.isDefault !== undefined,
        workspaceHint: info.workspaceHint,
    };
}

/** Classify a quota lookup failure message into auth / permission / quota / unknown. */
export function classifyQuotaErrorCategory(message) {
    const text = normalizeString(message)?.toLowerCase() ?? '';
    if (text === '')
        return 'unknown';
    if (/\b401\b|unauthoriz|invalid_grant|token\s+expired|expired\s+token|re-?auth|missing_credential|not\s+logged\s+in/.test(text))
        return 'auth';
    if (/\b403\b|forbidden|permission|access\s+denied|entitlement|workspace\s+access/.test(text))
        return 'permission';
    if (/\b429\b|too\s+many\s+requests|rate[_\s-]?limit|quota[_\s-]?exceeded|limit\s+reached/.test(text))
        return 'quota';
    return 'unknown';
}

/** Derive a per-account quota diagnostic summary from cached usage or lookup failure. */
export function classifyCodexQuotaDiagnostic({ usage, error, loading = false } = {}) {
    if (loading) {
        return {
            category: 'loading',
            tone: 'info',
            labelKey: 'codexDiagCategoryLoading',
            summaryKey: 'codexDiagSummaryLoading',
            inferenceNoteKey: 'codexDiagInferenceDisclaimer',
        };
    }
    const safeError = redactDiagnosticText(error);
    if (safeError !== undefined) {
        const category = classifyQuotaErrorCategory(safeError);
        if (category === 'auth') {
            return {
                category,
                tone: 'error',
                labelKey: 'codexDiagCategoryAuth',
                summaryKey: 'codexDiagSummaryAuth',
                detail: safeError,
                inferenceNoteKey: 'codexDiagInferenceDisclaimer',
            };
        }
        if (category === 'permission') {
            return {
                category,
                tone: 'error',
                labelKey: 'codexDiagCategoryPermission',
                summaryKey: 'codexDiagSummaryPermission',
                detail: safeError,
                inferenceNoteKey: 'codexDiagInferenceDisclaimer',
            };
        }
        if (category === 'quota') {
            return {
                category,
                tone: 'warn',
                labelKey: 'codexDiagCategoryQuota',
                summaryKey: 'codexDiagSummaryQuotaError',
                detail: safeError,
                inferenceNoteKey: 'codexDiagInferenceDisclaimer',
            };
        }
        return {
            category: 'unknown',
            tone: 'warn',
            labelKey: 'codexDiagCategoryUnknown',
            summaryKey: 'codexDiagSummaryUnknown',
            detail: safeError,
            inferenceNoteKey: 'codexDiagInferenceDisclaimer',
        };
    }
    if (usage === undefined) {
        return {
            category: 'unknown',
            tone: 'info',
            labelKey: 'codexDiagCategoryUnknown',
            summaryKey: 'codexDiagNotChecked',
            inferenceNoteKey: 'codexDiagInferenceDisclaimer',
        };
    }
    if (usage.refreshFailed === true) {
        return {
            category: 'unknown',
            tone: 'warn',
            labelKey: 'codexDiagCategoryUnknown',
            summaryKey: 'codexDiagSummaryUnknown',
            inferenceNoteKey: 'codexDiagInferenceDisclaimer',
        };
    }
    const windows = Array.isArray(usage.windows) ? usage.windows : [];
    if (windows.length === 0) {
        return {
            category: 'unknown',
            tone: 'info',
            labelKey: 'codexDiagCategoryUnknown',
            summaryKey: 'codexDiagSummaryUnknownEmpty',
            inferenceNoteKey: 'codexDiagInferenceDisclaimer',
        };
    }
    const exhausted = windows.some(w => w?.scope === undefined && Number.isFinite(w.usedPercent) && w.usedPercent >= 100);
    if (exhausted) {
        const credits = usage.credits;
        const hasCredits = credits !== undefined && credits.overageLimitReached !== true
            && (credits.unlimited === true || credits.hasCredits === true || (Number.isFinite(Number(credits.balance)) && Number(credits.balance) > 0));
        return {
            category: 'quota',
            tone: 'warn',
            labelKey: 'codexDiagCategoryQuota',
            summaryKey: hasCredits ? 'codexDiagSummaryQuotaCredits' : 'codexDiagSummaryQuotaExhausted',
            inferenceNoteKey: 'codexDiagInferenceDisclaimer',
        };
    }
    return {
        category: 'ok',
        tone: 'info',
        labelKey: 'codexDiagCategoryOk',
        summaryKey: 'codexDiagSummaryOk',
        inferenceNoteKey: 'codexDiagInferenceDisclaimer',
    };
}

/** Count connected Codex accounts that share the same normalized email address. */
export function sameEmailWorkspaceCount(accounts) {
    if (!Array.isArray(accounts) || accounts.length < 2)
        return 0;
    const counts = new Map();
    for (const account of accounts) {
        const email = extractCodexAccountInfo(account).email?.toLowerCase();
        if (email !== undefined)
            counts.set(email, (counts.get(email) ?? 0) + 1);
    }
    let total = 0;
    for (const count of counts.values()) {
        if (count > 1)
            total += count;
    }
    return total;
}

/** Whether at least two Codex accounts share the same email address. */
export function hasSameEmailWorkspaces(accounts) {
    return sameEmailWorkspaceCount(accounts) >= 2;
}

/** Build a disambiguated confirmation label (logout / reset) for one Codex account. */
export function formatCodexConfirmLabel(account, usage, t) {
    const info = extractCodexAccountInfo(account, undefined, usage, t);
    const parts = [info.label || info.email || info.key];
    if (info.plan !== undefined)
        parts.push(info.plan);
    if (info.workspaceHint !== undefined)
        parts.push(translateCodexCopy(t, 'codexWorkspaceTag', { hint: info.workspaceHint }));
    return parts.filter(Boolean).join(' · ');
}

/** Build a compact, distinguishing tab label for a Codex account in the manager dialog. */
export function formatCodexTabLabel(account, alias, t) {
    const info = extractCodexAccountInfo(account, undefined, undefined, t);
    const base = normalizeString(alias) ?? info.label ?? info.email ?? info.key;
    const suffix = [];
    if (info.plan !== undefined && !base.toLowerCase().includes(info.plan.toLowerCase()))
        suffix.push(info.plan);
    if (info.workspaceHint !== undefined && !base.includes(info.workspaceHint))
        suffix.push(`#${info.workspaceHint}`);
    if (info.isDefault === true)
        suffix.push(translateCodexCopy(t, 'defaultBadge'));
    const label = suffix.length > 0 ? `${base} · ${suffix.join(' · ')}` : base;
    const ariaParts = [base];
    if (info.email && info.email !== base)
        ariaParts.push(info.email);
    if (info.plan)
        ariaParts.push(info.plan);
    if (info.workspaceHint)
        ariaParts.push(translateCodexCopy(t, 'codexWorkspaceTagAria', { hint: info.workspaceHint }));
    if (info.isDefault === true)
        ariaParts.push(translateCodexCopy(t, 'codexAccountDefault'));
    return { label, ariaLabel: ariaParts.join(' — ') };
}

/** Normalize a real email address for grouping (trimmed + lowercased), or undefined if empty/invalid. */
export function normalizeEmailKey(raw) {
    const text = normalizeString(raw);
    if (text === undefined || !EMAIL_PATTERN.test(text))
        return undefined;
    return text.toLowerCase();
}

/** Partially mask an email address for collapsed summaries so the full email is never exposed directly. */
export function maskEmailAddress(raw) {
    const text = normalizeString(raw);
    if (text === undefined || !EMAIL_PATTERN.test(text))
        return text;
    const at = text.lastIndexOf('@');
    const local = text.slice(0, at);
    const domain = text.slice(at + 1);
    let maskedLocal;
    if (local.length <= 1) {
        maskedLocal = '*';
    }
    else if (local.length === 2) {
        maskedLocal = `${local[0]}*`;
    }
    else if (local.length <= 4) {
        maskedLocal = `${local[0]}***${local.slice(-1)}`;
    }
    else {
        maskedLocal = `${local.slice(0, 2)}***${local.slice(-1)}`;
    }
    if (maskedLocal === local)
        maskedLocal = '***';
    return `${maskedLocal}@${domain}`;
}

/** Mask every email-like substring inside arbitrary account summary text. */
export function maskEmailInText(raw) {
    const text = normalizeString(raw);
    if (text === undefined)
        return undefined;
    INLINE_EMAIL_PATTERN.lastIndex = 0;
    const masked = text.replace(INLINE_EMAIL_PATTERN, match => maskEmailAddress(match) ?? match);
    INLINE_EMAIL_PATTERN.lastIndex = 0;
    return masked;
}

/**
 * Group Codex accounts that share the same real email (ignoring case and
 * leading/trailing whitespace) into one collapsible display group without
 * merging underlying account records. Accounts with empty or missing emails
 * are never merged and stay as separate single-account items.
 */
export function groupCodexAccountsByEmail(accounts) {
    if (!Array.isArray(accounts) || accounts.length === 0)
        return [];
    const groups = [];
    const byEmail = new Map();
    for (const account of accounts) {
        if (!account || typeof account !== 'object')
            continue;
        const info = extractCodexAccountInfo(account);
        const emailKey = normalizeEmailKey(info.email);
        if (emailKey !== undefined) {
            let group = byEmail.get(emailKey);
            if (!group) {
                group = {
                    id: `email:${emailKey}`,
                    emailKey,
                    maskedEmail: maskEmailAddress(emailKey),
                    accounts: [],
                    hasDefault: false,
                };
                byEmail.set(emailKey, group);
                groups.push(group);
            }
            group.accounts.push(account);
            if (info.isDefault === true)
                group.hasDefault = true;
        }
        else {
            groups.push({
                id: `account:${info.key}`,
                emailKey: undefined,
                maskedEmail: undefined,
                accounts: [account],
                hasDefault: info.isDefault === true,
            });
        }
    }
    return groups;
}

/**
 * Build a concise anomaly/error badge summary for a collapsed account or Codex
 * email group so expired logins, failed reads, or quota errors remain visible
 * even before expanding.
 */
export function summarizeAccountAnomalies({ provider, accounts, usages = {}, usageErrors = {}, t }) {
    if (!Array.isArray(accounts) || accounts.length === 0)
        return undefined;
    const issues = [];
    const seen = new Set();
    const pushIssue = (priority, tone, code, labelKey) => {
        const dedupe = `${code}:${labelKey}`;
        if (seen.has(dedupe))
            return;
        seen.add(dedupe);
        issues.push({ priority, tone, code, label: translateCodexCopy(t, labelKey) });
    };
    for (const account of accounts) {
        if (!account || typeof account !== 'object')
            continue;
        const usageKey = `${provider}:${account.key}`;
        const usage = usages[usageKey];
        const usageError = usageErrors[usageKey];
        if (provider === 'codex') {
            const info = extractCodexAccountInfo(account, undefined, usage, t);
            for (const diag of info.diagnostics) {
                if (diag.code === 'auth-expired')
                    pushIssue(1, 'error', 'auth-expired', 'accountSummaryAuthExpired');
                else if (diag.code === 'read-failed')
                    pushIssue(2, 'error', 'read-failed', 'accountSummaryReadFailed');
                else if (diag.code === 'usage-failed')
                    pushIssue(3, 'error', 'usage-failed', 'accountSummaryUsageError');
                else if (diag.code === 'catalog-unavailable')
                    pushIssue(6, 'warn', 'catalog-unavailable', 'accountSummaryCatalogUnavailable');
                else if (diag.tone === 'error')
                    pushIssue(2, 'error', diag.code, 'accountSummaryReadFailed');
            }
            if (account.unavailable === true)
                pushIssue(2, 'error', 'read-failed', 'accountSummaryReadFailed');
            if (usageError !== undefined && usageError !== '') {
                const cat = classifyQuotaErrorCategory(usageError);
                if (cat === 'auth')
                    pushIssue(1, 'error', 'usage-auth', 'accountSummaryAuthError');
                else if (cat === 'permission')
                    pushIssue(2, 'error', 'usage-permission', 'accountSummaryPermissionError');
                else if (cat === 'quota')
                    pushIssue(4, 'warn', 'usage-quota', 'accountSummaryQuotaLimit');
                else
                    pushIssue(3, 'error', 'usage-error', 'accountSummaryUsageError');
            }
            else if (usage?.refreshFailed === true) {
                pushIssue(5, 'warn', 'refresh-failed', 'accountSummaryRefreshFailed');
            }
            else if (usage !== undefined) {
                const diag = classifyCodexQuotaDiagnostic({ usage });
                if (diag.category === 'quota' && diag.summaryKey === 'codexDiagSummaryQuotaExhausted')
                    pushIssue(5, 'warn', 'quota-exhausted', 'accountSummaryQuotaExhausted');
            }
        }
        else {
            const acctError = normalizeString(account.readError) ?? normalizeString(account.error);
            if (acctError !== undefined || account.unavailable === true)
                pushIssue(2, 'error', 'read-failed', 'accountSummaryReadFailed');
            if (usageError !== undefined && usageError !== '')
                pushIssue(3, 'error', 'usage-error', 'accountSummaryUsageError');
            else if (usage?.refreshFailed === true)
                pushIssue(5, 'warn', 'refresh-failed', 'accountSummaryRefreshFailed');
        }
    }
    if (issues.length === 0)
        return undefined;
    issues.sort((a, b) => a.priority - b.priority);
    const primary = issues[0];
    const text = issues.length > 1
        ? translateCodexCopy(t, 'accountSummaryAnomalyMore', { label: primary.label, more: issues.length - 1 })
        : primary.label;
    return {
        code: primary.code,
        tone: primary.tone,
        text,
        count: issues.length,
    };
}
