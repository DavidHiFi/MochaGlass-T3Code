// Thread-switch fade, from the Neon theme's local-switch-motion.js (16 Dec 2026).
// The theme (45-motion.css) fades a freshly mounted chat in. When T3 reuses the
// same chat view for the next thread, this replays that fade once.
// No timers, no observers, no cloning; touches only the chat view's own animation.
// Off: html[data-t3switch-off]; also off under reduced motion.
// Left out on purpose: the Neon "history" half, which reads React internals to tint
// old messages by model (not part of our look).
(() => {
	window.__t3SwitchMotion?.stop();
	const timeline = '[data-workspace-area="conversation"] .messages-timeline-scroll';
	const root = document.documentElement;
	const reduce = matchMedia("(prefers-reduced-motion: reduce)");
	const abort = new AbortController();
	const signal = abort.signal;

	function replay(el) {
		if (!el?.isConnected || document.hidden || reduce.matches || root.hasAttribute("data-t3switch-off")) return;
		// Resolve just this element's animations between the two style changes.
		el.setAttribute("data-t3-rearm", "");
		try { el.getAnimations(); }
		finally { el.removeAttribute("data-t3-rearm"); }
	}

	// Route changes also cover keyboard shortcuts and a collapsed sidebar.
	const path = () => location.hash.startsWith("#/") ? location.hash.slice(1).split("?")[0] : location.pathname;
	let last = path();
	let frame = 0;
	function navigate() {
		const next = path();
		if (next === last) return;
		last = next;
		cancelAnimationFrame(frame);
		if (next.startsWith("/settings")) return;
		frame = requestAnimationFrame(() => {
			for (const el of document.querySelectorAll(timeline)) {
				if (el.closest("[data-side-chat-pane], [inert], [hidden]")) continue;
				const fresh = el.getAnimations().some((a) => a.animationName === "t3-thread-in" && a.currentTime < 40);
				if (!fresh) replay(el);
			}
		});
	}
	window.navigation?.addEventListener("currententrychange", navigate, { signal });
	window.addEventListener("hashchange", navigate, { signal });
	const api = {
		stop() {
			abort.abort();
			cancelAnimationFrame(frame);
			if (window.__t3SwitchMotion === api) delete window.__t3SwitchMotion;
		},
	};
	window.__t3SwitchMotion = api;
})();
