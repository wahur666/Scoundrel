/**
 * Install-as-app and offline status, for the Options dialog.
 * Import early (main.ts): browsers fire `beforeinstallprompt` once, soon after load.
 */

interface InstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

let deferred: InstallPromptEvent | null = null;
let installedNow = false;

window.addEventListener("beforeinstallprompt", (e) => {
  // Keep the browser's own mini-bar away; the Options dialog offers the install instead.
  e.preventDefault();
  deferred = e as InstallPromptEvent;
});
window.addEventListener("appinstalled", () => {
  installedNow = true;
  deferred = null;
});

export type InstallState = "installed" | "justInstalled" | "available" | "ios" | "insecure" | "unavailable";

function isStandalone(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

function isIos(): boolean {
  return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

export function installState(): InstallState {
  if (isStandalone()) return "installed";
  if (installedNow) return "justInstalled";
  if (deferred) return "available";
  if (!window.isSecureContext) return "insecure";
  // iOS Safari has no install prompt; it is done by hand from the Share menu.
  if (isIos()) return "ios";
  return "unavailable";
}

/** Show the browser's install prompt. Resolves true if the player accepted. */
export async function install(): Promise<boolean> {
  const e = deferred;
  if (!e) return false;
  deferred = null; // a prompt event can only be used once
  await e.prompt();
  const { outcome } = await e.userChoice;
  if (outcome === "accepted") installedNow = true;
  return outcome === "accepted";
}

export type OfflineState =
  | { kind: "ready"; files: number }
  | { kind: "saving" }
  | { kind: "none" }
  | { kind: "insecure" }
  | { kind: "unsupported" };

/** Whether the service worker has saved the game on this device so it runs without a connection. */
export async function offlineState(): Promise<OfflineState> {
  if (!("serviceWorker" in navigator) || !("caches" in window)) return { kind: "unsupported" };
  if (!window.isSecureContext) return { kind: "insecure" };
  const reg = await navigator.serviceWorker.getRegistration();
  if (!reg) return { kind: "none" };
  if (!reg.active) return { kind: "saving" };
  // Workbox keeps the precached game in a cache named "workbox-precache-v2-<scope>".
  const name = (await caches.keys()).find((k) => k.includes("precache"));
  if (!name) return { kind: "saving" };
  const files = (await (await caches.open(name)).keys()).length;
  return files > 0 ? { kind: "ready", files } : { kind: "saving" };
}
