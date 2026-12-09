import { describe, expect, it } from "vitest";
import { contractSchema, contractUpdateSchema } from "./contract.schema";

const contract = { type: "Assurance", vendor: "Prestataire fictif" };

describe("contractSchema", () => {
  it("accepte un contrat sans rattachement ni dates facultatives", () => {
    expect(contractSchema.parse(contract)).toEqual(contract);
  });

  it("conserve les renseignements facultatifs et un coût décimal", () => {
    const complete = {
      ...contract,
      propertyId: "P-FICTIF-001",
      unitId: "U-FICTIF-001",
      startDate: "2026-01-01",
      endDate: "2026-12-31",
      renewalDate: "2026-12-01",
      annualCost: 125.5,
      notes: "Fixture entièrement fictive",
    };
    expect(contractSchema.parse(complete)).toEqual(complete);
  });

  it("accepte tous les types de contrats déclarés", () => {
    for (const type of ["HP", "Assurance", "Entretien", "Syndic", "Autre"]) {
      expect(contractSchema.safeParse({ ...contract, type }).success).toBe(true);
    }
  });

  it.each(["Inconnu", "", undefined])("refuse le type de contrat invalide %s", (type) => {
    expect(contractSchema.safeParse({ ...contract, type }).success).toBe(false);
  });

  it.each(["", undefined, null, 12])("exige un prestataire textuel non vide : %s", (vendor) => {
    expect(contractSchema.safeParse({ ...contract, vendor }).success).toBe(false);
  });

  it("accepte un coût annuel nul", () => {
    expect(contractSchema.parse({ ...contract, annualCost: 0 }).annualCost).toBe(0);
  });

  it.each([-0.01, NaN, "125", null])("refuse le coût annuel invalide %s", (annualCost) => {
    expect(contractSchema.safeParse({ ...contract, annualCost }).success).toBe(false);
  });

  it("refuse des renseignements facultatifs non textuels", () => {
    expect(contractSchema.safeParse({ ...contract, unitId: 1 }).success).toBe(false);
    expect(contractSchema.safeParse({ ...contract, renewalDate: null }).success).toBe(false);
    expect(contractSchema.safeParse({ ...contract, notes: false }).success).toBe(false);
  });
});

describe("contractUpdateSchema", () => {
  it("accepte une mise à jour sans type ni prestataire", () => {
    expect(contractUpdateSchema.parse({ id: "C-FICTIF-001" })).toEqual({ id: "C-FICTIF-001" });
  });

  it("conserve une mise à jour partielle avec un coût nul", () => {
    const update = { id: "C-FICTIF-001", annualCost: 0, notes: "Modification fictive" };
    expect(contractUpdateSchema.parse(update)).toEqual(update);
  });

  it.each([undefined, "", null, 1])("exige un identifiant textuel non vide : %s", (id) => {
    expect(contractUpdateSchema.safeParse({ id }).success).toBe(false);
  });

  it("valide les champs présents et retire les champs étrangers", () => {
    expect(contractUpdateSchema.safeParse({ id: "C-FICTIF-001", vendor: "" }).success).toBe(false);
    expect(contractUpdateSchema.safeParse({ id: "C-FICTIF-001", annualCost: -1 }).success).toBe(false);
    expect(contractUpdateSchema.safeParse({ id: "C-FICTIF-001", type: "Inconnu" }).success).toBe(false);
    expect(contractUpdateSchema.parse({ id: "C-FICTIF-001", ignored: true })).toEqual({ id: "C-FICTIF-001" });
  });
});
