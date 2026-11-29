declare const __APP_VERSION__: string;

/** Loading screen controls, defined by the inline script in index.html. */
interface Window {
  splash?: { progress(p: number): void; error(message: string): void; done(): void };
}
