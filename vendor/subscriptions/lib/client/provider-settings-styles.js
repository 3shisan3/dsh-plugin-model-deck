/**
 * The host loads one JS client bundle, so keep this small, scoped stylesheet
 * with the dialog instead of relying on a separate CSS asset. Geometry and
 * theme tokens follow the host's settings-form and ui-primitives controls.
 */
const formScope = ':is(.dsh-subscription-manager, .dsh-subscriptions-settings)';
export const dialogLayout = {
    border: '0.5px solid var(--dsw-alias-border-l2)',
    stack: { display: 'grid', gap: 12, minWidth: 0 },
    actions: { display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
};
export const providerSettingsCss = `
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
/** Composer controls retain their own geometry, separate from settings forms. */
export const subscriptionChromeCss = `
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
