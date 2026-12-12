import { describe, expect, it } from "vitest";
import { paymentSchema, paymentUpdateSchema } from "./payment.schema";

const payment = {
  leaseId: "L1",
  period: "2026-02",
  dueDate: "2026-02-05",
  amountDue: 500,
  amountPaid: 0,
};

describe("Saisie d'un paiement", () => {
  it("normalise l'option vide du formulaire en méthode non renseignée", () => {
    expect(paymentSchema.parse({ ...payment, method: "" }).method).toBeUndefined();
    expect(paymentSchema.parse(payment).method).toBeUndefined();
    expect(paymentUpdateSchema.parse({ id: "PM1", method: "" }).method).toBeUndefined();
  });

  it("conserve une méthode connue et refuse une valeur inconnue", () => {
    expect(paymentSchema.parse({ ...payment, method: "CB" }).method).toBe("CB");
    expect(paymentSchema.safeParse({ ...payment, method: "Autre" }).success).toBe(false);
  });

  it.each(["2026-00", "2026-13", "2026-2"])("rejette la période %s en création et modification", (period) => {
    expect(paymentSchema.safeParse({ ...payment, period }).success).toBe(false);
    expect(paymentUpdateSchema.safeParse({ id: "PM1", period }).success).toBe(false);
  });
});
