import { describe, expect, it, vi } from "vitest";
import type { Payment } from "@/domain/types";
import { paymentMockRepo } from "./payment.mock.repo";

vi.mock("@/lib/mock/data", () => {
  const timestamps = {
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-01-01T00:00:00Z",
  };
  return {
    payments: [
      { ...timestamps, id: "PM-FICTIF-2", leaseId: "L-FICTIF-1", period: "2026-02", dueDate: "2026-02-05", amountDue: 500, amountPaid: 200 },
      { ...timestamps, id: "PM-FICTIF-20", leaseId: "L-FICTIF-2", period: "2026-02", dueDate: "2026-02-05", amountDue: 300, amountPaid: 0 },
      { ...timestamps, id: "PM-FICTIF-1", leaseId: "L-FICTIF-1", period: "2026-01", dueDate: "2026-01-05", amountDue: 500, amountPaid: 500 },
      { ...timestamps, id: "PM-FICTIF-3", leaseId: "L-FICTIF-10", period: "2027-02", dueDate: "2027-02-05", amountDue: 100, amountPaid: 100 },
    ] satisfies Payment[],
  };
});

describe("paymentMockRepo — filtres de paiements", () => {
  it("retrouve le paiement exact sans confondre les préfixes", async () => {
    const payment = await paymentMockRepo.getById("PM-FICTIF-2");
    expect(payment?.id).toBe("PM-FICTIF-2");
    expect(payment?.amountPaid).toBe(200);
  });

  it.each(["PM-FICTIF", "PM-ABSENT", ""])("renvoie null pour l'identifiant absent %j", async (id) => {
    expect(await paymentMockRepo.getById(id)).toBeNull();
  });

  it("sélectionne tous les mois du seul bail demandé, dans l'ordre initial", async () => {
    expect((await paymentMockRepo.getByLeaseId("L-FICTIF-1")).map((payment) => payment.id)).toEqual([
      "PM-FICTIF-2", "PM-FICTIF-1",
    ]);
  });

  it("sélectionne la période sur plusieurs baux quel que soit le montant payé", async () => {
    expect((await paymentMockRepo.getByPeriod("2026-02")).map((payment) => payment.id)).toEqual([
      "PM-FICTIF-2", "PM-FICTIF-20",
    ]);
  });

  it("distingue le même mois de deux années différentes", async () => {
    expect((await paymentMockRepo.getByPeriod("2027-02")).map((payment) => payment.id)).toEqual(["PM-FICTIF-3"]);
  });

  it("renvoie une liste vide pour un bail ou une période sans paiement", async () => {
    expect(await paymentMockRepo.getByLeaseId("L-ABSENT")).toHaveLength(0);
    expect(await paymentMockRepo.getByPeriod("2026-03")).toHaveLength(0);
  });

  it("conserve la collection et son ordre après plusieurs filtres", async () => {
    await paymentMockRepo.getByPeriod("2026-02");
    await paymentMockRepo.getByLeaseId("L-FICTIF-1");
    expect((await paymentMockRepo.list()).map((payment) => payment.id)).toEqual([
      "PM-FICTIF-2", "PM-FICTIF-20", "PM-FICTIF-1", "PM-FICTIF-3",
    ]);
  });
});
