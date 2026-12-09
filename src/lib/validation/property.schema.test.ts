import { describe, expect, it } from "vitest";
import { propertySchema } from "./property.schema";

const property = {
  name: "Bien fictif",
  address: "ADRESSE-FICTIVE",
  city: "VILLE-FICTIVE",
  postalCode: "CODE-FICTIF",
  type: "Immeuble",
};

describe("propertySchema", () => {
  it("accepte les seuls renseignements requis", () => {
    expect(propertySchema.parse(property)).toEqual(property);
  });

  it("conserve les renseignements facultatifs et les montants décimaux", () => {
    const complete = {
      ...property,
      purchaseDate: "2026-01-15",
      purchasePrice: 125000.5,
      estimatedValue: 150000.25,
      annualPropertyTax: 1200.75,
      annualCharges: 850.5,
      notes: "Fixture entièrement fictive",
    };
    expect(propertySchema.parse(complete)).toEqual(complete);
  });

  it.each(["name", "address", "city", "postalCode"] as const)("exige le champ %s", (field) => {
    expect(propertySchema.safeParse({ ...property, [field]: "" }).success).toBe(false);
    expect(propertySchema.safeParse({ ...property, [field]: undefined }).success).toBe(false);
  });

  it("accepte tous les types de biens déclarés", () => {
    for (const type of ["Immeuble", "Maison", "Terrain", "Local", "Autre"]) {
      expect(propertySchema.safeParse({ ...property, type }).success).toBe(true);
    }
  });

  it.each(["Inconnu", "", undefined])("refuse le type de bien invalide %s", (type) => {
    expect(propertySchema.safeParse({ ...property, type }).success).toBe(false);
  });

  it.each(["purchasePrice", "estimatedValue", "annualPropertyTax", "annualCharges"] as const)(
    "accepte zéro et refuse les montants invalides pour %s",
    (field) => {
      expect(propertySchema.safeParse({ ...property, [field]: 0 }).success).toBe(true);
      for (const value of [-0.01, NaN, "1200", null]) {
        const result = propertySchema.safeParse({ ...property, [field]: value });
        expect(result.success).toBe(false);
        if (!result.success) expect(result.error.issues[0].path).toEqual([field]);
      }
    },
  );

  it("refuse les valeurs non textuelles dans les renseignements facultatifs", () => {
    expect(propertySchema.safeParse({ ...property, purchaseDate: 20260115 }).success).toBe(false);
    expect(propertySchema.safeParse({ ...property, notes: null }).success).toBe(false);
  });

  it("retire les champs étrangers au formulaire", () => {
    expect(propertySchema.parse({ ...property, id: "P-FICTIF-IGNORÉ" })).toEqual(property);
  });
});
