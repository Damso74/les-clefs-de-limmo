import { describe, expect, it } from "vitest";
import { leaseSchema } from "./lease.schema";

const lease = {
  unitId: "U-FICTIF-0001",
  tenantId: "T-FICTIF-0001",
  startDate: "2026-02-01",
  status: "Actif",
};

describe("leaseSchema", () => {
  it("accepte un bail minimal sans montants facultatifs", () => {
    expect(leaseSchema.parse(lease)).toEqual(lease);
  });

  it("conserve les champs facultatifs d'un bail complet", () => {
    const complete = {
      ...lease,
      endDate: "2027-01-31",
      monthlyRent: 500,
      monthlyCharges: 50,
      deposit: 500,
      dueDay: 5,
      notes: "Bail fictif",
    };
    expect(leaseSchema.parse(complete)).toEqual(complete);
  });

  it.each(["unitId", "tenantId", "startDate"] as const)("exige le champ %s", (field) => {
    expect(leaseSchema.safeParse({ ...lease, [field]: "" }).success).toBe(false);
    expect(leaseSchema.safeParse({ ...lease, [field]: undefined }).success).toBe(false);
  });

  it("accepte chacun des statuts déclarés", () => {
    for (const status of ["Actif", "Préavis", "Terminé"]) {
      expect(leaseSchema.safeParse({ ...lease, status }).success).toBe(true);
    }
  });

  it("refuse un statut inconnu", () => {
    expect(leaseSchema.safeParse({ ...lease, status: "Inconnu" }).success).toBe(false);
  });

  it.each(["monthlyRent", "monthlyCharges", "deposit"] as const)("autorise zéro et refuse un montant négatif pour %s", (field) => {
    expect(leaseSchema.safeParse({ ...lease, [field]: 0 }).success).toBe(true);
    expect(leaseSchema.safeParse({ ...lease, [field]: -0.01 }).success).toBe(false);
  });

  it.each([1, 28])("accepte le jour d'échéance limite %s", (dueDay) => {
    expect(leaseSchema.safeParse({ ...lease, dueDay }).success).toBe(true);
  });

  it.each([0, 29, 1.5])("refuse le jour d'échéance hors domaine %s", (dueDay) => {
    expect(leaseSchema.safeParse({ ...lease, dueDay }).success).toBe(false);
  });

  it("ne convertit pas implicitement un jour d'échéance textuel", () => {
    expect(leaseSchema.safeParse({ ...lease, dueDay: "5" }).success).toBe(false);
  });
});
