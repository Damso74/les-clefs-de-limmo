import { describe, expect, it, vi } from "vitest";
import type { Lease } from "@/domain/types";
import { leaseMockRepo } from "./lease.mock.repo";

vi.mock("@/lib/mock/data", () => {
  const base = {
    startDate: "2026-01-01",
    createdAt: "2026-01-01T10:00:00Z",
    updatedAt: "2026-01-01T10:00:00Z",
  };
  return {
    leases: [
      { ...base, id: "L-FICTIF-03", unitId: "U-FICTIF-01", tenantId: "T-FICTIF-01", status: "Terminé" },
      { ...base, id: "L-FICTIF-01", unitId: "U-FICTIF-02", tenantId: "T-FICTIF-01", status: "Actif" },
      { ...base, id: "L-FICTIF-05", unitId: "U-FICTIF-01", tenantId: "T-FICTIF-02", status: "Préavis" },
      { ...base, id: "L-FICTIF-04", unitId: "U-FICTIF-01-suite", tenantId: "T-FICTIF-01-suite", status: "Actif" },
      { ...base, id: "L-FICTIF-02", unitId: "U-FICTIF-01", tenantId: "T-FICTIF-02", status: "Actif" },
      { ...base, id: "L-FICTIF-06", unitId: "U-FICTIF-03", tenantId: "T-FICTIF-03", status: "Préavis" },
    ] satisfies Lease[],
  };
});

describe("leaseMockRepo — recherches en lecture", () => {
  it("liste tous les baux dans leur ordre initial", async () => {
    expect((await leaseMockRepo.list()).map(({ id }) => id)).toEqual([
      "L-FICTIF-03", "L-FICTIF-01", "L-FICTIF-05", "L-FICTIF-04", "L-FICTIF-02", "L-FICTIF-06",
    ]);
  });

  it("retrouve un bail situé après le premier élément", async () => {
    const lease = await leaseMockRepo.getById("L-FICTIF-02");
    expect(lease?.id).toBe("L-FICTIF-02");
    expect(lease?.status).toBe("Actif");
  });

  it.each(["", "L-FICTIF", "L-FICTIF-99"])("renvoie null pour l'identifiant absent %j", async (id) => {
    expect(await leaseMockRepo.getById(id)).toBeNull();
  });

  it("sélectionne tous les statuts du lot exact dans l'ordre initial", async () => {
    expect((await leaseMockRepo.getByUnitId("U-FICTIF-01")).map(({ id }) => id)).toEqual([
      "L-FICTIF-03", "L-FICTIF-05", "L-FICTIF-02",
    ]);
  });

  it("sélectionne les baux du locataire exact même sur des lots différents", async () => {
    expect((await leaseMockRepo.getByTenantId("T-FICTIF-01")).map(({ id }) => id)).toEqual([
      "L-FICTIF-03", "L-FICTIF-01",
    ]);
  });

  it("renvoie une liste vide pour un lot sans bail", async () => {
    expect(await leaseMockRepo.getByUnitId("U-FICTIF-99")).toHaveLength(0);
  });

  it("renvoie une liste vide pour un locataire sans bail", async () => {
    expect(await leaseMockRepo.getByTenantId("T-FICTIF-99")).toHaveLength(0);
  });

  it("cherche simultanément le lot et le statut actif au-delà des premiers distracteurs", async () => {
    const lease = await leaseMockRepo.getActiveByUnitId("U-FICTIF-01");
    expect(lease?.id).toBe("L-FICTIF-02");
    expect(lease?.unitId).toBe("U-FICTIF-01");
    expect(lease?.status).toBe("Actif");
  });

  it("renvoie null pour un lot existant dont le bail est en préavis", async () => {
    expect(await leaseMockRepo.getActiveByUnitId("U-FICTIF-03")).toBeNull();
  });

  it("renvoie null lorsqu'aucun bail ne concerne le lot recherché", async () => {
    expect(await leaseMockRepo.getActiveByUnitId("U-FICTIF-99")).toBeNull();
  });

  it("préserve les baux après les recherches de lot, locataire et statut", async () => {
    await leaseMockRepo.getByUnitId("U-FICTIF-01");
    await leaseMockRepo.getByTenantId("T-FICTIF-01");
    await leaseMockRepo.getActiveByUnitId("U-FICTIF-01");
    expect((await leaseMockRepo.list()).map(({ id }) => id)).toEqual([
      "L-FICTIF-03", "L-FICTIF-01", "L-FICTIF-05", "L-FICTIF-04", "L-FICTIF-02", "L-FICTIF-06",
    ]);
  });
});
