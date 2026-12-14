// `.js` extension: this package's tsconfig lacks the reference repo's
// allowImportingTsExtensions/rewriteRelativeImportExtensions pair; under
// nodenext the .js specifier resolves to the .tsx source (see README note).
import { ImageGenerateToolview, createImageLoader } from './ImageGenerateToolview.js';
import { VideoGenerateToolview, createVideoLoader } from './VideoGenerateToolview.js';
import { SpeedSelect, createSpeedLoader, createSpeedSetter } from './SpeedSelect.js';
import { SubscriptionUsageBadge, createCurrentModelReader } from './SubscriptionUsageBadge.js';
import { en, zh } from './locales.js';
import { fastCommandDescription } from './fast-command.js';
import { SubscriptionNavIcon } from './SubscriptionNavIcon.js';
import { SubscriptionsPage } from './SubscriptionsPage.js';
export { SubscriptionsPage } from './SubscriptionsPage.js';
export { UsageDashboard, UsageDashboardView } from './UsageDashboard.js';
/** Dictionary namespace owned by this plugin. */
const NS = 'settings.subscriptions';
/** Sidebar panel id shared between `sidebar.panellist` and `main` slots. */
const SUBSCRIPTIONS_PANEL_ID = 'subscriptions';
/** Resolve the optional panel navigation service at call time. */
function panelNavigation(ctx) {
    return ctx.get('layout');
}
/**
 * Required services (cordis fiber inject): `slots` carries the registration
 * seat, `connection` the `/subscriptions-auth` RPC caller, and `locale` the copy
 * dictionaries.
 */
export const inject = ['slots', 'connection', 'locale'];
/**
 * Register the Subscriptions main page, left sidebar launcher, composer quota
 * pill, speed selector, toolviews and `/fast` command. Subscriptions are
 * managed from the left-sidebar main page rather than global Settings.
 * @param ctx - client root context.
 */
export function apply(ctx) {
    ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'dsh-plugin-subscriptions: copy dictionaries');
    // The shell's Context merge types `connection` as the host handle; in the
    // browser shell the same key holds the full client ConnectionHandle.
    const connection = ctx.get('connection');
    const t = ctx.locale.bind(NS);
    // The unified Subscriptions page (provider cards, inline preferences drawer,
    // and full usage dashboard) is the sole home for subscription management.
    // Model Deck exposes its manage API through `ctx.get('modelDeck')`, so the
    // per-provider visibility switch never calls `fetch` on its own.
    const pageInjected = () => ({ rpc: connection.rpc, t, modelDeck: ctx.get('modelDeck') });
    ctx.slots.inject('main', () => ctx.slots.register({
        name: 'main',
        key: SUBSCRIPTIONS_PANEL_ID,
        inject: pageInjected,
    }, SubscriptionsPage));
    // Always register the left sidebar launcher unconditionally, even if a
    // browser still holds a legacy `dsh.subscriptions.sidebarEntry = 'hidden'`
    // preference from earlier builds.
    ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
        name: 'sidebar.panellist',
        id: SUBSCRIPTIONS_PANEL_ID,
        order: 20,
        label: () => t('nav'),
    }, SubscriptionNavIcon));
    // The image_generate keyed toolview owns how image calls render inline; its
    // gallery bytes ride the same channel through the injected loader. The
    // framework synthesizes the toolview's own `t` seat from `locale: NS`.
    const toolviewInjected = () => ({ load: createImageLoader(connection.rpc) });
    ctx.slots.inject('tool.call.toolview', () => ctx.slots.register({
        name: 'tool.call.toolview',
        key: 'image_generate',
        locale: NS,
        inject: toolviewInjected,
    }, ImageGenerateToolview));
    // The video_generate keyed toolview plays the saved MP4 inline; its bytes
    // ride the same channel's `video` endpoint through the injected loader.
    const videoToolviewInjected = () => ({ loadVideo: createVideoLoader(connection.rpc) });
    ctx.slots.inject('tool.call.toolview', () => ctx.slots.register({
        name: 'tool.call.toolview',
        key: 'video_generate',
        locale: NS,
        inject: videoToolviewInjected,
    }, VideoGenerateToolview));
    // The composer Speed toggle (codex fast tier) sits in the right tool row,
    // just left of the model selector; the framework synthesizes its `t` seat
    // from `locale: NS`, and the inject face binds each session's RPC calls.
    // The current-model read rides ui-model-selection's `modelDirectories`
    // service, resolved lazily so registration order never matters.
    const models = () => ctx.get('modelDirectories');
    ctx.slots.inject('conversation.input.right', () => ctx.slots.register({
        name: 'conversation.input.right',
        id: 'codex-speed',
        order: 0,
        locale: NS,
        inject: (sessionId) => ({
            loadSpeed: createSpeedLoader(connection, models, sessionId),
            setSpeed: createSpeedSetter(connection, sessionId, models),
        }),
    }, SpeedSelect));
    // The subscription usage badge renders a stats pill in the composer's dock
    // (conversation.composer.dock) — collapsed, the current model's provider
    // (e.g. "Codex 6d1h 25%"); clicking opens every provider's windows. A fresh
    // id means it appears beside the shipped StatsPills, never replacing them;
    // the current-model read shares the Speed toggle's `modelDirectories` path.
    ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({
        name: 'conversation.composer.dock',
        id: 'subscription-usage',
        order: 10,
        locale: NS,
        inject: (sessionId) => ({
            rpc: connection.rpc,
            currentModel: createCurrentModelReader(models, sessionId),
            openSubscriptions: panelNavigation(ctx) === undefined
                ? undefined
                : () => { panelNavigation(ctx)?.selectPanel(SUBSCRIPTIONS_PANEL_ID); },
        }),
    }, SubscriptionUsageBadge));
    // The /fast slash command offers the same Standard/Fast choice as a popup.
    // `available` is synchronous and sees only the session id, so the command
    // stays listed everywhere; `options` throws the friendly gate when the
    // session's current model is not a fast-capable codex model (the same
    // in-popup error posture the /model contribution uses for its guards).
    ctx.inject(['commandUi'], (scope) => {
        const command = scope.get('commandUi');
        scope.effect(() => command.register({
            name: 'fast',
            // dsh 0.1.5-alpha made `description` a locale resolver evaluated per
            // candidate pass (commit 5d9603b76, "feat(web): localize slash command
            // descriptions"); earlier lines read the value as a plain string. The
            // bare string threw `contribution.description is not a function` inside
            // the registry's candidate pass on 0.1.5, aborting the whole `/` source
            // and hiding every host command — /plan, /model, /goal, ... — not just
            // /fast. Older lines render a function child as empty copy, no crash.
            description: fastCommandDescription(() => t('commandFast')),
            available: () => true,
            ui: {
                kind: 'popupSelect',
                options: async (session) => {
                    const state = await createSpeedLoader(connection, models, session.sessionId)();
                    if (!state.visible)
                        throw new Error(t('commandFastUnavailable'));
                    return [
                        { id: 'standard', label: t('speedStandard'), detail: t('speedStandardDescription') },
                        { id: 'fast', label: t('speedFast'), detail: t('speedFastDescription') },
                    ].map(option => ({ ...option, active: option.id === state.tier }));
                },
                onSelect: async (option, session) => {
                    await createSpeedSetter(connection, session.sessionId, models)(option.id);
                },
            },
        }), 'dsh-plugin-subscriptions: /fast contribution');
    });
}
