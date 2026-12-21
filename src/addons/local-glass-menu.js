// Riced Catppuccin Mocha context menus for T3 Code (2026-12-15).
// Loaded by ~/.t3/local-main.cjs on every window load when local-patches.json has "glassMenus": true.
// Intercepts Electron's native Menu.prototype.popup and renders a solid Mocha menu with 2px edges,
// blue-to-mauve hover borders (no grey wash), FiraCode Nerd Font, safe-triangle submenus, and
// configurable open/close animations (fadeSlide / fade / pop / slide).
// Settings (localStorage, reset via window.__t3GlassMenu.resetSettings()):
//   t3rice.menuAnimEnabled  "true" | "false" (default "true")
//   t3rice.menuAnimStyle    "fadeSlide" | "fade" | "pop" | "slide" (default "fadeSlide")
//   t3rice.menuAnimSpeed    "veryQuick" | "quick" | "normal" | "relaxed" | "slow" (default "normal")
(() => {
	if (window.__t3GlassMenu && typeof window.__t3GlassMenu.close === "function") {
		try {
			window.__t3GlassMenu.close();
		} catch {}
	}

	const SPEEDS = { veryQuick: 0.5, quick: 0.75, normal: 1, relaxed: 1.5, slow: 2 };
	const STYLES = new Set(["fadeSlide", "fade", "pop", "slide"]);

	const readSettings = () => {
		let enabled = true;
		let style = "fadeSlide";
		let speed = "normal";
		try {
			const e = localStorage.getItem("t3rice.menuAnimEnabled");
			if (e === "false" || e === "0") enabled = false;
			const st = localStorage.getItem("t3rice.menuAnimStyle");
			if (st && STYLES.has(st)) style = st;
			const sp = localStorage.getItem("t3rice.menuAnimSpeed");
			if (sp && Object.prototype.hasOwnProperty.call(SPEEDS, sp)) speed = sp;
		} catch {}
		if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
			enabled = false;
		}
		return { enabled, style, speed, scale: SPEEDS[speed] || 1 };
	};

	const resetSettings = () => {
		try {
			localStorage.removeItem("t3rice.menuAnimEnabled");
			localStorage.removeItem("t3rice.menuAnimStyle");
			localStorage.removeItem("t3rice.menuAnimSpeed");
		} catch {}
	};

	const css = `
.t3gm {
	position: fixed;
	z-index: 10050;
	min-width: 13.5rem;
	max-width: 24rem;
	padding: 5px;
	border-radius: var(--rice-r-card, 16px);
	background-color: var(--rice-float, #181825);
	background-clip: padding-box;
	border: var(--rice-edge-w, 2px) solid var(--rice-edge, #45475a);
	color: var(--m-text, #cdd6f4);
	font: 500 13px/18px var(--rice-font, "FiraCode Nerd Font", sans-serif);
	outline: none;
	box-shadow: var(--rice-shadow, 0 12px 32px -10px rgb(17 17 27 / 0.75));
	user-select: none;
	max-height: calc(100vh - 16px);
	overflow-y: auto;
	overflow-x: hidden;
	will-change: opacity, transform;
}
.t3gm[data-anim="fadeSlide"] {
	opacity: 0;
	transform: translateY(var(--t3gm-slide, -8px));
	transition: opacity var(--t3gm-dur, 160ms) var(--t3gm-ease, cubic-bezier(0.2, 0.9, 0.3, 1)),
		transform var(--t3gm-dur, 160ms) var(--t3gm-ease, cubic-bezier(0.2, 0.9, 0.3, 1));
}
.t3gm[data-anim="fade"] {
	opacity: 0;
	transform: none;
	transition: opacity var(--t3gm-dur, 160ms) var(--t3gm-ease, ease-out);
}
.t3gm[data-anim="pop"] {
	opacity: 0;
	transform: scale(0.94);
	transition: opacity var(--t3gm-dur, 160ms) var(--t3gm-ease, cubic-bezier(0.2, 0.9, 0.3, 1)),
		transform var(--t3gm-dur, 160ms) var(--t3gm-ease, cubic-bezier(0.2, 0.9, 0.3, 1));
}
.t3gm[data-anim="slide"] {
	opacity: 1;
	transform: translateY(var(--t3gm-slide, -10px));
	transition: transform var(--t3gm-dur, 160ms) var(--t3gm-ease, cubic-bezier(0.2, 0.9, 0.3, 1));
}
.t3gm[data-anim="none"] {
	opacity: 1;
	transform: none;
	transition: none;
}
.t3gm[data-open="true"] {
	opacity: 1;
	transform: none;
}
.t3gm[data-closing="true"] {
	pointer-events: none;
}
.t3gm-item {
	display: flex;
	align-items: center;
	gap: 8px;
	min-height: 30px;
	padding: 4px 10px;
	margin: 1px 0;
	border-radius: var(--rice-r-item, 12px);
	border: var(--rice-edge-w, 2px) solid transparent;
	background: transparent;
	background-clip: padding-box;
	color: var(--m-text, #cdd6f4);
	cursor: default;
	white-space: nowrap;
	transition: border-color 140ms ease-out, background 140ms ease-out, color 140ms ease-out;
}
.t3gm-item[data-active] {
	background:
		linear-gradient(var(--rice-float, #181825), var(--rice-float, #181825)) padding-box,
		var(--rice-grad, linear-gradient(90deg, #89b4fa, #cba6f7)) border-box;
	border-color: transparent;
	color: var(--m-text, #cdd6f4);
}
.t3gm-item[data-active]:active {
	background:
		linear-gradient(var(--rice-float, #181825), var(--rice-float, #181825)) padding-box,
		linear-gradient(var(--m-mauve, #cba6f7), var(--m-mauve, #cba6f7)) border-box;
}
.t3gm-item[aria-disabled="true"] {
	opacity: 0.42;
	pointer-events: none;
}
.t3gm-item[data-destructive] {
	color: var(--m-red, #f38ba8);
}
.t3gm-item[data-destructive][data-active] {
	background:
		linear-gradient(var(--rice-float, #181825), var(--rice-float, #181825)) padding-box,
		linear-gradient(90deg, var(--m-red, #f38ba8), #eba0ac) border-box;
	border-color: transparent;
	color: var(--m-red, #f38ba8);
}
.t3gm-label {
	flex: 1;
	overflow: hidden;
	text-overflow: ellipsis;
}
.t3gm-check {
	width: 14px;
	display: flex;
	justify-content: center;
	flex: none;
	color: var(--m-lavender, #b4befe);
}
.t3gm-hint {
	color: var(--m-overlay1, #7f849c);
	font-size: 11.5px;
	margin-left: 16px;
}
.t3gm-item[data-active] .t3gm-hint {
	color: var(--m-subtext0, #a6adc8);
}
.t3gm-chev {
	width: 14px;
	height: 14px;
	flex: none;
	color: var(--m-subtext0, #a6adc8);
	margin-right: -3px;
	transition: color 140ms ease-out;
}
.t3gm-item[data-active] .t3gm-chev,
.t3gm-item[aria-expanded="true"] .t3gm-chev {
	color: var(--m-blue, #89b4fa);
}
.t3gm-sep {
	height: 1px;
	margin: 5px 8px;
	background: var(--m-surface0, #313244);
}
@media (prefers-reduced-motion: reduce) {
	.t3gm,
	.t3gm-item,
	.t3gm-chev {
		transition: none !important;
		transform: none !important;
	}
}`;

	let styleEl = document.getElementById("t3gm-style");
	if (!styleEl) {
		styleEl = document.createElement("style");
		styleEl.id = "t3gm-style";
		document.head.appendChild(styleEl);
	}
	styleEl.textContent = css;

	const svg = (d) =>
		`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
	const CHECK = svg('<path d="M20 6 9 17l-5-5"/>');
	const CHEV = svg('<path d="m9 18 6-6-6-6"/>');

	let last = { x: 80, y: 80 };
	const track = (e) => {
		last = { x: e.clientX, y: e.clientY };
	};
	if (window.__t3GlassMenuTrack) {
		window.removeEventListener("contextmenu", window.__t3GlassMenuTrack, true);
	}
	window.addEventListener("contextmenu", track, true);
	window.__t3GlassMenuTrack = track;

	const ptInTriangle = (p, a, b, c) => {
		const sign = (p1, p2, p3) => (p1.x - p3.x) * (p2.y - p3.y) - (p2.x - p3.x) * (p1.y - p3.y);
		const d1 = sign(p, a, b);
		const d2 = sign(p, b, c);
		const d3 = sign(p, c, a);
		const hasNeg = d1 < 0 || d2 < 0 || d3 < 0;
		const hasPos = d1 > 0 || d2 > 0 || d3 > 0;
		return !(hasNeg && hasPos);
	};

	let session = null;

	function show(items, pos) {
		if (session) session.finish(null, true);
		const cfg = readSettings();
		const openMs = Math.round(160 * cfg.scale);
		const closeMs = Math.round(120 * cfg.scale);

		return new Promise((resolve) => {
			const levels = []; // { el, items, rows, active, parentRow }
			const returnFocus = document.activeElement;
			let hoverTimer = 0;
			let closeSubTimer = 0;
			let prevPtr = null;
			let done = false;

			const animateRemove = (el, immediate) => {
				if (!el || !el.isConnected) return;
				if (immediate || !cfg.enabled) {
					el.remove();
					return;
				}
				el.style.setProperty("--t3gm-dur", `${closeMs}ms`);
				el.style.setProperty("--t3gm-ease", "ease-in");
				el.setAttribute("data-closing", "true");
				el.removeAttribute("data-open");
				setTimeout(() => {
					if (el.isConnected) el.remove();
				}, closeMs + 30);
			};

			const finish = (result, immediate = false) => {
				if (done) return;
				done = true;
				clearTimeout(hoverTimer);
				clearTimeout(closeSubTimer);
				document.removeEventListener("keydown", onKey, true);
				document.removeEventListener("pointerdown", onDown, true);
				document.removeEventListener("pointermove", onMove, true);
				window.removeEventListener("blur", onBlur);
				window.removeEventListener("resize", onBlur);
				const hadFocus = levels.some((level) => level.el.contains(document.activeElement));
				for (const level of levels) animateRemove(level.el, immediate);
				if (session && session.finish === finish) session = null;
				if (hadFocus && returnFocus && returnFocus.isConnected && typeof returnFocus.focus === "function") {
					returnFocus.focus({ preventScroll: true });
				}
				resolve(result);
			};
			session = { finish };

			const closeFrom = (depth, immediate = false) => {
				while (levels.length > depth) {
					const level = levels.pop();
					animateRemove(level.el, immediate);
					if (level.parentRow) level.parentRow.removeAttribute("aria-expanded");
				}
			};

			const setActive = (depth, index) => {
				const level = levels[depth];
				if (!level) return;
				level.rows.forEach((row, i) => (i === index ? row.setAttribute("data-active", "") : row.removeAttribute("data-active")));
				level.active = index;
				if (index >= 0 && level.rows[index]) level.rows[index].scrollIntoView({ block: "nearest" });
			};

			const pathTo = (depth, index) => {
				const path = [];
				for (let d = 0; d < depth; d++) path.push(levels[d].items[levels[d].active].i);
				path.push(levels[depth].items[index].i);
				return path;
			};

			const place = (el, x, y, anchor) => {
				const r = el.getBoundingClientRect();
				const vw = window.innerWidth;
				const vh = window.innerHeight;
				const pad = 8;
				let left = x;
				let top = y;
				let flippedY = false;
				if (anchor) {
					left = anchor.right + 4;
					top = anchor.top - 5;
					if (left + r.width > vw - pad) left = Math.max(pad, anchor.left - r.width - 4);
				} else if (left + r.width > vw - pad) {
					left = Math.max(pad, x - r.width);
				}
				if (top + r.height > vh - pad) {
					top = anchor ? Math.max(pad, vh - r.height - pad) : Math.max(pad, y - r.height);
					flippedY = !anchor;
				}
				el.style.left = `${Math.round(Math.max(pad, left))}px`;
				el.style.top = `${Math.round(Math.max(pad, top))}px`;
				el.style.transformOrigin = `${left < x ? "right" : "left"} ${flippedY ? "bottom" : "top"}`;
				el.style.setProperty("--t3gm-slide", flippedY ? "8px" : "-8px");
			};

			const isMovingTowardSubmenu = (depth, curPtr) => {
				const child = levels[depth + 1];
				if (!child || !prevPtr || !curPtr) return false;
				const rect = child.el.getBoundingClientRect();
				const isRight = rect.left >= levels[depth].el.getBoundingClientRect().left;
				const edgeX = isRight ? rect.left : rect.right;
				const topCorner = { x: edgeX, y: rect.top - 12 };
				const botCorner = { x: edgeX, y: rect.bottom + 12 };
				return ptInTriangle(curPtr, prevPtr, topCorner, botCorner);
			};

			const onMove = (e) => {
				prevPtr = { x: e.clientX, y: e.clientY };
			};

			const openLevel = (list, x, y, parentRow) => {
				const depth = levels.length;
				const el = document.createElement("div");
				el.className = "t3gm";
				el.setAttribute("role", "menu");
				el.setAttribute("data-t3-rice-menu", "true");
				el.setAttribute("data-anim", cfg.enabled ? cfg.style : "none");
				el.style.setProperty("--t3gm-dur", `${openMs}ms`);
				el.style.setProperty("--t3gm-ease", "cubic-bezier(0.2, 0.9, 0.3, 1)");
				el.tabIndex = -1;

				const hasChecks = list.some((item) => typeof item.checked === "boolean");
				const rows = [];
				const usable = [];

				for (const item of list) {
					if (item.sep) {
						if (el.lastElementChild && !el.lastElementChild.classList.contains("t3gm-sep")) {
							const sep = document.createElement("div");
							sep.className = "t3gm-sep";
							sep.setAttribute("role", "separator");
							el.appendChild(sep);
						}
						continue;
					}
					const row = document.createElement("div");
					row.className = "t3gm-item";
					row.setAttribute("role", typeof item.checked === "boolean" ? "menuitemcheckbox" : "menuitem");
					if (typeof item.checked === "boolean") row.setAttribute("aria-checked", String(item.checked));
					if (!item.enabled) row.setAttribute("aria-disabled", "true");
					if (item.destructive) row.setAttribute("data-destructive", "");
					if (item.children) row.setAttribute("aria-haspopup", "menu");
					if (hasChecks) {
						row.insertAdjacentHTML(
							"beforeend",
							`<span class="t3gm-check">${item.checked ? CHECK.replace("<svg", '<svg width="14" height="14"') : ""}</span>`,
						);
					}
					const label = document.createElement("span");
					label.className = "t3gm-label";
					label.textContent = item.label;
					row.appendChild(label);
					if (item.hint) {
						const hint = document.createElement("span");
						hint.className = "t3gm-hint";
						hint.textContent = item.hint;
						row.appendChild(hint);
					}
					if (item.children) row.insertAdjacentHTML("beforeend", CHEV.replace("<svg", '<svg class="t3gm-chev"'));

					const index = rows.length;
					row.addEventListener("pointerenter", (e) => {
						if (done) return;
						clearTimeout(hoverTimer);
						clearTimeout(closeSubTimer);
						const cur = { x: e.clientX, y: e.clientY };
						const switchToRow = () => {
							if (done) return;
							closeFrom(depth + 1);
							setActive(depth, item.enabled ? index : -1);
							if (item.children && item.enabled) {
								hoverTimer = setTimeout(() => openChild(depth, index), 120);
							}
						};
						if (levels.length > depth + 1 && isMovingTowardSubmenu(depth, cur)) {
							closeSubTimer = setTimeout(switchToRow, 150);
						} else {
							switchToRow();
						}
					});
					row.addEventListener("click", (e) => {
						e.preventDefault();
						activate(depth, index);
					});
					rows.push(row);
					usable.push(item);
					el.appendChild(row);
				}

				if (el.lastElementChild && el.lastElementChild.classList.contains("t3gm-sep")) {
					el.lastElementChild.remove();
				}
				el.addEventListener("contextmenu", (e) => e.preventDefault());
				el.addEventListener("pointerenter", () => clearTimeout(closeSubTimer));
				document.body.appendChild(el);
				levels.push({ el, items: usable, rows, active: -1, parentRow });
				place(el, x, y, parentRow ? parentRow.getBoundingClientRect() : null);
				if (cfg.enabled) {
					requestAnimationFrame(() => el.setAttribute("data-open", "true"));
				} else {
					el.setAttribute("data-open", "true");
				}
				if (depth === 0) el.focus({ preventScroll: true });
				return depth;
			};

			const openChild = (depth, index) => {
				const level = levels[depth];
				const item = level && level.items[index];
				if (!item || !item.children || done) return;
				closeFrom(depth + 1);
				level.rows[index].setAttribute("aria-expanded", "true");
				openLevel(item.children, 0, 0, level.rows[index]);
			};

			const activate = (depth, index) => {
				const item = levels[depth] && levels[depth].items[index];
				if (!item || !item.enabled) return;
				if (item.children) {
					openChild(depth, index);
					setActive(depth + 1, firstEnabled(depth + 1, 1, -1));
					return;
				}
				finish(pathTo(depth, index));
			};

			const firstEnabled = (depth, step, from) => {
				const level = levels[depth];
				if (!level) return -1;
				const n = level.items.length;
				for (let k = 1; k <= n; k++) {
					const i = (((from + step * k) % n) + n) % n;
					if (level.items[i].enabled) return i;
				}
				return -1;
			};

			const onKey = (e) => {
				const depth = levels.length - 1;
				const level = levels[depth];
				const stop = () => {
					e.preventDefault();
					e.stopPropagation();
				};
				if (e.key === "Escape") {
					stop();
					if (depth > 0) closeFrom(depth);
					else finish(null);
				} else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
					stop();
					setActive(
						depth,
						firstEnabled(depth, e.key === "ArrowDown" ? 1 : -1, level.active < 0 && e.key === "ArrowUp" ? 0 : level.active),
					);
				} else if (e.key === "Home" || e.key === "End") {
					stop();
					setActive(depth, firstEnabled(depth, e.key === "Home" ? 1 : -1, e.key === "Home" ? -1 : 0));
				} else if (e.key === "ArrowRight") {
					stop();
					if (level.active >= 0 && level.items[level.active].children) activate(depth, level.active);
				} else if (e.key === "ArrowLeft") {
					stop();
					if (depth > 0) closeFrom(depth);
				} else if (e.key === "Enter" || e.key === " ") {
					stop();
					if (level.active >= 0) activate(depth, level.active);
				} else if (e.key === "Tab") {
					stop();
				}
			};

			const onDown = (e) => {
				if (!levels.some((level) => level.el.contains(e.target))) finish(null);
			};
			const onBlur = () => finish(null);

			const at = pos && typeof pos.x === "number" ? pos : last;
			openLevel(items, at.x, at.y, null);
			document.addEventListener("keydown", onKey, true);
			document.addEventListener("pointerdown", onDown, true);
			document.addEventListener("pointermove", onMove, true);
			window.addEventListener("blur", onBlur);
			window.addEventListener("resize", onBlur);
		});
	}

	window.__t3GlassMenu = {
		show,
		close: () => session && session.finish(null),
		readSettings,
		resetSettings,
		version: "rice-2026-12-15",
	};
})();
