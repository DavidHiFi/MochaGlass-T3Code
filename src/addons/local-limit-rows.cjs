"use strict";
// Row builder for the thread Limits popover (server.asar `usagelabels` patch calls self.T3R(instanceId, sources)).
// http quota accounts behave as stock; every CLI Proxy (cliproxy) Claude account becomes its own group named
// from accountNames (self.T3N), never by email, listing its 5-hour, weekly and Fable windows.
// Injected as source text, so it must stay self-contained (no closures over module scope).
// Never throws: a bad or partial hub payload must not break the popover or the thread view, so any
// malformed source/account/window is skipped and the rows gathered so far are returned.
function buildRows(instanceId, sources) {
	const out = [];
	try {
		if (instanceId === null || instanceId === undefined) return out;
		const names = (typeof self !== "undefined" && self.T3N) || {};
		const proxyRows = [];
		for (const source of sources || []) {
			if (!source) continue;
			if (source.kind === "http") {
				for (const account of source.quotaAccounts || []) {
					if (!account || account.providerInstanceId !== instanceId) continue;
					for (const window of account.windows || []) {
						if (!window) continue;
						out.push({ key: JSON.stringify([source.id, account.id, window.id]), accountLabel: account.label != null ? String(account.label) : "", window });
					}
				}
			} else if (Array.isArray(source.accounts) && /^claude/i.test(String(instanceId))) {
				let unnamed = 0;
				for (const account of source.accounts) {
					if (!account) continue;
					const windows = account.usageLimits && account.usageLimits.windows;
					if (account.driver !== "claudeAgent" || account.instanceId || !windows || !windows.length) continue;
					const label = names[account.email] || "Account " + ++unnamed;
					for (const window of windows) {
						if (!window) continue;
						proxyRows.push({ key: JSON.stringify([source.id, account.id || account.email, window.id]), accountLabel: String(label), window });
					}
				}
			}
		}
		proxyRows.sort((a, b) => a.accountLabel.localeCompare(b.accountLabel, "en", { numeric: true }));
		return out.concat(proxyRows);
	} catch (error) {
		return out;
	}
}
module.exports = { buildRows, script: () => `self.T3R=${buildRows.toString()}` };
