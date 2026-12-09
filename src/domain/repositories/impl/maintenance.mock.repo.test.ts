import { describe, expect, it, vi } from "vitest";
import type { Maintenance } from "@/domain/types";
import { maintenanceMockRepo } from "./maintenance.mock.repo";

vi.mock("@/lib/mock/data", () => {
  const base = {
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-01-01T00:00:00Z",
    category: "Catégorie fictive",
    description: "Intervention fictive",
  };
  return {
    maintenance: [
      { ...base, id: "W-FICTIF-2", propertyId: "P-FICTIF-1", status: "Planifié" },
      { ...base, id: "W-FICTIF-20", unitId: "U-FICTIF-1", status: "En cours" },
      { ...base, id: "W-FICTIF-1", propertyId: "P-FICTIF-1", unitId: "U-FICTIF-1", status: "Terminé" },
      { ...base, id: "W-FICTIF-3", propertyId: "P-FICTIF-10", unitId: "U-FICTIF-10", status: "Annulé" },
      { ...base, id: "W-FICTIF-4", status: "Planifié" },
    ] satisfies Maintenance[],
  };
});

describe("maintenanceMockRepo — rattachements des travaux", () => {
  it("retrouve l'intervention exacte sans confondre les préfixes", async () => {
    const item = await maintenanceMockRepo.getById("W-FICTIF-2");
    expect(item?.id).toBe("W-FICTIF-2");
    expect(item?.status).toBe("Planifié");
  });

  it.each(["W-FICTIF", "W-ABSENT", ""])("renvoie null pour l'identifiant absent %j", async (id) => {
    expect(await maintenanceMockRepo.getById(id)).toBeNull();
  });

  it("sélectionne le bien exact, avec ou sans lot, indépendamment du statut", async () => {
    expect((await maintenanceMockRepo.getByPropertyId("P-FICTIF-1")).map((item) => item.id)).toEqual([
      "W-FICTIF-2", "W-FICTIF-1",
    ]);
  });

  it("sélectionne le lot exact, avec ou sans bien", async () => {
    expect((await maintenanceMockRepo.getByUnitId("U-FICTIF-1")).map((item) => item.id)).toEqual([
      "W-FICTIF-20", "W-FICTIF-1",
    ]);
  });

  it("renvoie une liste vide pour les rattachements absents", async () => {
    expect(await maintenanceMockRepo.getByPropertyId("P-ABSENT")).toHaveLength(0);
    expect(await maintenanceMockRepo.getByUnitId("U-ABSENT")).toHaveLength(0);
  });

  it("les filtres conservent aussi les interventions sans rattachement dans la liste complète", async () => {
    await maintenanceMockRepo.getByPropertyId("P-FICTIF-1");
    await maintenanceMockRepo.getByUnitId("U-FICTIF-1");
    expect((await maintenanceMockRepo.list()).map((item) => item.id)).toEqual([
      "W-FICTIF-2", "W-FICTIF-20", "W-FICTIF-1", "W-FICTIF-3", "W-FICTIF-4",
    ]);
  });
});
