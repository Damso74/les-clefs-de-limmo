import { describe, expect, it, vi } from "vitest";
import type { Unit } from "@/domain/types";
import { unitMockRepo } from "./unit.mock.repo";

// Aucun import du jeu de démonstration : seuls ces trois lots sont chargés.
vi.mock("@/lib/mock/data", () => {
  const timestamps = {
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-01-01T00:00:00Z",
  };
  return {
    units: [
      { ...timestamps, id: "U-FICTIF-2", propertyId: "P-FICTIF-1", label: "Lot B fictif", type: "T2", status: "Occupé" },
      { ...timestamps, id: "U-FICTIF-20", propertyId: "P-FICTIF-10", label: "Lot voisin fictif", type: "Garage", status: "Vacant" },
      { ...timestamps, id: "U-FICTIF-1", propertyId: "P-FICTIF-1", label: "Lot A fictif", type: "Studio", status: "En travaux" },
    ] satisfies Unit[],
  };
});

describe("unitMockRepo — recherches en lecture", () => {
  it("liste tous les lots dans leur ordre initial", async () => {
    expect((await unitMockRepo.list()).map((unit) => unit.id)).toEqual([
      "U-FICTIF-2", "U-FICTIF-20", "U-FICTIF-1",
    ]);
  });

  it("retrouve un identifiant exact malgré un préfixe commun", async () => {
    const unit = await unitMockRepo.getById("U-FICTIF-2");
    expect(unit?.id).toBe("U-FICTIF-2");
    expect(unit?.label).toBe("Lot B fictif");
  });

  it.each(["U-FICTIF", "U-ABSENT", ""])("renvoie null pour l'identifiant absent %j", async (id) => {
    expect(await unitMockRepo.getById(id)).toBeNull();
  });

  it("filtre par bien exact, conserve l'ordre et inclut tous les statuts", async () => {
    const result = await unitMockRepo.getByPropertyId("P-FICTIF-1");
    expect(result.map((unit) => unit.id)).toEqual(["U-FICTIF-2", "U-FICTIF-1"]);
    expect(result.map((unit) => unit.status)).toEqual(["Occupé", "En travaux"]);
  });

  it("renvoie une liste vide pour un bien sans lot", async () => {
    expect(await unitMockRepo.getByPropertyId("P-ABSENT")).toHaveLength(0);
  });

  it("enchaîne les filtres sans réduire la collection source", async () => {
    await unitMockRepo.getByPropertyId("P-FICTIF-1");
    await unitMockRepo.getByPropertyId("P-ABSENT");
    expect((await unitMockRepo.getByPropertyId("P-FICTIF-10")).map((unit) => unit.id)).toEqual(["U-FICTIF-20"]);
    expect(await unitMockRepo.list()).toHaveLength(3);
  });
});
