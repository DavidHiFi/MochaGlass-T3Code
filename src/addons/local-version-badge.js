// T3 Code local UI add-on: version number on the sidebar header badge.
//
// Loaded by ~/.t3/local-main.cjs on every window load (config key "versionBadge", default on).
// The hook lives outside the install folder, so T3 updates never remove this file.
// The version placeholder below is replaced by the main process with app.getVersion().
//
// 1. The "Nightly" badge next to "T3 Code" gets "<version>" appended via a CSS ::after,
//    driven by one data attribute (React never sees a changed node).
// 2. The badge's wrapper and the header row get marker attributes; the rice theme
//    (local-ui.d/30-rice-shell.css) uses them to push the pill to the right of the row,
//    draw its edge and its halo. Only a minimal fallback look lives here.
// 3. The observer watches the sidebar header row only, plus the sidebar's direct children
//    (to catch the row remounting). A 2 s isConnected check re-attaches if the whole
//    sidebar remounts. Nothing watches the full document.
// 4. The choice lives in localStorage "t3local.showVersion" ("0" = off, anything else = on).
// v3 2026-12-15: scoped observer, no :has() rules, look moved to the rice theme.
(() => {
try {
	if (window.__t3LocalVersionBadge) window.__t3LocalVersionBadge.stop();
	const VERSION = __T3_VERSION__;
	const KEY = "t3local.showVersion";
	const ROW_ATTR = "data-t3local-version-row"; // settings toggle row (cloned elsewhere)
	const HOST_ATTR = "data-t3local-vhost"; // the badge's wrapper
	const LINE_ATTR = "data-t3local-vline"; // the sidebar header row
	const state = { badge: false, row: false, error: null, attached: false };
	const enabled = () => localStorage.getItem(KEY) !== "0";

	const style = document.createElement("style");
	style.textContent =
		"[data-t3local-version]{max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
		"[data-t3local-version]::after{content:' ' attr(data-t3local-version);opacity:.82;font-variant-numeric:tabular-nums}";
	document.documentElement.appendChild(style);

	const leaves = (text, scope) =>
		[...scope.querySelectorAll("span,div,p")].filter((el) => el.children.length === 0 && el.textContent.trim() === text);

	let inner = null; // [data-slot="sidebar-inner"] we observe
	let line = null; // its header row child we observe

	function findBadge() {
		if (!inner) return null;
		return (
			leaves("Nightly", line || inner).find(
				(el) => !el.closest("[role=combobox],[role=listbox],[role=option],[data-slot=select-trigger],[data-slot=select-item],button,[aria-label='Update track']") && el.getBoundingClientRect().top < 90,
			) || null
		);
	}

	function clearMarks(keep) {
		for (const el of document.querySelectorAll("[data-t3local-version],[" + HOST_ATTR + "],[" + LINE_ATTR + "]")) {
			if (keep && keep.includes(el)) continue;
			el.removeAttribute("data-t3local-version");
			el.removeAttribute(HOST_ATTR);
			el.removeAttribute(LINE_ATTR);
			if (el.dataset.t3localVtitle) {
				el.removeAttribute("title");
				delete el.dataset.t3localVtitle;
			}
		}
	}

	let cached = null;
	function updateBadge() {
		if (cached && cached.isConnected && enabled() === cached.hasAttribute("data-t3local-version") && cached.textContent.trim() === "Nightly") return;
		const badge = findBadge();
		cached = badge;
		state.badge = !!badge;
		if (!badge || !enabled()) {
			clearMarks(null);
			return;
		}
		const host = badge.parentElement;
		let row = badge;
		while (row && row.parentElement !== inner) row = row.parentElement;
		// the flex row that holds brand + pill: the badge host's parent
		const flexRow = host && host.parentElement;
		clearMarks([badge, host, flexRow]);
		badge.setAttribute("data-t3local-version", VERSION);
		badge.setAttribute("title", "Nightly " + VERSION);
		badge.dataset.t3localVtitle = "1";
		if (host) host.setAttribute(HOST_ATTR, "");
		if (flexRow && flexRow !== inner) flexRow.setAttribute(LINE_ATTR, "");
		if (row && row !== line) watchLine(row);
	}

	let queued = false;
	function run() {
		queued = false;
		try {
			updateBadge();
		} catch (error) {
			state.error = String(error && error.message ? error.message : error);
		}
	}
	const schedule = () => {
		if (!queued) {
			queued = true;
			requestAnimationFrame(run);
		}
	};
	const lineObserver = new MutationObserver(schedule);
	const innerObserver = new MutationObserver(() => {
		if (line && !line.isConnected) line = null;
		cached = null;
		schedule();
	});

	function watchLine(row) {
		lineObserver.disconnect();
		line = row;
		lineObserver.observe(row, { childList: true, subtree: true, characterData: true });
	}

	function attach() {
		const next = document.querySelector('[data-slot="sidebar-inner"]');
		if (next === inner && inner && inner.isConnected) return;
		innerObserver.disconnect();
		lineObserver.disconnect();
		inner = next;
		line = null;
		cached = null;
		state.attached = !!inner;
		if (inner) innerObserver.observe(inner, { childList: true });
		run();
	}

	attach();
	const timer = setInterval(() => {
		if (!inner || !inner.isConnected || inner !== document.querySelector('[data-slot="sidebar-inner"]')) attach();
		else if (!cached || !cached.isConnected || (line && !line.isConnected) || enabled() !== cached.hasAttribute("data-t3local-version")) {
			if (line && !line.isConnected) line = null;
			cached = null;
			schedule();
		}
	}, 2000);

	window.__t3LocalVersionBadge = {
		state,
		version: VERSION,
		refresh: () => {
			cached = null;
			updateBadge();
		},
		stop() {
			clearInterval(timer);
			lineObserver.disconnect();
			innerObserver.disconnect();
			style.remove();
			clearMarks(null);
			for (const el of document.querySelectorAll("[" + ROW_ATTR + "]")) el.remove();
		},
	};
} catch (error) {
	window.__t3LocalVersionBadgeError = String((error && error.stack) || error);
}
})();
