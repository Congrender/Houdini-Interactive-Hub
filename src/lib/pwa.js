// PWA: đăng ký service worker, nút cài đặt, báo có bản mới, trạng thái offline.
import { useEffect, useState } from "react";

let deferred = null; const subs = new Set(); let waiting = null;
const emit = () => subs.forEach(f => f());
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); deferred = e; emit(); });
  window.addEventListener("appinstalled", () => { deferred = null; emit(); });
  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").then(reg => {
        const watch = w => w && w.addEventListener("statechange", () => { if (w.state === "installed" && navigator.serviceWorker.controller) { waiting = w; emit(); } });
        if (reg.waiting && navigator.serviceWorker.controller) { waiting = reg.waiting; emit(); }
        reg.addEventListener("updatefound", () => watch(reg.installing));
      }).catch(() => {});
      let reloaded = false;
      navigator.serviceWorker.addEventListener("controllerchange", () => { if (!reloaded) { reloaded = true; location.reload(); } });
    });
  }
}
const standalone = () => { try { return matchMedia("(display-mode: standalone)").matches || navigator.standalone === true; } catch (e) { return false; } };
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

export function usePWA() {
  const [, set] = useState(0); const [online, setOnline] = useState(typeof navigator === "undefined" ? true : navigator.onLine);
  useEffect(() => { const f = () => set(x => x + 1); subs.add(f); const on = () => setOnline(true), off = () => setOnline(false); addEventListener("online", on); addEventListener("offline", off); return () => { subs.delete(f); removeEventListener("online", on); removeEventListener("offline", off); }; }, []);
  return {
    canInstall: !!deferred, installed: standalone(), ios: isIOS() && !standalone(), online, update: !!waiting,
    install: async () => { if (!deferred) return; deferred.prompt(); try { await deferred.userChoice; } catch (e) {} deferred = null; emit(); },
    applyUpdate: () => { if (waiting) waiting.postMessage("skipWaiting"); },
  };
}
