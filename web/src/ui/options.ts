import { parseSeed } from "../game/gameState";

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
  const useCurrent = dialog.querySelector<HTMLButtonElement>("[data-use-current]")!;
  const currentLabel = dialog.querySelector<HTMLElement>("[data-current-seed]")!;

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
      const action = dialog.returnValue;
      if (action !== "save" && action !== "restart") return resolve(null);
      resolve({ options: { autoDeal: autoDeal.checked, seed: seed.value.trim(), easy: easy.checked }, restart: action === "restart" });
    };
    dialog.returnValue = "";
    dialog.showModal();
  });
}
