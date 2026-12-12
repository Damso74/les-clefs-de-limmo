import { describe, expect, it } from "vitest";
import { contractSchema, maintenanceSchema } from "@/lib/validation";
import { optionalCost } from "./optionalCost";

const contract = { type: "Autre", vendor: "Prestataire de démonstration" };
const work = { category: "Peinture", description: "Hall", status: "Planifié" };

describe("Coûts facultatifs", () => {
  it.each(["", undefined])("accepte un contrat sans coût annuel (%s)", (value) => {
    const data = contractSchema.parse({ ...contract, annualCost: optionalCost(value) });
    expect(data.annualCost).toBeUndefined();
  });

  it.each([
    ["", "", undefined, undefined],
    ["12.35", "", 12.35, undefined],
    ["", "0", undefined, 0],
    [0, 3.5, 0, 3.5],
  ])("accepte les travaux avec devis %s et coût réel %s", (estimate, real, expectedEstimate, expectedReal) => {
    const data = maintenanceSchema.parse({
      ...work,
      costEstimate: optionalCost(estimate),
      costReal: optionalCost(real),
    });
    expect(data.costEstimate).toBe(expectedEstimate);
    expect(data.costReal).toBe(expectedReal);
  });

  it.each(["-1", "abc", "1e999", NaN])("rejette un coût invalide (%s)", (value) => {
    const amount = optionalCost(value);
    expect(contractSchema.safeParse({ ...contract, annualCost: amount }).success).toBe(false);
    expect(maintenanceSchema.safeParse({ ...work, costEstimate: amount }).success).toBe(false);
    expect(maintenanceSchema.safeParse({ ...work, costReal: amount }).success).toBe(false);
  });
});
