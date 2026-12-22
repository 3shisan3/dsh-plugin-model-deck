import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { cloneElement, useCallback, useId, useRef, useState } from 'react';
import { en } from './locales.js';
import { ProviderActionIcon } from './ProviderActionIcon.js';
import { SubscriptionNavIcon } from './SubscriptionNavIcon.js';
import { SubscriptionsSection } from './SubscriptionsSection.js';
import { UsageDashboard } from './UsageDashboard.js';
import { usageDashboardCss } from './usage-dashboard-styles.js';
function fallbackTranslate(key, params) {
    let text = en[key];
    for (const [name, value] of Object.entries(params ?? {})) {
        text = text.replaceAll(`{${name}}`, String(value));
    }
    return text;
}
/**
 * Unified Subscriptions sidebar page split into two keyboard-navigable tabs:
 * - "Usage dashboard" (default on open): full cross-provider analytics dashboard
 * - "Account management": provider-grouped collapsible accounts, card display
 *   controls, and per-provider model visibility switches
 * Both panels stay mounted and toggle via `hidden` so switching tabs never
 * interrupts in-flight OAuth polling or loses interactive UI state.
 * The top-right gear toggle expands/collapses inline preferences across both tabs.
 */
export function SubscriptionsPage(props) {
    const { rpc, initialPreferencesOpen = false, initialTab = 'usage' } = props;
    const t = props.t ?? fallbackTranslate;
    const [activeTab, setActiveTab] = useState(initialTab === 'accounts' ? 'accounts' : 'usage');
    const [preferencesOpen, setPreferencesOpen] = useState(Boolean(initialPreferencesOpen));
    const [usageRefreshKey, setUsageRefreshKey] = useState(0);
    const preferencesId = useId();
    const tabsPrefix = useId();
    const tabRefs = useRef({});
    const usageTabId = `${tabsPrefix}-tab-usage`;
    const usagePanelId = `${tabsPrefix}-panel-usage`;
    const accountsTabId = `${tabsPrefix}-tab-accounts`;
    const accountsPanelId = `${tabsPrefix}-panel-accounts`;
    const pageTabs = [
        { key: 'usage', label: t('pageTabUsage'), tabId: usageTabId, panelId: usagePanelId },
        { key: 'accounts', label: t('pageTabAccounts'), tabId: accountsTabId, panelId: accountsPanelId },
    ];
    const handleAccountsChange = useCallback(() => {
        setUsageRefreshKey(k => k + 1);
    }, []);
    const closePreferences = useCallback(() => {
        setPreferencesOpen(false);
    }, []);
    const handleTabKeyDown = useCallback((event, index) => {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            setActiveTab(pageTabs[index].key);
            return;
        }
        let next = index;
        if (event.key === 'ArrowRight')
            next = (index + 1) % pageTabs.length;
        else if (event.key === 'ArrowLeft')
            next = (index + pageTabs.length - 1) % pageTabs.length;
        else if (event.key === 'Home')
            next = 0;
        else if (event.key === 'End')
            next = pageTabs.length - 1;
        else
            return;
        event.preventDefault();
        const nextKey = pageTabs[next].key;
        setActiveTab(nextKey);
        tabRefs.current[nextKey]?.focus?.();
    }, [pageTabs]);
    return (_jsxs("div", { className: "dsh-subscriptions-page", children: [_jsx("style", { children: usageDashboardCss }), _jsxs("div", { className: "dsh-subscriptions-page-inner", children: [_jsxs("header", { className: "dsh-subscriptions-page-topbar", children: [_jsxs("div", { className: "dsh-subscriptions-page-brand", children: [_jsx(SubscriptionNavIcon, { size: 18, active: true }), _jsx("span", { children: t('nav') })] }), _jsx("div", { className: "dsh-subscriptions-page-tabs", role: "tablist", "aria-label": t('pageTabsLabel'), children: pageTabs.map((tab, index) => (_jsx("button", { type: "button", role: "tab", id: tab.tabId, "data-subscriptions-tab": tab.key, className: "dsh-subscriptions-page-tab", "aria-selected": activeTab === tab.key, "aria-controls": tab.panelId, tabIndex: activeTab === tab.key ? 0 : -1, ref: node => {
                                        if (node)
                                            tabRefs.current[tab.key] = node;
                                        else
                                            delete tabRefs.current[tab.key];
                                    }, onClick: () => setActiveTab(tab.key), onKeyDown: event => handleTabKeyDown(event, index), children: tab.label }, tab.key))) }), _jsx("div", { className: "dsh-subscriptions-page-actions", children: _jsx("button", { type: "button", className: "dsh-subscriptions-prefs-toggle", "aria-expanded": preferencesOpen, "aria-controls": preferencesId, "aria-label": t('preferencesToggle'), title: t('preferencesToggle'), onClick: () => setPreferencesOpen(open => !open), children: _jsx(ProviderActionIcon, { icon: "manage" }) }) })] }), _jsx(SubscriptionsSection, { modelDeck: props.modelDeck, accountExtras: props.accountExtras, ...rpc === undefined ? {} : { rpc }, t: t, embedded: true, preferencesOpen: preferencesOpen, preferencesId: preferencesId, onClosePreferences: closePreferences, onAccountsChange: handleAccountsChange, accountsTabId: accountsTabId, accountsPanelId: accountsPanelId, accountsHidden: activeTab !== 'accounts' }), _jsxs("div", { id: usagePanelId, role: "tabpanel", "aria-labelledby": usageTabId, "data-subscriptions-tabpanel": "usage", className: "dsh-subscriptions-usage-panel", hidden: activeTab !== 'usage', children: [props.usageControls ? cloneElement(props.usageControls, { usageRefreshKey }) : null, _jsx(UsageDashboard, { ...rpc === undefined ? {} : { rpc }, t: t, embedded: true, refreshKey: usageRefreshKey })] })] })] }));
}
