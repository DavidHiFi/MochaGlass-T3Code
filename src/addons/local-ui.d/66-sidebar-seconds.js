// T3 Code local UI add-on: seconds on the sidebar working timers.
//
// Loaded by ~/.t3/local-main.cjs with the other local-ui.d layers on every
// window load (config key "localUiCss"). It lives in ~/.t3, so a T3 update
// never removes it: no app.asar patch and no restart task needed.
//
// The row timer ("Working 27m") re-renders every second, but T3's formatter
// drops the seconds after the first minute. The row's React props still carry
// the run's start time (startedMs, or startedAt as an ISO string), so this
// layer reads it from the fiber and appends " 42s" to the same text node after
// every React write. Under a minute T3 already shows seconds, and with the old
// asar patch installed the text already ends in seconds, so both are left alone.
//
// Off: localStorage "t3local.sidebarSeconds" = "0" (Settings > MochaGlass).
// v1 2026-12-22.
(() => {
try {
	if (window.__t3SidebarSeconds) window.__t3SidebarSeconds.stop();
	const KEY = "t3local.sidebarSeconds";
	const enabled = () => localStorage.getItem(KEY) !== "0";
	const TIMER = /^\d+(h|m|d)\b/; // the stock text, minutes and up ("27m", "1h 18m", "3d")
	const HAS_SECS = /\d+s$/;

	// React keeps its fiber on the DOM node under this expando; the start time
	// sits a few components up as a prop.
	function startOf(el) {
		const key = Object.keys(el).find((k) => k.startsWith("__reactFiber$"));
		if (!key) return null;
		let f = el[key];
		for (let depth = 0; f && depth < 12; depth++, f = f.return) {
			const p = f.memoizedProps;
			if (!p || typeof p !== "object") continue;
			if (typeof p.startedMs === "number" && p.startedMs > 0) return p.startedMs;
			if (p.startedAt) {
				const t = new Date(p.startedAt).getTime();
				if (Number.isFinite(t)) return t;
			}
		}
		return null;
	}

	const state = new WeakMap(); // el -> { base: React's text, written: what we put there }
	function paint(el) {
		if (!el.isConnected) return;
		const raw = (el.textContent || "").trim();
		let st = state.get(el);
		if (!st || raw !== st.written) st = { base: raw, written: raw }; // React just wrote
		if (!enabled()) {
			if (st.written !== st.base) el.textContent = st.base;
			state.set(el, { base: st.base, written: st.base });
			return;
		}
		if (!TIMER.test(st.base) || HAS_SECS.test(st.base)) { state.set(el, st); return; }
		const started = startOf(el);
		const ms = started ? Date.now() - started : 0;
		if (ms < 60000) { state.set(el, st); return; }
		const out = st.base + " " + Math.floor(ms / 1000) % 60 + "s";
		// write only when the text really changes: every write is a mutation
		// the observer below would see again
		if (out !== raw) el.textContent = out;
		state.set(el, { base: st.base, written: out });
	}

	// One observer per timer span: a React write (the minute changing) is
	// repainted at once instead of waiting for the next tick.
	const observers = new Set();
	const watched = new WeakSet();
	function watch(el) {
		if (watched.has(el)) return;
		watched.add(el);
		const o = new MutationObserver(() => {
			if (!el.isConnected) { o.disconnect(); observers.delete(o); return; }
			paint(el);
		});
		o.observe(el, { characterData: true, childList: true, subtree: true });
		observers.add(o);
	}

	function tick() {
		for (const row of document.querySelectorAll('[data-testid="sidebar-row-card"]')) {
			for (const el of row.querySelectorAll("span")) {
				if (el.children.length) continue;
				if (!TIMER.test((el.textContent || "").trim()) && !state.has(el)) continue;
				watch(el);
				paint(el);
			}
		}
	}

	tick();
	const timer = setInterval(tick, 1000);
	window.__t3SidebarSeconds = {
		enabled,
		stop() {
			clearInterval(timer);
			for (const o of observers) o.disconnect();
			observers.clear();
		},
	};
} catch (error) {
	window.__t3SidebarSecondsError = String((error && error.stack) || error);
}
})();
