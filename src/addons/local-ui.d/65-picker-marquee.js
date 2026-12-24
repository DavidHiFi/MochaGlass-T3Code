// Model / provider picker horizontal auto-scroll (marquee) for overflowing names.
// Triggers on mouse hover (capturing pointerover/mouseover) AND keyboard/Base-UI
// [data-highlighted] changes across every provider in the "Choose model" popup.
// Uses scrollLeft only (zero React DOM mutation, zero CPU when idle) and
// temporarily hides native `title` tooltips on actively scrolling labels so they
// don't cover the scrolling name.
// Off: html[data-t3picker-marquee-off], html[data-t3-still], or prefers-reduced-motion.
(() => {
	window.__t3PickerMarquee?.stop();
	const root = document.documentElement;
	const reduce = matchMedia("(prefers-reduced-motion: reduce)");
	const abort = new AbortController();
	const signal = abort.signal;
	const PICKER_SEL = '[data-slot="popover-popup"][aria-label="Choose model"]';

	let activeEl = null;
	let activeHost = null;
	let savedTitles = [];
	let raf = 0;
	let rafPending = false;
	let lastTick = 0;
	let guard = 0;

	// A hidden or occluded window throttles requestAnimationFrame to a crawl (or
	// stops it), so the marquee would set itself up and then never move. The guard
	// ticks by hand only when rAF has gone quiet; in a visible window rAF runs at
	// full speed and the guard does nothing.
	function schedule() {
		if (rafPending) return;
		rafPending = true;
		raf = requestAnimationFrame((now) => {
			rafPending = false;
			tick(now);
		});
	}

	function getNum(name, fallback) {
		const v = parseFloat(getComputedStyle(root).getPropertyValue(name));
		return Number.isFinite(v) && v > 0 ? v : fallback;
	}

	function restoreTitles() {
		for (const [node, val] of savedTitles) {
			if (node.isConnected) node.setAttribute("title", val);
		}
		savedTitles = [];
	}

	function suppressTitles(host, el) {
		restoreTitles();
		for (const node of [host, el, el?.parentElement]) {
			if (node && node.hasAttribute && node.hasAttribute("title")) {
				savedTitles.push([node, node.getAttribute("title")]);
				node.removeAttribute("title");
			}
		}
	}

	function stopActive() {
		if (raf) {
			cancelAnimationFrame(raf);
			raf = 0;
		}
		rafPending = false;
		if (guard) {
			clearInterval(guard);
			guard = 0;
		}
		restoreTitles();
		if (activeEl) {
			activeEl.scrollLeft = 0;
			activeEl.removeAttribute("data-t3-mq-active");
			activeEl = null;
		}
		activeHost = null;
	}

	function findLabel(host) {
		if (!host) return null;
		if (host.matches?.(".truncate")) return host;
		return host.querySelector('[data-slot="combobox-item-content"] .truncate, .truncate');
	}

	function startMarquee(host) {
		if (reduce.matches || root.hasAttribute("data-t3-still") || root.hasAttribute("data-t3picker-marquee-off")) return;
		const el = findLabel(host);
		if (!el || !el.isConnected) return;
		if (el === activeEl) return;

		stopActive();
		el.setAttribute("data-t3-mq-active", "1");
		const maxScroll = Math.ceil(el.scrollWidth - el.clientWidth);
		if (maxScroll <= 2) {
			el.removeAttribute("data-t3-mq-active");
			return;
		}

		activeEl = el;
		activeHost = host;
		suppressTitles(host, el);

		const speedFwd = getNum("--t3-picker-marquee-speed", 44);
		const speedBack = Math.max(speedFwd * 2.2, 95);
		const pauseEnd = getNum("--t3-picker-marquee-pause", 900);
		const pauseStart = 180;

		let phase = "hold-start";
		let phaseT = performance.now();
		let lastT = phaseT;
		let pos = 0;

		function tick(now) {
			if (!activeEl || !activeEl.isConnected || !activeEl.closest(PICKER_SEL)) {
				stopActive();
				return;
			}
			lastTick = now;
			const dt = Math.min(50, Math.max(0, now - lastT)) / 1000;
			lastT = now;

			if (phase === "hold-start") {
				if (now - phaseT >= pauseStart) {
					phase = "fwd";
					phaseT = now;
				}
			} else if (phase === "fwd") {
				pos += speedFwd * dt;
				if (pos >= maxScroll) {
					pos = maxScroll;
					phase = "hold-end";
					phaseT = now;
				}
				activeEl.scrollLeft = pos;
			} else if (phase === "hold-end") {
				if (now - phaseT >= pauseEnd) {
					phase = "back";
					phaseT = now;
				}
			} else if (phase === "back") {
				pos -= speedBack * dt;
				if (pos <= 0) {
					pos = 0;
					phase = "hold-start";
					phaseT = now;
				}
				activeEl.scrollLeft = pos;
			}
			schedule();
		}
		lastTick = performance.now();
		guard = setInterval(() => {
			if (!activeEl) {
				clearInterval(guard);
				guard = 0;
				return;
			}
			const now = performance.now();
			if (now - lastTick > 300) tick(now);
		}, 150);
		schedule();
	}

	function resolveHost(target) {
		if (!(target instanceof Element)) return null;
		const picker = target.closest(PICKER_SEL);
		if (!picker) return null;
		const opt = target.closest('[role="option"]');
		if (opt && picker.contains(opt)) return opt;
		const trunc = target.closest(".truncate");
		if (trunc && picker.contains(trunc)) return trunc;
		return null;
	}

	function onEnter(ev) {
		const host = resolveHost(ev.target);
		if (!host) return;
		if (host !== activeHost) startMarquee(host);
	}

	function onLeave(ev) {
		if (!activeHost) return;
		const next = ev.relatedTarget;
		if (next instanceof Element && activeHost.contains(next)) return;
		if (activeHost.matches(":hover")) return;
		stopActive();
	}

	// Capture phase ensures Base UI / Radix listeners cannot swallow hover events.
	document.addEventListener("pointerover", onEnter, { capture: true, passive: true, signal });
	document.addEventListener("mouseover", onEnter, { capture: true, passive: true, signal });
	document.addEventListener("pointerout", onLeave, { capture: true, passive: true, signal });
	document.addEventListener("mouseout", onLeave, { capture: true, passive: true, signal });

	// Also track Base UI's [data-highlighted] attribute on picker options (works for
	// both mouse hover and keyboard navigation even if pointer events are intercepted).
	const attrObs = new MutationObserver((recs) => {
		for (const r of recs) {
			const el = r.target;
			if (!(el instanceof Element)) continue;
			if (el.matches(`${PICKER_SEL} [role="option"]`)) {
				if (el.hasAttribute("data-highlighted")) {
					startMarquee(el);
				} else if (el === activeHost && !el.matches(":hover")) {
					stopActive();
				}
			}
		}
	});
	attrObs.observe(document.body, {
		subtree: true,
		attributes: true,
		attributeFilter: ["data-highlighted"],
	});

	const api = {
		start: startMarquee,
		stop() {
			stopActive();
			attrObs.disconnect();
			abort.abort();
			if (window.__t3PickerMarquee === api) delete window.__t3PickerMarquee;
		},
	};
	window.__t3PickerMarquee = api;
})();
