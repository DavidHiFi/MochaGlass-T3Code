// Belt layer for the toast patch (2026-12-14): T3 sets requireInteraction=true
// for completion notifications on Windows, which makes Windows show a reminder
// toast that stays until Close is clicked. Force it false and close after 6s.
// The durable fix is the `toast` patch in
// scripts\2026-10-18-t3-asar-unified-patcher.ps1; this layer covers upgrades
// where that patch's shape match goes UNKNOWN. Loaded by local-main.cjs
// (local-ui.d layer JS) on every main-window load.
(() => {
  if (window.__t3NotifFix) return;
  window.__t3NotifFix = { ok: false, error: null };
  const Native = window.Notification;
  if (typeof Native !== "function") {
    window.__t3NotifFix.error = "no native Notification";
    return;
  }
  function Patched(title, options) {
    const opts = options ? { ...options, requireInteraction: false } : { requireInteraction: false };
    const n = new Native(title, opts);
    try {
      setTimeout(() => {
        try { n.close(); } catch {}
      }, 6000);
    } catch {}
    return n;
  }
  try {
    Object.defineProperty(Patched, "permission", { get: () => Native.permission, configurable: true });
  } catch { Patched.permission = Native.permission; }
  if (typeof Native.requestPermission === "function") {
    Patched.requestPermission = (...args) => Native.requestPermission(...args);
  }
  if ("maxActions" in Native) Patched.maxActions = Native.maxActions;
  try {
    Object.defineProperty(window, "Notification", { value: Patched, configurable: true, writable: true });
    window.__t3NotifFix.ok = window.Notification === Patched;
  } catch (error) {
    window.__t3NotifFix.error = String((error && error.message) || error);
  }
})();
