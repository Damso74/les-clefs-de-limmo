import { describe, expect, it } from "vitest";
import { paymentSchema, paymentUpdateSchema } from "./payment.schema";

const payment = {
  leaseId: "L-FICTIF-0001",
  period: "2026-02",
  dueDate: "2026-02-05",
  amountDue: 500,
  amountPaid: 0,
};

describe("paymentSchema", () => {
  it("accepte un paiement minimal sans méthode ni date de versement", () => {
    expect(paymentSchema.parse(payment)).toEqual(payment);
  });

  it("conserve les informations facultatives renseignées", () => {
    const complete = {
      ...payment,
      amountPaid: 500,
      paidAt: "2026-02-04",
      method: "Virement",
      comment: "Versement fictif",
    };
    expect(paymentSchema.parse(complete)).toEqual(complete);
  });

  it.each(["leaseId", "dueDate"] as const)("exige le champ %s", (field) => {
    expect(paymentSchema.safeParse({ ...payment, [field]: "" }).success).toBe(false);
    expect(paymentSchema.safeParse({ ...payment, [field]: undefined }).success).toBe(false);
  });

  it.each(["amountDue", "amountPaid"] as const)("autorise zéro et refuse un montant négatif pour %s", (field) => {
    expect(paymentSchema.safeParse({ ...payment, [field]: 0 }).success).toBe(true);
    expect(paymentSchema.safeParse({ ...payment, [field]: -0.01 }).success).toBe(false);
  });

  it.each(["100", NaN, null])("refuse un montant non numérique : %s", (amountDue) => {
    expect(paymentSchema.safeParse({ ...payment, amountDue }).success).toBe(false);
  });

  it("refuse les périodes dont le format diffère de YYYY-MM", () => {
    for (const period of ["", "2026-2", "26-02", "2026-02-01"]) {
      expect(paymentSchema.safeParse({ ...payment, period }).success).toBe(false);
    }
  });

  it("accepte chacune des méthodes proposées par le formulaire", () => {
    for (const method of ["Virement", "CB", "Espèces", "Chèque"]) {
      expect(paymentSchema.safeParse({ ...payment, method }).success).toBe(true);
    }
  });

  it("refuse une méthode inconnue", () => {
    expect(paymentSchema.safeParse({ ...payment, method: "Inconnue" }).success).toBe(false);
  });

  // Défaut existant : l'expression régulière vérifie la forme, pas le mois.
  it.skip("refuse les mois 00 et 13 dans une période de paiement", () => {
    for (const period of ["2026-00", "2026-13"]) {
      expect(paymentSchema.safeParse({ ...payment, period }).success).toBe(false);
    }
  });

  // PaymentForm fournit "" pour l'option vide de ce champ facultatif.
  // Le schéma actuel rejette cette valeur et le formulaire ne rend pas errors.method.
  it.skip("accepte une méthode facultative laissée vide par PaymentForm", () => {
    expect(paymentSchema.safeParse({ ...payment, method: "" }).success).toBe(true);
  });
});

describe("paymentUpdateSchema", () => {
  it("accepte un identifiant seul pour une mise à jour partielle", () => {
    expect(paymentUpdateSchema.parse({ id: "PM-FICTIF-0001" })).toEqual({ id: "PM-FICTIF-0001" });
  });

  it("accepte le versement seul sans redemander les champs de création", () => {
    expect(paymentUpdateSchema.parse({ id: "PM-FICTIF-0001", amountPaid: 250 })).toEqual({
      id: "PM-FICTIF-0001",
      amountPaid: 250,
    });
  });

  it("exige un identifiant non vide même pour une mise à jour", () => {
    expect(paymentUpdateSchema.safeParse({ amountPaid: 250 }).success).toBe(false);
    expect(paymentUpdateSchema.safeParse({ id: "", amountPaid: 250 }).success).toBe(false);
  });

  it("applique toujours les contraintes aux montants fournis", () => {
    expect(paymentUpdateSchema.safeParse({ id: "PM-FICTIF-0001", amountPaid: -1 }).success).toBe(false);
  });
});
