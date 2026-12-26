import { describe, expect, it } from "vitest";
import { en } from "@/words/en";
import { es } from "@/words/es";

function phrases(value: unknown, path = ""): [string, string][] {
  if (typeof value === "string") return [[path, value]];
  return Object.entries(value as object).flatMap(([key, child]) =>
    phrases(child, path ? `${path}.${key}` : key),
  );
}

describe("words", () => {
  it("has the same phrases in both languages, lists included", () => {
    expect(phrases(es).map(([path]) => path)).toEqual(
      phrases(en).map(([path]) => path),
    );
  });

  it("never sends with the same words as on the free list, because only the last button sends", () => {
    for (const { list, contact } of [en, es]) {
      expect([list.ask, list.askCars]).not.toContain(contact.send);
    }
  });

  it("has no empty phrase", () => {
    const empty = [...phrases(en), ...phrases(es)].filter(
      ([, phrase]) => !phrase.trim(),
    );
    expect(empty).toEqual([]);
  });

  it("has no Spanish phrase left in English", () => {
    const english = new Map(phrases(en));
    const untranslated = phrases(es)
      .filter(([path, phrase]) => english.get(path) === phrase)
      .map(([path]) => path);
    expect(untranslated).toEqual([]);
  });

  it("has the same {gaps} in both languages", () => {
    const gaps = (words: unknown) =>
      phrases(words).map(([path, phrase]) => [path, (phrase.match(/\{\w+\}/g) ?? []).sort()]);
    expect(gaps(es)).toEqual(gaps(en));
  });

  it("says dealership, not concesionario, in Spanish", () => {
    expect(phrases(es).filter(([, phrase]) => /concesionari/i.test(phrase))).toEqual([]);
  });

  it("calls insurance seguranza in Spanish", () => {
    const wrong = phrases(es)
      .map(([, phrase]) => phrase.replace("Seguro Social", ""))
      .filter((phrase) => /\bseguros?\b/i.test(phrase));
    expect(wrong).toEqual([]);
  });

  it("never tells a shopper that they qualify or are approved", () => {
    const claims = /pre-?(qualif|approv|aprob|calific)|you(’re| are) (approved|qualified)|you qualify[.!]|(est[áa]s|quedaste) (aprobad|calificad)|guarante|garantiz/i;
    const allowed = /(if|whether|si) (you qualify|calificas)/gi;
    const wrong = [...phrases(en), ...phrases(es)].filter(([, phrase]) => claims.test(phrase.replace(allowed, "")));
    expect(wrong).toEqual([]);
    expect("You qualify!").toMatch(claims);
  });
});
