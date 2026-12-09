import { describe, expect, it, vi } from "vitest";
import type { Contract } from "@/domain/types";
import { contractMockRepo } from "./contract.mock.repo";

vi.mock("@/lib/mock/data", () => {
  const base = {
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-01-01T00:00:00Z",
    vendor: "Prestataire fictif",
  };
  return {
    contracts: [
      { ...base, id: "C-FICTIF-2", propertyId: "P-FICTIF-1", type: "Assurance" },
      { ...base, id: "C-FICTIF-20", unitId: "U-FICTIF-1", type: "Entretien" },
      { ...base, id: "C-FICTIF-1", propertyId: "P-FICTIF-1", unitId: "U-FICTIF-1", type: "HP" },
      { ...base, id: "C-FICTIF-3", propertyId: "P-FICTIF-10", unitId: "U-FICTIF-10", type: "Syndic" },
      { ...base, id: "C-FICTIF-4", type: "Autre" },
    ] satisfies Contract[],
  };
});

describe("contractMockRepo — rattachements des contrats", () => {
  it("retrouve le contrat exact sans confondre les préfixes", async () => {
    const contract = await contractMockRepo.getById("C-FICTIF-2");
    expect(contract?.id).toBe("C-FICTIF-2");
    expect(contract?.type).toBe("Assurance");
  });

  it.each(["C-FICTIF", "C-ABSENT", ""])("renvoie null pour l'identifiant absent %j", async (id) => {
    expect(await contractMockRepo.getById(id)).toBeNull();
  });

  it("sélectionne les contrats du bien exact, avec ou sans lot et de types différents", async () => {
    expect((await contractMockRepo.getByPropertyId("P-FICTIF-1")).map((contract) => contract.id)).toEqual([
      "C-FICTIF-2", "C-FICTIF-1",
    ]);
  });

  it("sélectionne les contrats du lot exact, avec ou sans bien", async () => {
    expect((await contractMockRepo.getByUnitId("U-FICTIF-1")).map((contract) => contract.id)).toEqual([
      "C-FICTIF-20", "C-FICTIF-1",
    ]);
  });

  it("renvoie une liste vide pour les rattachements absents", async () => {
    expect(await contractMockRepo.getByPropertyId("P-ABSENT")).toHaveLength(0);
    expect(await contractMockRepo.getByUnitId("U-ABSENT")).toHaveLength(0);
  });

  it("les filtres conservent aussi les contrats sans rattachement dans la liste complète", async () => {
    await contractMockRepo.getByPropertyId("P-FICTIF-1");
    await contractMockRepo.getByUnitId("U-FICTIF-1");
    expect((await contractMockRepo.list()).map((contract) => contract.id)).toEqual([
      "C-FICTIF-2", "C-FICTIF-20", "C-FICTIF-1", "C-FICTIF-3", "C-FICTIF-4",
    ]);
  });
});
