// T3 agent stamp for the typing-box glow (18 Dec 2026). Replaces the old
// 10-rice-provider.js, which swept the page every 2 s.
// Writes data-t3-provider on <html> (the focused composer, else the first) and on
// each composer shell, and data-t3-prov on each sidebar row card.
// Values: claude, codex, gemini, opencode, other. Read from the model picker's
// icon, then its label. Runs on clicks, keys, focus and navigation, and watches
// only the picker buttons themselves; nothing runs while the window sits idle.
// Safe to load twice: a second copy stops the first.
(() => {
	window.__t3GlowProvider?.stop();
	const ICONS = { "0 0 256 257": "claude", "100 100 411 411": "codex", "0 0 128 128": "gemini", "0 0 32 40": "opencode" };
	const LABELS = [
		[/claude|opus|sonnet|haiku|fable/i, "claude"],
		[/codex|gpt/i, "codex"],
		[/gemini|antigravity/i, "gemini"],
		[/opencode/i, "opencode"],
	];
	const PICKER = "[data-chat-provider-model-picker]";
	const root = document.documentElement;
	const abort = new AbortController();
	const timers = new Set();
	let watched = [];
	const watcher = new MutationObserver(() => soon());

	const providerOf = (el, byLabel) => {
		if (!el) return "other";
		for (const svg of el.querySelectorAll("svg[viewBox]")) {
			const hit = ICONS[svg.getAttribute("viewBox")];
			if (hit) return hit;
		}
		if (!byLabel) return "other";
		const label = el.getAttribute("aria-label") || "";
		for (const [test, name] of LABELS) if (test.test(label)) return name;
		return "other";
	};
	const stamp = (el, key, value) => {
		if (el.dataset[key] !== value) el.dataset[key] = value;
	};

	function sweep() {
		if (document.hidden) return;
		let main = null;
		const pickers = [];
		for (const shell of document.querySelectorAll('[data-slot="composer-shell"]')) {
			const picker = shell.querySelector(PICKER);
			if (picker) pickers.push(picker);
			const p = providerOf(picker, true);
			stamp(shell, "t3Provider", p);
			if (!main || shell.contains(document.activeElement)) main = p;
		}
		stamp(root, "t3Provider", main || "other");
		for (const row of document.querySelectorAll('[data-testid="sidebar-row-card"]')) stamp(row, "t3Prov", providerOf(row));
		// Re-aim the watcher only when the set of picker buttons changed.
		if (pickers.length !== watched.length || pickers.some((p, i) => p !== watched[i])) {
			watcher.disconnect();
			for (const p of pickers)
				watcher.observe(p, { subtree: true, childList: true, attributes: true, attributeFilter: ["viewBox", "aria-label"] });
			watched = pickers;
		}
	}

	let queued = 0;
	function soon() {
		if (!queued) queued = requestAnimationFrame(() => ((queued = 0), sweep()));
	}
	// React can finish the new view a little after the event: look again shortly after.
	function later(ms) {
		const t = setTimeout(() => (timers.delete(t), soon()), ms);
		timers.add(t);
	}
	const nudge = () => (soon(), later(260));

	const opts = { passive: true, capture: true, signal: abort.signal };
	for (const e of ["click", "focusin"]) window.addEventListener(e, nudge, opts);
	// Plain typing never changes the agent: only keys with a modifier, Enter or Escape do.
	window.addEventListener("keyup", (e) => {
		if (e.ctrlKey || e.altKey || e.metaKey || e.key === "Enter" || e.key === "Escape") nudge();
	}, opts);
	for (const e of ["hashchange", "popstate"]) window.addEventListener(e, nudge, opts);
	document.addEventListener("visibilitychange", soon, opts);
	window.navigation?.addEventListener("currententrychange", nudge, { signal: abort.signal });
	// First paint: the composer can mount after this script runs.
	for (const ms of [0, 400, 1200, 3000, 6000]) later(ms);

	const api = {
		sweep,
		stop() {
			abort.abort();
			watcher.disconnect();
			cancelAnimationFrame(queued);
			for (const t of timers) clearTimeout(t);
			timers.clear();
			if (window.__t3GlowProvider === api) delete window.__t3GlowProvider;
		},
	};
	window.__t3GlowProvider = api;
})();
