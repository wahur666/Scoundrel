import { describe, expect, it } from "vitest";
import { DICTIONARIES } from "../src/i18n";

const vars = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe("translations", () => {
  const { en, hu } = DICTIONARIES;

  it("every string exists and is filled in both languages", () => {
    expect(Object.keys(hu).sort()).toEqual(Object.keys(en).sort());
    for (const [key, text] of Object.entries(hu)) expect(text.trim(), key).not.toBe("");
  });

  it("uses the same {placeholders} in both languages", () => {
    for (const key of Object.keys(en) as (keyof typeof en)[]) expect(vars(hu[key]), key).toEqual(vars(en[key]));
  });

  it("uses only <b> markup", () => {
    for (const table of [en, hu]) {
      for (const [key, text] of Object.entries(table)) expect(text.replace(/<\/?b>/g, ""), key).not.toMatch(/[<>]/);
    }
  });
});
