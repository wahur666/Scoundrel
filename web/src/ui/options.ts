import { parseSeed } from "../game/gameState";
import { OfflineState, install, installState, offlineState } from "./pwa";
import { Lang, lang, onLangChange, setLang, t } from "../i18n";

export interface Options {
  /** Deal the next room automatically once only one card is left. */
  autoDeal: boolean;
  /** Fixed seed for every new game; empty means a random deal each time. */
  seed: string;
  /** Easy mode: every potion heals, not only the first one in a room. Applies from the next game. */
  easy: boolean;
}

export interface OptionsResult {
  options: Options;
  /** Start a new game straight away (with the new seed). */
  restart: boolean;
}

const KEY = "scoundrel.options";
const DEFAULTS: Options = { autoDeal: true, seed: "", easy: false };

export function loadOptions(): Options {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const o = JSON.parse(raw) as Partial<Options>;
      return {
        autoDeal: typeof o.autoDeal === "boolean" ? o.autoDeal : DEFAULTS.autoDeal,
        seed: typeof o.seed === "string" ? o.seed : DEFAULTS.seed,
        easy: typeof o.easy === "boolean" ? o.easy : DEFAULTS.easy,
      };
    }
  } catch {
    // Storage blocked or corrupt: fall back to defaults.
  }
  return { ...DEFAULTS };
}

export function saveOptions(options: Options): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(options));
  } catch {
    // Not persisted; the options still apply for this session.
  }
}

/** The seed to use for the next game, or undefined for a random one. */
export function nextSeed(options: Options): number | undefined {
  return parseSeed(options.seed) ?? undefined;
}

/** Open the Options dialog (markup in index.html). Resolves null when cancelled. */
export function openOptions(current: Options, currentSeed: string): Promise<OptionsResult | null> {
  const dialog = document.getElementById("options") as HTMLDialogElement;
  const form = dialog.querySelector("form")!;
  const autoDeal = form.elements.namedItem("autoDeal") as HTMLInputElement;
  const seed = form.elements.namedItem("seed") as HTMLInputElement;
  const easy = form.elements.namedItem("easy") as HTMLInputElement;
  const language = form.elements.namedItem("lang") as HTMLSelectElement;
  // The language switches straight away (and stays, even on Cancel) so the dialog itself is readable.
  language.value = lang();
  language.onchange = () => setLang(language.value as Lang);
  const useCurrent = dialog.querySelector<HTMLButtonElement>("[data-use-current]")!;
  const currentLabel = dialog.querySelector<HTMLElement>("[data-current-seed]")!;

  void renderApp(dialog);
  const offLang = onLangChange(() => void renderApp(dialog));
  autoDeal.checked = current.autoDeal;
  easy.checked = current.easy;
  seed.value = current.seed;
  currentLabel.textContent = currentSeed;
  // Enter in the seed box saves (the form's first button is Cancel).
  seed.onkeydown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      dialog.close("save");
    }
  };
  useCurrent.onclick = () => {
    seed.value = currentSeed;
    seed.focus();
  };

  return new Promise((resolve) => {
    dialog.onclose = () => {
      offLang();
      const action = dialog.returnValue;
      if (action !== "save" && action !== "restart") return resolve(null);
      resolve({ options: { autoDeal: autoDeal.checked, seed: seed.value.trim(), easy: easy.checked }, restart: action === "restart" });
    };
    dialog.returnValue = "";
    dialog.showModal();
  });
}

const INSTALL_TEXT = {
  installed: "install.installed",
  justInstalled: "install.justInstalled",
  available: "install.available",
  ios: "install.ios",
  insecure: "install.insecure",
  unavailable: "install.unavailable",
} as const;

function offlineText(s: OfflineState, online: boolean): { text: string; tone: "ok" | "warn" | "" } {
  switch (s.kind) {
    case "ready":
      return { text: t(online ? "offline.ready" : "offline.readyNowOffline", { n: s.files }), tone: "ok" };
    case "saving":
      return { text: t("offline.saving"), tone: "warn" };
    case "none":
      return { text: t(online ? "offline.noneOnline" : "offline.none"), tone: "warn" };
    case "insecure":
      return { text: t("offline.insecure"), tone: "warn" };
    case "unsupported":
      return { text: t("offline.unsupported"), tone: "" };
  }
}

/** Fill the App row: install button/state and whether the game works offline. */
async function renderApp(dialog: HTMLDialogElement): Promise<void> {
  const button = dialog.querySelector<HTMLButtonElement>("[data-install]")!;
  const status = dialog.querySelector<HTMLElement>("[data-install-status]")!;
  const offline = dialog.querySelector<HTMLElement>("[data-offline-status]")!;
  const offlineLabel = dialog.querySelector<HTMLElement>("[data-offline-text]")!;

  const showInstall = () => {
    const state = installState();
    button.hidden = state !== "available";
    status.textContent = t(INSTALL_TEXT[state]);
  };
  showInstall();
  button.onclick = async () => {
    button.disabled = true;
    await install().catch(() => false);
    button.disabled = false;
    showInstall();
  };

  const showOffline = async () => {
    const { text, tone } = offlineText(await offlineState().catch((): OfflineState => ({ kind: "unsupported" })), navigator.onLine);
    offlineLabel.textContent = text;
    offline.className = `status ${tone}`;
  };
  await showOffline();
  // While the dialog is open, follow the service worker finishing its download.
  const timer = setInterval(() => (dialog.open ? void showOffline() : clearInterval(timer)), 1500);
}
