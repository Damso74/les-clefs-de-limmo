import { describe, expect, it } from "vitest";
import { maintenanceSchema, maintenanceUpdateSchema } from "./maintenance.schema";

const maintenance = {
  category: "Catégorie fictive",
  description: "Intervention entièrement fictive",
  status: "Planifié",
};

describe("maintenanceSchema", () => {
  it("accepte une intervention sans rattachement ni coût facultatif", () => {
    expect(maintenanceSchema.parse(maintenance)).toEqual(maintenance);
  });

  it("conserve les renseignements facultatifs et les montants décimaux", () => {
    const complete = {
      ...maintenance,
      propertyId: "P-FICTIF-001",
      unitId: "U-FICTIF-001",
      vendor: "Prestataire fictif",
      requestedAt: "2026-01-10",
      plannedAt: "2026-01-15",
      completedAt: "2026-01-16",
      costEstimate: 150.25,
      costReal: 140.5,
      invoiceStatus: "Payé",
      notes: "Fixture entièrement fictive",
    };
    expect(maintenanceSchema.parse(complete)).toEqual(complete);
  });

  it.each(["category", "description"] as const)("exige le champ %s", (field) => {
    expect(maintenanceSchema.safeParse({ ...maintenance, [field]: "" }).success).toBe(false);
    expect(maintenanceSchema.safeParse({ ...maintenance, [field]: undefined }).success).toBe(false);
  });

  it("accepte tous les statuts d'intervention déclarés", () => {
    for (const status of ["Planifié", "En cours", "Terminé", "Annulé"]) {
      expect(maintenanceSchema.safeParse({ ...maintenance, status }).success).toBe(true);
    }
  });

  it.each(["Inconnu", "", undefined])("refuse le statut d'intervention invalide %s", (status) => {
    expect(maintenanceSchema.safeParse({ ...maintenance, status }).success).toBe(false);
  });

  it("accepte tous les statuts de facture déclarés", () => {
    for (const invoiceStatus of ["Non payé", "Payé", "Partiel"]) {
      expect(maintenanceSchema.safeParse({ ...maintenance, invoiceStatus }).success).toBe(true);
    }
  });

  it.each(["Inconnu", "", null])("refuse le statut de facture invalide %s", (invoiceStatus) => {
    expect(maintenanceSchema.safeParse({ ...maintenance, invoiceStatus }).success).toBe(false);
  });

  it.each(["costEstimate", "costReal"] as const)("accepte zéro et refuse les coûts invalides pour %s", (field) => {
    expect(maintenanceSchema.safeParse({ ...maintenance, [field]: 0 }).success).toBe(true);
    for (const value of [-0.01, NaN, "150", null]) {
      expect(maintenanceSchema.safeParse({ ...maintenance, [field]: value }).success).toBe(false);
    }
  });

  it("refuse un rattachement ou une date non textuels", () => {
    expect(maintenanceSchema.safeParse({ ...maintenance, propertyId: 1 }).success).toBe(false);
    expect(maintenanceSchema.safeParse({ ...maintenance, plannedAt: null }).success).toBe(false);
  });
});

describe("maintenanceUpdateSchema", () => {
  it("accepte une mise à jour sans champ de création requis", () => {
    expect(maintenanceUpdateSchema.parse({ id: "M-FICTIF-001" })).toEqual({ id: "M-FICTIF-001" });
  });

  it("conserve une mise à jour partielle avec un coût nul", () => {
    const update = { id: "M-FICTIF-001", status: "Terminé", costReal: 0 };
    expect(maintenanceUpdateSchema.parse(update)).toEqual(update);
  });

  it.each([undefined, "", null, 1])("exige un identifiant textuel non vide : %s", (id) => {
    expect(maintenanceUpdateSchema.safeParse({ id }).success).toBe(false);
  });

  it("valide les champs présents et retire les champs étrangers", () => {
    expect(maintenanceUpdateSchema.safeParse({ id: "M-FICTIF-001", category: "" }).success).toBe(false);
    expect(maintenanceUpdateSchema.safeParse({ id: "M-FICTIF-001", costReal: -1 }).success).toBe(false);
    expect(maintenanceUpdateSchema.safeParse({ id: "M-FICTIF-001", status: "Inconnu" }).success).toBe(false);
    expect(maintenanceUpdateSchema.parse({ id: "M-FICTIF-001", ignored: true })).toEqual({ id: "M-FICTIF-001" });
  });
});
