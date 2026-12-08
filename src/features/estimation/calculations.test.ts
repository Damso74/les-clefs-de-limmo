import { describe, expect, it } from "vitest";
import { distanceMeters, percentile, summarizeSales, type Sale } from "./calculations";

const center = { latitude: 0, longitude: 0 };
const years = [2021, 2022, 2023, 2024, 2025];

function sale(overrides: Partial<Sale> = {}): Sale {
  return {
    id: "mutation-1",
    date: "2025-06-15",
    type: "Appartement",
    value: 200_000,
    surface: 50,
    ...center,
    ...overrides,
  };
}

describe("percentile", () => {
  it("interpole les quartiles et la médiane d'un effectif pair", () => {
    expect(percentile([4_000, 1_000, 3_000, 2_000], 0.25)).toBe(1_750);
    expect(percentile([4_000, 1_000, 3_000, 2_000], 0.5)).toBe(2_500);
    expect(percentile([4_000, 1_000, 3_000, 2_000], 0.75)).toBe(3_250);
  });

  it("calcule la médiane impaire et conserve les valeurs répétées", () => {
    expect(percentile([9, 1, 3], 0.5)).toBe(3);
    expect(percentile([1, 1, 1, 9], 0.5)).toBe(1);
  });

  it("renvoie null sans observation finie et garde un singleton", () => {
    expect(percentile([], 0.5)).toBeNull();
    expect(percentile([NaN, Infinity], 0.5)).toBeNull();
    expect(percentile([42], 0.75)).toBe(42);
    expect(percentile([NaN, 10, Infinity, 20], 0.5)).toBe(15);
  });

  it("respecte les bornes et ne modifie pas le tableau d'entrée", () => {
    const values = [30, 10, 20];
    expect(percentile(values, 0)).toBe(10);
    expect(percentile(values, 1)).toBe(30);
    expect(values).toEqual([30, 10, 20]);
  });

  it("refuse un percentile invalide, même sur une série vide", () => {
    for (const fraction of [-0.01, 1.01, NaN, Infinity]) {
      expect(() => percentile([], fraction)).toThrow(RangeError);
    }
  });
});

describe("distanceMeters", () => {
  it("renvoie zéro sur place et la distance d'un degré à l'équateur", () => {
    expect(distanceMeters(center, center)).toBe(0);
    expect(distanceMeters(center, { latitude: 0, longitude: 1 })).toBeCloseTo(111_195.08, 2);
  });

  it("est symétrique et traverse correctement l'antiméridien", () => {
    const a = { latitude: 45.9, longitude: 6.1 };
    const b = { latitude: 45.91, longitude: 6.12 };
    expect(distanceMeters(a, b)).toBeCloseTo(distanceMeters(b, a), 8);
    expect(distanceMeters({ latitude: 0, longitude: 179.999 }, { latitude: 0, longitude: -179.999 }))
      .toBeCloseTo(222.39, 2);
  });

  it("refuse des coordonnées non finies ou hors des limites", () => {
    for (const point of [
      { latitude: 91, longitude: 0 },
      { latitude: 0, longitude: -181 },
      { latitude: NaN, longitude: 0 },
    ]) {
      expect(() => distanceMeters(center, point)).toThrow(RangeError);
    }
  });
});

describe("summarizeSales", () => {
  it("sépare maisons et appartements et calcule les prix au m²", () => {
    const estimates = summarizeSales([
      sale({ id: "a", value: 100_000 }),
      sale({ id: "b", value: 200_000 }),
      sale({ id: "c", value: 300_000 }),
      sale({ id: "d", type: "Maison", value: 600_000, surface: 100 }),
    ], center, years);
    expect(estimates[0]).toMatchObject({
      type: "Appartement", count: 3, p25: 3_000, median: 4_000, p75: 5_000,
    });
    expect(estimates[1]).toMatchObject({
      type: "Maison", count: 1, p25: 6_000, median: 6_000, p75: 6_000,
    });
  });

  it("filtre à 500 m et inclut la limite exacte du rayon", () => {
    const edge = sale({ id: "limite", latitude: 0.004 });
    const radius = distanceMeters(center, edge);
    expect(summarizeSales([edge], center, years, radius)[0].count).toBe(1);
    expect(summarizeSales([edge], center, years, radius - 0.001)[0].count).toBe(0);
    expect(summarizeSales([
      sale({ id: "proche", latitude: 0.004 }),
      sale({ id: "loin", latitude: 0.005 }),
    ], center, years)[0].count).toBe(1);
  });

  it("remplit chaque année demandée sans inventer de médiane pour les années vides", () => {
    const [apartments, houses] = summarizeSales([
      sale({ id: "a", date: "2021-01-01", value: 100_000 }),
      sale({ id: "b", date: "2021-12-31", value: 200_000 }),
      sale({ id: "c", date: "2025-12-31", value: 300_000 }),
      sale({ id: "hors-periode", date: "2020-12-31", value: 1 }),
    ], center, years);
    expect(apartments.trend).toEqual([
      { year: 2021, count: 2, median: 3_000 },
      { year: 2022, count: 0, median: null },
      { year: 2023, count: 0, median: null },
      { year: 2024, count: 0, median: null },
      { year: 2025, count: 1, median: 6_000 },
    ]);
    expect(apartments.count).toBe(3);
    expect(houses).toMatchObject({ count: 0, p25: null, median: null, p75: null });
    expect(houses.trend.every((point) => point.count === 0 && point.median === null)).toBe(true);
  });

  it("déduplique les années et les trie sans modifier l'entrée", () => {
    const requested = [2025, 2021, 2025];
    expect(summarizeSales([], center, requested)[0].trend.map(({ year }) => year))
      .toEqual([2021, 2025]);
    expect(requested).toEqual([2025, 2021, 2025]);
    expect(summarizeSales([sale()], center, [])[0]).toMatchObject({ count: 0, trend: [] });
  });

  it("écarte valeurs, surfaces, dates et coordonnées invalides", () => {
    const invalid: Partial<Sale>[] = [
      { value: 0 }, { value: -1 }, { value: Infinity },
      { surface: 0 }, { surface: -2 }, { surface: NaN },
      { date: "2025-02-29" }, { date: "2025-13-01" }, { date: "2025-1-01" },
      { date: "2025-01-01T00:00:00Z" }, { date: "invalide" },
      { latitude: 91 }, { latitude: NaN }, { longitude: 181 },
      { longitude: Infinity }, { id: "" }, { id: " " },
      { value: Number.MAX_VALUE, surface: Number.MIN_VALUE },
    ];
    const observations = invalid.map((overrides, index) => sale({ id: `invalid-${index}`, ...overrides }));
    expect(summarizeSales(observations, center, years)[0].count).toBe(0);
  });

  it("accepte le 29 février d'une année bissextile", () => {
    expect(summarizeSales([sale({ date: "2024-02-29" })], center, years)[0].count).toBe(1);
  });

  it("ne compte qu'une fois un doublon strictement identique", () => {
    const observation = sale();
    expect(summarizeSales([observation, { ...observation }], center, years)[0].count).toBe(1);
  });

  it("écarte tout identifiant contradictoire, même si une ligne est hors rayon", () => {
    const observation = sale();
    expect(summarizeSales([
      observation,
      { ...observation, surface: 100 },
      { ...observation },
      sale({ id: "autre" }),
    ], center, years)[0].count).toBe(1);
    expect(summarizeSales([
      observation,
      { ...observation, latitude: 1 },
    ], center, years)[0].count).toBe(0);
  });

  it("refuse les paramètres de recherche invalides et accepte un rayon nul", () => {
    expect(() => summarizeSales([], { latitude: 100, longitude: 0 }, years)).toThrow(RangeError);
    for (const radius of [-1, NaN, Infinity]) {
      expect(() => summarizeSales([], center, years, radius)).toThrow(RangeError);
    }
    expect(() => summarizeSales([], center, [2025.5])).toThrow(RangeError);
    expect(summarizeSales([sale()], center, years, 0)[0].count).toBe(1);
  });
});
