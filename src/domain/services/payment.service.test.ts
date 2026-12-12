import { describe, expect, it } from "vitest";
import type { Payment } from "@/domain/types";
import { getPaymentGroups } from "./payment.service";

const asOf = "2026-02-15";
const payment: Payment = {
  id: "PM1",
  leaseId: "L1",
  period: "2026-02",
  dueDate: "2026-02-14",
  amountDue: 785,
  amountPaid: 0,
  createdAt: "2026-02-01T10:00:00Z",
  updatedAt: "2026-02-01T10:00:00Z",
};

describe("Filtres de paiement", () => {
  it("inclut les retards et les règlements partiels dans les impayés, sans doublons", () => {
    const groups = getPaymentGroups([
      { ...payment, computedStatus: "En retard" },
      { ...payment, id: "PM2", amountDue: 500, amountPaid: 250 },
    ], asOf);
    expect(groups.unpaid.map((p) => p.id)).toEqual(["PM1", "PM2"]);
    expect(groups.late).toEqual(groups.unpaid);
    expect(groups.all.map((p) => p.computedStatus)).toEqual(["En retard", "Partiel"]);
    expect(groups.outstanding).toBe(1035);
  });

  it("attend le lendemain de l'échéance pour qualifier un retard", () => {
    const groups = getPaymentGroups([
      { ...payment, dueDate: asOf },
      { ...payment, id: "PM2", dueDate: "2026-02-16", amountPaid: 10 },
    ], asOf);
    expect(groups.late).toHaveLength(0);
    expect(groups.unpaid.map((p) => p.computedStatus)).toEqual(["Non payé", "Partiel"]);
  });

  it("recalcule les statuts sans modifier la source ni compenser les soldes entre baux", () => {
    const stale: Payment = { ...payment, computedStatus: "Payé" };
    const groups = getPaymentGroups([
      stale,
      { ...payment, id: "PM2", leaseId: "L2", amountPaid: 800, computedStatus: "En retard" },
      { ...payment, id: "PM3", amountPaid: 785 },
    ], asOf);
    expect(groups.paid.map((p) => p.id)).toEqual(["PM2", "PM3"]);
    expect(groups.late.map((p) => p.id)).toEqual(["PM1"]);
    expect(groups.outstanding).toBe(785);
    expect(stale.computedStatus).toBe("Payé");
  });

  it("actualise le solde après l'ajout d'une échéance", () => {
    const settled = { ...payment, id: "PM2", amountPaid: 785 };
    expect(getPaymentGroups([settled], asOf).outstanding).toBe(0);
    const after = getPaymentGroups([settled, { ...payment, amountPaid: 784.75 }], asOf);
    expect(after.outstanding).toBe(0.25);
    expect(after.all).toHaveLength(2);
    expect(after.unpaid).toHaveLength(1);
  });
});
