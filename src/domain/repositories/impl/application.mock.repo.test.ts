import { describe, expect, it, vi } from "vitest";
import type { Application } from "@/domain/types";
import { applicationMockRepo } from "./application.mock.repo";

// Le module de données de démonstration n'est jamais chargé par ces tests.
vi.mock("@/lib/mock/data", () => {
  const base = {
    fullName: "Candidature fictive",
    submittedAt: "2026-01-15",
    createdAt: "2026-01-15T10:00:00Z",
    updatedAt: "2026-01-15T10:00:00Z",
  };
  return {
    applications: [
      { ...base, id: "A-FICTIF-03", unitId: "U-FICTIF-01", status: "Refusé" },
      { ...base, id: "A-FICTIF-01", unitId: "U-FICTIF-02", status: "Approuvé" },
      { ...base, id: "A-FICTIF-04", unitId: "U-FICTIF-01-suite", status: "Nouveau" },
      { ...base, id: "A-FICTIF-02", unitId: "U-FICTIF-01", status: "En analyse" },
    ] satisfies Application[],
  };
});

describe("applicationMockRepo — recherches en lecture", () => {
  it("liste les candidatures dans leur ordre initial", async () => {
    expect((await applicationMockRepo.list()).map(({ id }) => id)).toEqual([
      "A-FICTIF-03", "A-FICTIF-01", "A-FICTIF-04", "A-FICTIF-02",
    ]);
  });

  it("retrouve une candidature située après le premier élément", async () => {
    const application = await applicationMockRepo.getById("A-FICTIF-02");
    expect(application?.id).toBe("A-FICTIF-02");
    expect(application?.status).toBe("En analyse");
  });

  it.each(["", "A-FICTIF", "A-FICTIF-99"])("renvoie null pour l'identifiant absent %j", async (id) => {
    expect(await applicationMockRepo.getById(id)).toBeNull();
  });

  it("filtre par lot exact, conserve l'ordre et inclut les différents statuts", async () => {
    expect((await applicationMockRepo.getByUnitId("U-FICTIF-01")).map(({ id }) => id)).toEqual([
      "A-FICTIF-03", "A-FICTIF-02",
    ]);
  });

  it("distingue un identifiant de lot plus long partageant le même préfixe", async () => {
    expect((await applicationMockRepo.getByUnitId("U-FICTIF-01-suite")).map(({ id }) => id)).toEqual([
      "A-FICTIF-04",
    ]);
  });

  it.each(["", "U-FICTIF-99"])("renvoie une liste vide pour le lot absent %j", async (unitId) => {
    expect(await applicationMockRepo.getByUnitId(unitId)).toHaveLength(0);
  });

  it("ne réduit pas la liste source après plusieurs recherches", async () => {
    await applicationMockRepo.getByUnitId("U-FICTIF-02");
    await applicationMockRepo.getByUnitId("U-FICTIF-99");
    expect((await applicationMockRepo.list()).map(({ id }) => id)).toEqual([
      "A-FICTIF-03", "A-FICTIF-01", "A-FICTIF-04", "A-FICTIF-02",
    ]);
  });
});
