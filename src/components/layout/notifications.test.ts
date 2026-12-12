import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchAlerts } from "./notifications";

const alert = {
  id: "alert-1",
  type: "payment_late",
  severity: "critical",
  title: "Loyer en retard",
  description: "Échéance dépassée",
  link: "/payments",
};

afterEach(() => vi.unstubAllGlobals());

describe("Chargement de la cloche", () => {
  it("n'interprète pas une panne HTTP comme une liste vide et accepte une nouvelle tentative", async () => {
    const request = vi.fn()
      .mockResolvedValueOnce(Response.json({ alerts: [] }, { status: 500 }))
      .mockResolvedValueOnce(Response.json({ alerts: [alert] }));
    vi.stubGlobal("fetch", request);
    const { signal } = new AbortController();
    await expect(fetchAlerts(signal)).rejects.toThrow("500");
    await expect(fetchAlerts(signal)).resolves.toEqual([alert]);
    expect(request).toHaveBeenCalledWith("/api/alerts", { signal });
  });

  it("accepte une liste réellement vide", async () => {
    vi.stubGlobal("fetch", async () => Response.json({ alerts: [] }));
    await expect(fetchAlerts(new AbortController().signal)).resolves.toEqual([]);
  });

  it.each([
    {},
    { alerts: "invalide" },
    { alerts: [null] },
    { alerts: [{ ...alert, type: "inconnu" }] },
    { alerts: [{ ...alert, severity: "inconnue" }] },
    { alerts: [{ ...alert, link: "//exemple.invalid" }] },
  ])("rejette une réponse incompatible avec les cartes (%j)", async (body) => {
    vi.stubGlobal("fetch", async () => Response.json(body));
    await expect(fetchAlerts(new AbortController().signal)).rejects.toThrow();
  });

  it("signale aussi les erreurs réseau et le contenu non JSON", async () => {
    vi.stubGlobal("fetch", vi.fn()
      .mockRejectedValueOnce(new TypeError("Hors ligne"))
      .mockResolvedValueOnce(new Response("<html>")));
    const { signal } = new AbortController();
    await expect(fetchAlerts(signal)).rejects.toThrow("Hors ligne");
    await expect(fetchAlerts(signal)).rejects.toThrow();
  });
});
