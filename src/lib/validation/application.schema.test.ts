import { describe, expect, it } from "vitest";
import { applicationSchema, applicationUpdateSchema } from "./application.schema";

const application = {
  unitId: "U-FICTIF-0001",
  fullName: "Candidat Entièrement Fictif",
  submittedAt: "2026-02-01",
};

describe("applicationSchema", () => {
  it("accepte une candidature minimale", () => {
    expect(applicationSchema.parse(application)).toEqual(application);
  });

  it("conserve les renseignements facultatifs d'une candidature", () => {
    const complete = {
      ...application,
      phone: "TELEPHONE-FICTIF",
      email: "candidat@example.invalid",
      netMonthlyIncome: 1500,
      hasGuarantor: false,
      notes: "Candidature fictive",
    };
    expect(applicationSchema.parse(complete)).toEqual(complete);
  });

  it.each(["unitId", "fullName", "submittedAt"] as const)("exige le champ %s", (field) => {
    expect(applicationSchema.safeParse({ ...application, [field]: "" }).success).toBe(false);
    expect(applicationSchema.safeParse({ ...application, [field]: undefined }).success).toBe(false);
  });

  it("accepte une adresse électronique vide", () => {
    expect(applicationSchema.safeParse({ ...application, email: "" }).success).toBe(true);
  });

  it("refuse une adresse électronique mal formée", () => {
    expect(applicationSchema.safeParse({ ...application, email: "invalide" }).success).toBe(false);
  });

  it("accepte un revenu nul", () => {
    expect(applicationSchema.safeParse({ ...application, netMonthlyIncome: 0 }).success).toBe(true);
  });

  it.each([-1, "1500", NaN])("refuse le revenu invalide %s", (netMonthlyIncome) => {
    expect(applicationSchema.safeParse({ ...application, netMonthlyIncome }).success).toBe(false);
  });

  it("accepte les deux valeurs booléennes du garant", () => {
    for (const hasGuarantor of [true, false]) {
      expect(applicationSchema.safeParse({ ...application, hasGuarantor }).success).toBe(true);
    }
  });

  it("ne convertit pas implicitement une chaîne en présence de garant", () => {
    expect(applicationSchema.safeParse({ ...application, hasGuarantor: "false" }).success).toBe(false);
  });
});

describe("applicationUpdateSchema", () => {
  it("accepte un identifiant seul", () => {
    expect(applicationUpdateSchema.parse({ id: "A-FICTIF-0001" })).toEqual({ id: "A-FICTIF-0001" });
  });

  it("accepte une mise à jour du revenu sans les champs de création", () => {
    expect(applicationUpdateSchema.parse({ id: "A-FICTIF-0001", netMonthlyIncome: 0 })).toEqual({
      id: "A-FICTIF-0001",
      netMonthlyIncome: 0,
    });
  });

  it("exige un identifiant non vide", () => {
    expect(applicationUpdateSchema.safeParse({}).success).toBe(false);
    expect(applicationUpdateSchema.safeParse({ id: "" }).success).toBe(false);
  });

  it("valide aussi les champs renseignés lors d'une mise à jour", () => {
    expect(applicationUpdateSchema.safeParse({ id: "A-FICTIF-0001", netMonthlyIncome: -1 }).success).toBe(false);
    expect(applicationUpdateSchema.safeParse({ id: "A-FICTIF-0001", email: "invalide" }).success).toBe(false);
  });
});
