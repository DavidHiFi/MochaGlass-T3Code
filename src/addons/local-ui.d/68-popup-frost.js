// Frost the pixels T3 already paints. Chromium can skip backdrop-filter on
// this acrylic window, so filter the scene behind each portal instead.
(() => {
	window.__t3PopupFrost?.stop();
	const scene = document.getElementById("root");
	if (!scene || localStorage.getItem("t3local.popupFrost") === "0") return;

	const modalSelector = ':is([data-slot="dialog-popup"], [data-slot="media-dialog-popup"], [data-slot="alert-dialog-popup"], [data-slot="command-dialog-popup"]):not([data-ending-style], [data-closed], [hidden])';
	const modelSelector = '[data-slot="popover-popup"][aria-label="Choose model"]:not([data-ending-style], [data-closed], [hidden])';
	const pickerSelector = ':is([data-slot="combobox-popup"], [data-slot="autocomplete-popup"], [data-slot="select-popup"][data-open], [data-slot="menu-popup"], [data-slot="context-menu-popup"]):not([data-ending-style], [data-closed], [hidden])';
	const svgNamespace = "http://www.w3.org/2000/svg";
	const filterId = "t3-picker-scene-frost";
	let picker = null;
	let svg = null;
	let mask = null;
	let rounding = null;
	let paintQueued = 0;

	function svgElement(name, props, parent) {
		const node = document.createElementNS(svgNamespace, name);
		for (const [key, value] of Object.entries(props)) node.setAttribute(key, value);
		parent.append(node);
		return node;
	}

	function paintPicker() {
		if (!picker) return;
		const box = picker.getBoundingClientRect();
		const viewport = scene.getBoundingClientRect();
		const { left, top, width: w, height: h } = box;
		if (!w || !h) {
			picker.removeAttribute("data-t3-scene-pop");
			delete scene.dataset.t3SceneFrost;
			tagEscapees();
			return;
		}
		// Runs on every paint, before the bounds shortcut: the pop-up can sit
		// still while the chat scrolls an embedded layer behind it.
		tagEscapees();
		const style = getComputedStyle(picker);
		const radius = Math.min(w / 2, h / 2, parseFloat(style.borderTopLeftRadius) || 0);
		const inset = Math.min(w / 4, h / 4, (parseFloat(style.borderLeftWidth) || 0) / 2);
		const x = left - viewport.left;
		const y = top - viewport.top;
		const bounds = [x, y, w, h, radius, inset].join(",");
		if (mask.getAttribute("data-bounds") === bounds && picker.hasAttribute("data-t3-scene-pop")) return;
		mask.setAttribute("data-bounds", bounds);
		// Three standard deviations of source pixels around the visible lens.
		const blur = svg.querySelector("feGaussianBlur");
		const pad = 3 * Number(blur.getAttribute("stdDeviation"));
		blur.setAttribute("x", x - pad);
		blur.setAttribute("y", y - pad);
		blur.setAttribute("width", w + 2 * pad);
		blur.setAttribute("height", h + 2 * pad);
		// Keep the cut between sharp and blurred pixels under the 2px rim.
		// Round a solid alpha mask locally, with no image decoding or fragment lookup.
		rounding.setAttribute("stdDeviation", radius * 0.6);
		const region = { x: x + inset, y: y + inset, width: w - 2 * inset, height: h - 2 * inset };
		for (const [key, value] of Object.entries(region)) {
			mask.setAttribute(key, value);
			rounding.setAttribute(key, value);
		}
		if (scene.dataset.t3SceneFrost !== "picker") scene.dataset.t3SceneFrost = "picker";
		// Leave the safety fill in place if the theme failed to attach the filter.
		if (!picker.hasAttribute("data-t3-scene-pop") && getComputedStyle(scene).filter.includes(filterId)) {
			picker.setAttribute("data-t3-scene-pop", "");
		}
	}

	// Paint-contained surfaces (the thread's virtualised rows carry inline
	// "contain: layout style paint") draw on their own GPU layer and skip the
	// scene filter on #root, so their content stays sharp through the open
	// pop-up's glass. Tag the ones the pop-up or modal actually covers; CSS
	// drops their containment for that moment so the scene frost blurs them
	// exactly like every other content. Outside the pop-up the mask keeps
	// them sharp, so no clipping is needed.
	// The containment test reads the element's own declarations: once the tag
	// lifts a row's containment, its computed contain reads "none", so the
	// computed style alone would flip the tag off and on forever.
	function ownContainment(el) {
		if (el.hasAttribute("data-t3-frost-layer")) return true;
		const style = el.getAttribute("style") || "";
		if (/\bcontain\s*:/i.test(style) || /content-visibility/i.test(style)) return true;
		const cs = getComputedStyle(el);
		return /paint|content|strict/.test(cs.contain) || cs.contentVisibility !== "visible";
	}

	function tagEscapees() {
		const frost = scene.dataset.t3SceneFrost || "";
		const tagged = [...scene.querySelectorAll("[data-t3-frost-layer]")];
		if (!frost) {
			for (const el of tagged) el.removeAttribute("data-t3-frost-layer");
			return;
		}
		const box = frost === "picker" && picker ? picker.getBoundingClientRect() : null;
		const seen = new Set();
		for (const el of scene.querySelectorAll("[style*='contain'], [style*='content-visibility'], [data-t3-frost-layer]")) {
			if (!ownContainment(el)) continue;
			let hit = true;
			if (box) {
				const r = el.getBoundingClientRect();
				hit = r.left < box.right && r.right > box.left && r.top < box.bottom && r.bottom > box.top;
			}
			seen.add(el);
			if (hit) el.setAttribute("data-t3-frost-layer", "");
			else el.removeAttribute("data-t3-frost-layer");
		}
		for (const el of tagged) {
			if (!seen.has(el)) el.removeAttribute("data-t3-frost-layer");
		}
	}

	function queuePickerPaint() {
		if (!paintQueued) paintQueued = requestAnimationFrame(() => {
			paintQueued = 0;
			paintPicker();
		});
	}

	const size = new ResizeObserver(paintPicker);
	// Floating UI can reposition the portal without resizing the popup.
	const position = new MutationObserver(paintPicker);

	function setPicker(next) {
		if (picker === next) return;
		size.disconnect();
		position.disconnect();
		cancelAnimationFrame(paintQueued);
		paintQueued = 0;
		window.removeEventListener("resize", queuePickerPaint);
		window.removeEventListener("scroll", queuePickerPaint, true);
		picker?.removeAttribute("data-t3-scene-pop");
		picker = next;
		if (!picker) {
			svg?.remove();
			svg = mask = rounding = null;
			return;
		}

		if (!svg) {
			svg = document.createElementNS(svgNamespace, "svg");
			svg.setAttribute("aria-hidden", "true");
			svg.style.cssText = "position:absolute;width:0;height:0;pointer-events:none";
			const defs = svgElement("defs", {}, svg);
			const filter = svgElement("filter", {
				id: filterId, x: 0, y: 0, width: "100%", height: "100%",
				primitiveUnits: "userSpaceOnUse", "color-interpolation-filters": "sRGB",
			}, svg);
			svgElement("feGaussianBlur", { in: "SourceGraphic", stdDeviation: 17, result: "frost" }, filter);
			mask = svgElement("feFlood", { result: "bounds" }, filter);
			rounding = svgElement("feGaussianBlur", { in: "bounds", edgeMode: "none", result: "rounded" }, filter);
			const alpha = svgElement("feComponentTransfer", { in: "rounded", result: "window" }, filter);
			svgElement("feFuncA", { type: "linear", slope: 20, intercept: -9.5 }, alpha);
			svgElement("feComposite", { in: "SourceGraphic", in2: "window", operator: "out", result: "sharp" }, filter);
			svgElement("feComposite", { in: "frost", in2: "window", operator: "in", result: "inside" }, filter);
			svgElement("feComposite", { in: "sharp", in2: "inside", operator: "arithmetic", k2: 1, k3: 1 }, filter);
			document.body.append(svg);
		}
		paintPicker();
		size.observe(picker);
		for (let node = picker; node && node !== document.body; node = node.parentElement) {
			position.observe(node, { attributes: true, attributeFilter: ["style", "data-side", "data-align"] });
		}
		window.addEventListener("resize", queuePickerPaint, { passive: true });
		window.addEventListener("scroll", queuePickerPaint, { capture: true, passive: true });
	}

	function update() {
		const canFrost = !document.documentElement.matches("[data-t3glass-off], [data-t3local-extendedglass-off]");
		const modal = canFrost && activePortal(modalSelector);
		const nextPicker = canFrost && !modal
			? activePortal(modelSelector) ?? activePortal(pickerSelector) ?? null
			: null;
		setPicker(nextPicker);
		document.body.toggleAttribute("data-t3-scene-modal", canFrost && !!modal);
		if (canFrost && modal) scene.dataset.t3SceneFrost = "modal";
		else if (!nextPicker) delete scene.dataset.t3SceneFrost;
		tagEscapees();
	}

	function activePortal(selector) {
		// Search only portal hosts, never the conversation, on row changes.
		for (const host of hosts) {
			for (const el of host.querySelectorAll(selector)) {
				if (!el.closest("[hidden]") && el.getClientRects().length) return el;
			}
		}
	}

	// Base UI renders these portals alongside #root. Ignore chat mutations.
	const portals = new MutationObserver(update);
	const portalHosts = new MutationObserver(observePortals);
	const hosts = [];
	function observePortals() {
		portals.disconnect();
		hosts.length = 0;
		for (const host of document.body.children) {
			if (host === scene || host.tagName !== "DIV") continue;
			hosts.unshift(host);
			portals.observe(host, {
				childList: true, subtree: true, attributes: true,
				attributeFilter: ["data-ending-style", "data-open", "data-closed", "hidden"],
			});
		}
		update();
	}

	window.__t3PopupFrost = {
		maskType: "rounded-flood",
		version: "5-escapee-stable",
		stop() {
			portalHosts.disconnect();
			portals.disconnect();
			setPicker(null);
			document.body.removeAttribute("data-t3-scene-modal");
			delete scene.dataset.t3SceneFrost;
			tagEscapees();
		},
	};
	portalHosts.observe(document.body, { childList: true });
	observePortals();
})();
