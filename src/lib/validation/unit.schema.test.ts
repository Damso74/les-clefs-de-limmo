import { describe, expect, it } from "vitest";
import { unitSchema } from "./unit.schema";

const unit = {
  propertyId: "P-FICTIF-0001",
  label: "Lot fictif",
  type: "T2",
  status: "Vacant",
};

describe("unitSchema", () => {
  it("accepte un lot minimal sans caractéristiques facultatives", () => {
    expect(unitSchema.parse(unit)).toEqual(unit);
  });

  it("conserve les caractéristiques facultatives, y compris les zéros", () => {
    const complete = {
      ...unit,
      floor: 0,
      rooms: 0,
      areaM2: 0,
      targetRentExclCharges: 0,
      monthlyCharges: 0,
      notes: "Lot entièrement fictif",
    };
    expect(unitSchema.parse(complete)).toEqual(complete);
  });

  it.each(["propertyId", "label"] as const)("exige le champ %s", (field) => {
    expect(unitSchema.safeParse({ ...unit, [field]: "" }).success).toBe(false);
    expect(unitSchema.safeParse({ ...unit, [field]: undefined }).success).toBe(false);
  });

  it("accepte tous les types de lots déclarés", () => {
    for (const type of ["Studio", "T1", "T2", "T3", "T4", "T5+", "Local", "Garage", "Autre"]) {
      expect(unitSchema.safeParse({ ...unit, type }).success).toBe(true);
    }
  });

  it("accepte tous les statuts de lots déclarés", () => {
    for (const status of ["Vacant", "Occupé", "En travaux", "Indispo"]) {
      expect(unitSchema.safeParse({ ...unit, status }).success).toBe(true);
    }
  });

  it.each(["type", "status"] as const)("refuse une valeur inconnue pour %s", (field) => {
    expect(unitSchema.safeParse({ ...unit, [field]: "Inconnu" }).success).toBe(false);
  });

  it.each(["floor", "rooms", "areaM2", "targetRentExclCharges", "monthlyCharges"] as const)("refuse une valeur négative pour %s", (field) => {
    expect(unitSchema.safeParse({ ...unit, [field]: -1 }).success).toBe(false);
  });

  it.each(["floor", "rooms"] as const)("exige une valeur entière pour %s", (field) => {
    expect(unitSchema.safeParse({ ...unit, [field]: 1.5 }).success).toBe(false);
  });

  it("accepte une surface et des montants décimaux positifs", () => {
    expect(unitSchema.safeParse({ ...unit, areaM2: 42.5, targetRentExclCharges: 500.5, monthlyCharges: 35.25 }).success).toBe(true);
  });

  it("ne convertit pas implicitement une surface textuelle", () => {
    expect(unitSchema.safeParse({ ...unit, areaM2: "42.5" }).success).toBe(false);
  });
});
