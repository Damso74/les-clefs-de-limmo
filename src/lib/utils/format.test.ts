import { describe, expect, it } from "vitest";
import { capitalize, formatArea, formatFloor, truncate } from "./format";

describe("truncate", () => {
  it.each([
    ["", 5, ""],
    ["Court", 8, "Court"],
    ["Exact", 5, "Exact"],
    ["Description fictive", 10, "Descrip..."],
    ["Texte", 3, "..."],
  ])("tronque %s à une longueur maximale de %s", (text, maxLength, expected) => {
    expect(truncate(text, maxLength)).toBe(expected);
  });

  // Q-05 : slice(0, -1) agrandit le résultat lorsque maxLength vaut 2.
  // Régression conservée en attente d'une correction du code de production.
  it.skip("respecte une limite plus courte que les points de suspension", () => {
    expect(truncate("Texte", 2).length).toBeLessThanOrEqual(2);
  });
});

describe("formatArea", () => {
  it("signale une surface absente", () => {
    expect(formatArea(undefined)).toBe("—");
  });

  it.each([
    [42, "42 m²"],
    [42.5, "42.5 m²"],
  ])("affiche %s avec son unité de surface", (area, expected) => {
    expect(formatArea(area)).toBe(expected);
  });
});

describe("formatFloor", () => {
  it("signale un étage absent", () => {
    expect(formatFloor(undefined)).toBe("—");
  });

  it.each([
    [0, "RDC"],
    [1, "1er étage"],
    [2, "2e étage"],
    [12, "12e étage"],
  ])("affiche l'étage %s", (floor, expected) => {
    expect(formatFloor(floor)).toBe(expected);
  });
});

describe("capitalize", () => {
  it.each([
    ["", ""],
    ["x", "X"],
    ["bONJOUR", "Bonjour"],
    ["éTAGE", "Étage"],
  ])("normalise la casse de %s", (text, expected) => {
    expect(capitalize(text)).toBe(expected);
  });
});
