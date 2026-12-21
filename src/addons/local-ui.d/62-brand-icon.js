// Brand corner: restores the riced Mocha app icon in the top-left sidebar header
// (wired to local-app-icon.cjs via self.T3ICON and window.__t3BrandIcon.refresh).
(() => {
	window.__t3BrandIcon?.stop?.();
	const LINK = 'a[aria-label="T3 Code home"]';
	const MARK = "data-t3l-enh";
	let queued = false;

	function applyTo(link) {
		const src = self.T3ICON;
		if (!src) return;
		let img = link.querySelector("img.t3l-brand-icon");
		if (!img) {
			img = document.createElement("img");
			img.className = "t3l-brand-icon";
			img.alt = "";
			img.draggable = false;
			link.prepend(img);
		}
		if (img.getAttribute("src") !== src) img.src = src;
		link.setAttribute(MARK, "on");
	}

	function scan(force) {
		document.querySelectorAll(LINK).forEach((a) => {
			if (force || a.getAttribute(MARK) !== "on") applyTo(a);
		});
	}

	const obs = new MutationObserver((recs) => {
		if (queued) return;
		for (const r of recs) {
			for (const n of r.addedNodes) {
				if (n.nodeType === 1 && (n.matches(LINK) || n.querySelector(LINK))) {
					queued = true;
					requestAnimationFrame(() => {
						queued = false;
						scan(false);
					});
					return;
				}
			}
		}
	});
	obs.observe(document.body, { childList: true, subtree: true });

	const api = {
		refresh: () => scan(true),
		stop: () => {
			obs.disconnect();
			if (window.__t3BrandIcon === api) delete window.__t3BrandIcon;
		},
	};
	window.__t3BrandIcon = api;
	scan(true);
})();
