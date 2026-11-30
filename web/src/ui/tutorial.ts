/** How to Play: the paged guide in index.html (#tutorial). */
import { Key, onLangChange, t } from "../i18n";

const KEY = "scoundrel.tutorialSeen";

export function tutorialSeen(): boolean {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

function markSeen(): void {
  try {
    localStorage.setItem(KEY, "1");
  } catch {
    // Not persisted; the menu keeps suggesting the guide.
  }
}

/** Open the guide at the first page. Resolves when it is closed. */
export function openTutorial(): Promise<void> {
  const dialog = document.getElementById("tutorial") as HTMLDialogElement;
  const steps = Array.from(dialog.querySelectorAll<HTMLElement>("[data-step]"));
  const title = dialog.querySelector<HTMLElement>("[data-step-title]")!;
  const count = dialog.querySelector<HTMLElement>("[data-step-count]")!;
  const dots = dialog.querySelector<HTMLElement>("[data-dots]")!;
  const back = dialog.querySelector<HTMLButtonElement>("[data-back]")!;
  const next = dialog.querySelector<HTMLButtonElement>("[data-next]")!;
  const close = dialog.querySelector<HTMLButtonElement>("[data-close]")!;

  dots.replaceChildren(...steps.map(() => document.createElement("span")));
  let page = 0;
  const show = (n: number) => {
    page = n;
    steps.forEach((s, i) => (s.hidden = i !== n));
    Array.from(dots.children).forEach((d, i) => d.classList.toggle("on", i === n));
    title.textContent = t(`tut.${n + 1}.title` as Key);
    count.textContent = t("tut.stepCount", { n: n + 1, total: steps.length });
    const last = n === steps.length - 1;
    back.hidden = n === 0;
    close.hidden = last;
    next.textContent = t(last ? "tut.done" : "tut.next");
  };

  next.onclick = () => (page < steps.length - 1 ? show(page + 1) : dialog.close());
  back.onclick = () => show(Math.max(0, page - 1));
  close.onclick = () => dialog.close();
  dialog.onkeydown = (e) => {
    if (e.key === "ArrowRight") next.click();
    else if (e.key === "ArrowLeft" && page > 0) back.click();
  };

  show(0);
  const offLang = onLangChange(() => show(page));
  return new Promise((resolve) => {
    dialog.onclose = () => {
      offLang();
      markSeen();
      resolve();
    };
    dialog.showModal();
    next.focus();
  });
}
