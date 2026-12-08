import { describe, it, expect } from "vitest";
import {
  quantile,
  median,
  filterOutliers,
  distanceMeters,
  splitCsvLine,
  parseDvfCsv,
  computeTrend,
  computeEstimate,
  type Sale,
} from "./estimation.service";

describe("quantile / median", () => {
  it("médiane d'une liste impaire et paire", () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 3, 2])).toBe(2.5);
  });

  it("quartiles par interpolation linéaire (R-7)", () => {
    const v = [1, 2, 3, 4, 5, 6, 7, 8, 9];
    expect(quantile(v, 0.25)).toBe(3);
    expect(quantile(v, 0.75)).toBe(7);
    expect(quantile([10, 20, 30, 40], 0.25)).toBe(17.5);
  });

  it("ne modifie pas la liste d'entrée et refuse une liste vide", () => {
    const v = [3, 1, 2];
    quantile(v, 0.5);
    expect(v).toEqual([3, 1, 2]);
    expect(() => quantile([], 0.5)).toThrow();
  });
});

describe("filterOutliers (Tukey 1,5·IQR)", () => {
  it("écarte une valeur très haute et une très basse", () => {
    const v = [4000, 4100, 4200, 4300, 4400, 4500, 4600, 50, 40000];
    const kept = filterOutliers(v);
    expect(kept).not.toContain(50);
    expect(kept).not.toContain(40000);
    expect(kept).toHaveLength(7);
  });

  it("garde tout quand il n'y a pas d'aberrant", () => {
    const v = [4000, 4100, 4200, 4300, 4400];
    expect(filterOutliers(v)).toEqual(v);
  });

  it("ne filtre pas sous 4 valeurs", () => {
    expect(filterOutliers([1, 1000, 100000])).toEqual([1, 1000, 100000]);
  });
});

describe("distanceMeters", () => {
  it("≈ 111 km par degré de latitude", () => {
    const d = distanceMeters(45, 6, 46, 6);
    expect(d).toBeGreaterThan(110_000);
    expect(d).toBeLessThan(112_000);
  });
});

describe("splitCsvLine", () => {
  it("gère les champs entre guillemets", () => {
    expect(splitCsvLine('a,"b,c",,"d ""e"""')).toEqual(["a", "b,c", "", 'd "e"']);
  });
});

const HEADER =
  "id_mutation,date_mutation,nature_mutation,valeur_fonciere,type_local,surface_reelle_bati,longitude,latitude";

describe("parseDvfCsv", () => {
  it("retient une vente d'un seul logement, ignore dépendances et doublons de lignes", () => {
    const csv = [
      HEADER,
      "M1,2024-03-01,Vente,300000,Appartement,60,6.12,45.90",
      "M1,2024-03-01,Vente,300000,Dépendance,,6.12,45.90",
      "M1,2024-03-01,Vente,300000,Appartement,60,6.12,45.90",
    ].join("\n");
    const sales = parseDvfCsv(csv);
    expect(sales).toHaveLength(1);
    expect(sales[0]).toMatchObject({ year: 2024, kind: "Appartement", pricePerM2: 5000 });
  });

  it("exclut les ventes multi-logements, non « Vente » et sans surface", () => {
    const csv = [
      HEADER,
      "M2,2024-01-01,Vente,500000,Appartement,40,6.12,45.90",
      "M2,2024-01-01,Vente,500000,Appartement,55,6.12,45.90",
      "M3,2024-01-01,Echange,200000,Maison,100,6.12,45.90",
      "M4,2024-01-01,Vente,200000,Maison,,6.12,45.90",
      "M5,2024-01-01,Vente terrain à bâtir,90000,,,6.12,45.90",
    ].join("\n");
    expect(parseDvfCsv(csv)).toHaveLength(0);
  });
});

function sale(pricePerM2: number, year = 2024, kind: Sale["kind"] = "Appartement"): Sale {
  return { pricePerM2, year, kind, lat: 45.9, lon: 6.12 };
}

describe("computeTrend", () => {
  it("calcule la médiane par année et l'évolution en %", () => {
    const sales = [
      ...[4000, 4000, 4000].map((p) => sale(p, 2021)),
      ...[5000, 5000, 5000].map((p) => sale(p, 2025)),
      sale(9999, 2023), // année avec trop peu de ventes : ignorée
    ];
    const { trend, trendPct } = computeTrend(sales);
    expect(trend.map((t) => t.year)).toEqual([2021, 2025]);
    expect(trendPct).toBe(25);
  });

  it("pas de tendance avec une seule année", () => {
    expect(computeTrend([sale(1), sale(2), sale(3)]).trendPct).toBeNull();
  });
});

describe("computeEstimate", () => {
  const input = { lat: 45.9, lon: 6.12, kind: "Appartement" as const, radiusM: 500, surfaceM2: 50 };

  it("fourchette Q1–Q3 et total selon la surface, aberrants écartés", () => {
    const sales = [4000, 4500, 5000, 5500, 6000, 6500, 7000, 29000].map((p) => sale(p));
    const r = computeEstimate(sales, input)!;
    expect(r.salesUsed).toBe(7);
    expect(r.outliersRemoved).toBe(1);
    expect(r.medianPerM2).toBe(5500);
    expect(r.q1PerM2).toBe(4750);
    expect(r.q3PerM2).toBe(6250);
    expect(r.totalMedian).toBe(275000);
    expect(r.totalLow).toBe(238000); // 237 500 arrondi au millier
    expect(r.totalHigh).toBe(313000);
  });

  it("filtre par type et par rayon", () => {
    const far: Sale = { ...sale(5000), lat: 46.0 }; // ~11 km
    const sales = [...[5000, 5000, 5000, 5000, 5000].map((p) => sale(p)), far, sale(9000, 2024, "Maison")];
    expect(computeEstimate(sales, input)!.salesUsed).toBe(5);
  });

  it("renvoie null sous le minimum de ventes", () => {
    expect(computeEstimate([sale(5000), sale(5100)], input)).toBeNull();
  });
});
