/**
 * English / Hungarian text. `t(key, vars)` looks up the current language; `{name}` in a string
 * is replaced from `vars`. Keys marked "html" may contain <b> and are set with innerHTML
 * (they only ever come from this file).
 *
 * Switching language: setLang() saves it, updates every [data-i18n] element in index.html and
 * notifies onLangChange() listeners (the Phaser scenes relabel themselves).
 */

const en = {
  // ---- table
  "table.dungeon": "DUNGEON",
  "table.discard": "DISCARD",
  "table.health": "HEALTH / {max}",
  "table.score": "SCORE {n}",
  "table.weaponSlain": "WEAPON & SLAIN",
  "table.noWeapon": "No weapon - fight barehanded",
  "table.weapon": "Power {power}  ·  {limit}",
  "table.hitsAnything": "hits anything",
  "table.hitsUpTo": "hits {rank} or lower",
  "table.seed": "Seed {seed}",
  "table.easyTag": "Easy",
  "btn.run": "Run",
  "btn.deal": "Deal",
  "btn.menu": "Menu",
  "btn.options": "Options",
  "btn.newGame": "New Game",
  "btn.heal": "Heal",
  "btn.equip": "Equip",
  "btn.attack": "Attack",
  "btn.tank": "Tank",
  "sub.newWeapon": "new weapon",
  "sub.heal": "+{n} HP",
  "sub.noEffect": "no effect",
  "sub.noDamage": "no damage",
  "sub.damage": "{n} HP",
  "hint.dealing": "Room cleared - dealing...",
  "hint.deal": "Room cleared - deal the next one",
  "hint.lastRoom.one": "Last room - 1 card to go",
  "hint.lastRoom.other": "Last room - {n} cards to go",
  "hint.faceOrRun": "Face 3 cards, or run from this room",
  "hint.noRun": "Face 3 cards - no running twice in a row",
  "hint.more.one": "Face 1 more card",
  "hint.more.other": "Face {n} more cards",
  // ---- game over
  "over.won": "You Win!",
  "over.lost": "You Died",
  "over.score": "SCORE",
  "over.detail": "out of {max}  ·  seed {seed}",
  "over.easy": "easy",
  "over.again": "Play Again",
  // ---- menu
  "menu.continue": "Continue",
  "menu.newGame": "New Game",
  "menu.play": "Play",
  "menu.howTo": "How to Play",
  "menu.howToNew": "New here? Start here",
  "menu.options": "Options",
  "menu.install": "Install app",
  "menu.lang": "Magyar",
  "status.readyOffline": "Online · ready to play offline",
  "status.saving": "Online · saving for offline play…",
  "status.notSaved": "Online · not saved for offline play",
  "status.offlineSaved": "Offline · playing the saved copy",
  "status.offline": "Offline",
  // ---- options dialog (index.html)
  "opt.title": "Options",
  "opt.language": "Language",
  "opt.autoDeal": "Auto-deal the next room",
  "opt.autoDealHelp": "When only one card is left, the next room is dealt for you.",
  "opt.easy": "Easy mode: every potion heals",
  "opt.easyHelp": "Normally only the first potion in a room heals. Starts with the next game.",
  "opt.app": "App",
  "opt.install": "Install app",
  "opt.checkingOffline": "Checking offline play…",
  "opt.seed": "Seed",
  "opt.seedPlaceholder": "Random",
  "opt.useCurrent": "Use current",
  "opt.seedHelp": "Same seed, same deal: replay a game or share it. Numbers or any word work. Leave empty for a random deal each game. Current deal:",
  "opt.cancel": "Cancel",
  "opt.save": "Save",
  "opt.saveRestart": "Save & New Game",
  "install.installed": "Installed. You're playing the app.",
  "install.justInstalled": "Installed. Open Scoundrel from your home screen or app list.",
  "install.available": "Adds Scoundrel to your home screen.",
  "install.ios": "On iPhone or iPad: tap Share, then Add to Home Screen.",
  "install.insecure": "Installing needs a secure (https) address.",
  "install.unavailable": "This browser doesn't offer installing. Try Chrome, Edge or Safari, or use the browser menu.",
  "offline.ready": "Works offline: {n} files saved on this device.",
  "offline.readyNowOffline": "Works offline: {n} files saved on this device. You're offline now.",
  "offline.saving": "Saving the game for offline play…",
  "offline.noneOnline": "Not saved for offline play yet. Reload once while online.",
  "offline.none": "Not saved for offline play.",
  "offline.insecure": "Offline play needs a secure (https) address.",
  "offline.unsupported": "This browser can't save the game for offline play.",
  // ---- tutorial (index.html); "html" strings may contain <b>
  "tut.stepCount": "{n} of {total}",
  "tut.skip": "Skip",
  "tut.back": "Back",
  "tut.next": "Next",
  "tut.done": "Let's play",
  "tut.1.title": "Escape the dungeon",
  "tut.1.p1": "The dungeon is a deck of 44 cards. You start with <b>20 health</b>.",
  "tut.1.p2": "Make it through every card without your health reaching 0 and you win.",
  "tut.2.title": "Rooms",
  "tut.2.p1": "Each room is <b>4 cards</b>. Face <b>3 of them</b>, in any order you like.",
  "tut.2.p2": "The last card stays on the table and becomes part of the next room.",
  "tut.3.title": "Monsters",
  "tut.3.p1": "Clubs and spades are monsters. They hit for their value: 2 to 10, then <b>J 11, Q 12, K 13, A 14</b>.",
  "tut.3.p2": "<b>Tank</b> to fight barehanded and take the full damage, or <b>Attack</b> with a weapon.",
  "tut.4.title": "Weapons",
  "tut.4.p1": "Diamonds are weapons. <b>Equip</b> one to replace your current weapon. Attacking takes the monster's value minus the weapon's power.",
  "tut.4.p2": "Once a weapon kills a monster, it can only attack monsters of <b>equal or lower</b> value than its last kill. Here the 8 killed a J, then a 7, so a 9 is too strong for it now. Fight the big monsters first.",
  "tut.5.title": "Potions",
  "tut.5.p1": "Hearts are potions. <b>Heal</b> restores their value, up to 20 health.",
  "tut.5.p2": "Only the <b>first potion in a room</b> heals; a second one is used up for nothing. Easy mode in Options lets every potion heal.",
  "tut.6.title": "Running",
  "tut.6.p1": "Room looks deadly? <b>Run</b>: all 4 cards go to the bottom of the deck and you get a new room.",
  "tut.6.p2": "You can only run before you've faced a card, and never two rooms in a row. The cards you ran from will come back.",
  "tut.7.title": "Score and tips",
  "tut.7.p1": "Your score adds up every card you deal with. Monsters count their value; potions and weapons count more the weaker they are, so using a small potion scores better than a big one.",
  "tut.7.p2": "Tips: keep a strong weapon for the big monsters, save potions for when you need them, and leave a potion as the 4th card when you're already healthy.",
};

export type Key = keyof typeof en;

const hu: Record<Key, string> = {
  "table.dungeon": "KAZAMATA",
  "table.discard": "DOBOTT",
  "table.health": "ÉLETERŐ / {max}",
  "table.score": "PONT {n}",
  "table.weaponSlain": "FEGYVER ÉS LEGYŐZÖTTEK",
  "table.noWeapon": "Nincs fegyver - puszta kézzel harcolsz",
  "table.weapon": "Erő {power}  ·  {limit}",
  "table.hitsAnything": "bármit megtámadhat",
  "table.hitsUpTo": "legfeljebb {rank} értékűt támadhat",
  "table.seed": "Mag {seed}",
  "table.easyTag": "Könnyű",
  "btn.run": "Menekülés",
  "btn.deal": "Osztás",
  "btn.menu": "Menü",
  "btn.options": "Beállítások",
  "btn.newGame": "Új játék",
  "btn.heal": "Gyógyítás",
  "btn.equip": "Felvétel",
  "btn.attack": "Támadás",
  "btn.tank": "Ököllel",
  "sub.newWeapon": "új fegyver",
  "sub.heal": "+{n} élet",
  "sub.noEffect": "nincs hatása",
  "sub.noDamage": "nincs sebzés",
  "sub.damage": "{n} élet",
  "hint.dealing": "Szoba kész - osztás...",
  "hint.deal": "Szoba kész - oszd ki a következőt",
  "hint.lastRoom.one": "Utolsó szoba - még 1 lap",
  "hint.lastRoom.other": "Utolsó szoba - még {n} lap",
  "hint.faceOrRun": "Válassz 3 lapot, vagy menekülj a szobából",
  "hint.noRun": "Válassz 3 lapot - kétszer egymás után nem menekülhetsz",
  "hint.more.one": "Még 1 lap",
  "hint.more.other": "Még {n} lap",
  "over.won": "Győztél!",
  "over.lost": "Meghaltál",
  "over.score": "PONTSZÁM",
  "over.detail": "{max} pontból  ·  mag {seed}",
  "over.easy": "könnyű",
  "over.again": "Újra",
  "menu.continue": "Folytatás",
  "menu.newGame": "Új játék",
  "menu.play": "Játék",
  "menu.howTo": "Játékszabály",
  "menu.howToNew": "Új vagy? Kezdd itt",
  "menu.options": "Beállítások",
  "menu.install": "Telepítés",
  "menu.lang": "English",
  "status.readyOffline": "Online · offline is játszható",
  "status.saving": "Online · mentés offline játékhoz…",
  "status.notSaved": "Online · offline játékhoz nincs mentve",
  "status.offlineSaved": "Offline · a mentett változat fut",
  "status.offline": "Offline",
  "opt.title": "Beállítások",
  "opt.language": "Nyelv",
  "opt.autoDeal": "A következő szoba automatikus kiosztása",
  "opt.autoDealHelp": "Ha csak egy lap marad, a következő szobát a játék osztja ki.",
  "opt.easy": "Könnyű mód: minden bájital gyógyít",
  "opt.easyHelp": "Alapesetben szobánként csak az első bájital gyógyít. A következő játéktól érvényes.",
  "opt.app": "Alkalmazás",
  "opt.install": "Telepítés",
  "opt.checkingOffline": "Offline játék ellenőrzése…",
  "opt.seed": "Mag",
  "opt.seedPlaceholder": "Véletlen",
  "opt.useCurrent": "Jelenlegi",
  "opt.seedHelp": "Ugyanaz a mag, ugyanaz a leosztás: játszd újra, vagy oszd meg. Szám vagy bármilyen szó lehet. Üresen hagyva minden játék véletlen. Jelenlegi leosztás:",
  "opt.cancel": "Mégse",
  "opt.save": "Mentés",
  "opt.saveRestart": "Mentés és új játék",
  "install.installed": "Telepítve. Az alkalmazásban játszol.",
  "install.justInstalled": "Telepítve. Indítsd a Scoundrelt a kezdőképernyőről vagy az alkalmazások közül.",
  "install.available": "A Scoundrelt a kezdőképernyőre teszi.",
  "install.ios": "iPhone-on vagy iPaden: Megosztás, majd Főképernyőhöz adás.",
  "install.insecure": "A telepítéshez biztonságos (https) cím kell.",
  "install.unavailable": "Ez a böngésző nem kínál telepítést. Próbáld Chrome-ban, Edge-ben vagy Safariban, vagy a böngésző menüjéből.",
  "offline.ready": "Offline is működik: {n} fájl van mentve az eszközön.",
  "offline.readyNowOffline": "Offline is működik: {n} fájl van mentve az eszközön. Most offline vagy.",
  "offline.saving": "A játék mentése offline játékhoz…",
  "offline.noneOnline": "Még nincs mentve offline játékhoz. Töltsd újra egyszer, amíg online vagy.",
  "offline.none": "Nincs mentve offline játékhoz.",
  "offline.insecure": "Az offline játékhoz biztonságos (https) cím kell.",
  "offline.unsupported": "Ez a böngésző nem tudja menteni a játékot offline használatra.",
  "tut.stepCount": "{n} / {total}",
  "tut.skip": "Kihagyás",
  "tut.back": "Vissza",
  "tut.next": "Tovább",
  "tut.done": "Játsszunk",
  "tut.1.title": "Juss ki a kazamatából",
  "tut.1.p1": "A kazamata egy 44 lapos pakli. <b>20 életerővel</b> kezdesz.",
  "tut.1.p2": "Ha minden lapon túljutsz úgy, hogy az életerőd nem fogy el, nyertél.",
  "tut.2.title": "Szobák",
  "tut.2.p1": "Minden szoba <b>4 lapból</b> áll. Ebből <b>3-mal</b> kell szembenézned, tetszőleges sorrendben.",
  "tut.2.p2": "Az utolsó lap az asztalon marad, és a következő szoba része lesz.",
  "tut.3.title": "Szörnyek",
  "tut.3.p1": "A treff és a pikk lapok szörnyek. Annyit sebeznek, amennyi az értékük: 2-től 10-ig, aztán <b>J 11, Q 12, K 13, A 14</b>.",
  "tut.3.p2": "Az <b>Ököllel</b> gombbal puszta kézzel harcolsz és a teljes sebzést elszenveded, a <b>Támadás</b> gombbal fegyvert használsz.",
  "tut.4.title": "Fegyverek",
  "tut.4.p1": "A káró lapok fegyverek. A <b>Felvétel</b> lecseréli a jelenlegi fegyveredet. Támadáskor a szörny értékéből levonódik a fegyver ereje.",
  "tut.4.p2": "Ha egy fegyver legyőzött egy szörnyet, utána csak <b>ugyanakkora vagy kisebb</b> értékű szörnyet támadhat, mint az utolsó áldozata. Itt a 8-as legyőzött egy J-t, aztán egy 7-est, így a 9-es már túl erős neki. A nagy szörnyekkel kezdd.",
  "tut.5.title": "Bájitalok",
  "tut.5.p1": "A kőr lapok bájitalok. A <b>Gyógyítás</b> az értéküknek megfelelő életerőt ad vissza, legfeljebb 20-ig.",
  "tut.5.p2": "Szobánként csak az <b>első bájital</b> gyógyít, a második hatás nélkül elfogy. A Beállításokban a könnyű móddal minden bájital gyógyít.",
  "tut.6.title": "Menekülés",
  "tut.6.p1": "Halálos a szoba? <b>Menekülj</b>: mind a 4 lap a pakli aljára kerül, és új szobát kapsz.",
  "tut.6.p2": "Csak akkor menekülhetsz, ha még egy lappal sem néztél szembe, és két szobából egymás után soha. A lapok, amelyek elől elmenekültél, később visszajönnek.",
  "tut.7.title": "Pontszám és tippek",
  "tut.7.p1": "A pontszámod minden lapot összead, amellyel szembenéztél. A szörnyek az értéküket érik; a bájitalok és fegyverek annál többet, minél gyengébbek, így egy kis bájital felhasználása több pontot ér, mint egy nagyé.",
  "tut.7.p2": "Tippek: tartogass erős fegyvert a nagy szörnyekre, a bájitalokat akkor használd, amikor kellenek, és ha már egészséges vagy, hagyj bájitalt negyedik lapnak.",
};

export type Lang = "en" | "hu";
const TABLES: Record<Lang, Record<Key, string>> = { en, hu };
const STORAGE = "scoundrel.lang";

function initialLang(): Lang {
  try {
    const saved = localStorage.getItem(STORAGE);
    if (saved === "en" || saved === "hu") return saved;
  } catch {
    // storage blocked: fall through to the browser language
  }
  return navigator.language?.toLowerCase().startsWith("hu") ? "hu" : "en";
}

let current: Lang = initialLang();
const listeners = new Set<() => void>();

export function lang(): Lang {
  return current;
}

export function t(key: Key, vars?: Record<string, string | number>): string {
  let s = TABLES[current][key];
  if (vars) for (const k in vars) s = s.split(`{${k}}`).join(String(vars[k]));
  return s;
}

/** English needs singular/plural keys ("1 card" / "2 cards"); Hungarian uses the same form. */
export function tCount(base: "hint.lastRoom" | "hint.more", n: number): string {
  return t(`${base}.${n === 1 ? "one" : "other"}`, { n });
}

export function setLang(next: Lang): void {
  if (next === current) return;
  current = next;
  try {
    localStorage.setItem(STORAGE, next);
  } catch {
    // not persisted; still switches for this visit
  }
  translateDom();
  listeners.forEach((f) => f());
}

/** Call `f` after every language switch. Returns a function that stops listening. */
export function onLangChange(f: () => void): () => void {
  listeners.add(f);
  return () => listeners.delete(f);
}

/**
 * Fill index.html from the dictionary:
 *   data-i18n="key"              text content
 *   data-i18n-html="key"         innerHTML (strings with <b>)
 *   data-i18n-placeholder="key"  placeholder attribute
 */
export function translateDom(root: ParentNode = document): void {
  document.documentElement.lang = current;
  root.querySelectorAll<HTMLElement>("[data-i18n]").forEach((el) => (el.textContent = t(el.dataset.i18n as Key)));
  root.querySelectorAll<HTMLElement>("[data-i18n-html]").forEach((el) => (el.innerHTML = t(el.dataset.i18nHtml as Key)));
  root
    .querySelectorAll<HTMLInputElement>("[data-i18n-placeholder]")
    .forEach((el) => (el.placeholder = t(el.dataset.i18nPlaceholder as Key)));
}

export const DICTIONARIES = TABLES;
