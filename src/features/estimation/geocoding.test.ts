import { afterEach, describe, expect, it, vi } from "vitest";
import { findAddresses } from "./geocoding";

const primary = "https://api-adresse.data.gouv.fr/search/";
const fallback = "https://data.geopf.fr/geocodage/search";

function response(features: unknown[]): Response {
  return new Response(JSON.stringify({ type: "FeatureCollection", features }), {
    headers: { "Content-Type": "application/json" },
  });
}

function feature(id: string, label: string, score = 0.9) {
  return {
    type: "Feature",
    geometry: { type: "Point", coordinates: [6.1, 45.9] },
    properties: { id, label, score },
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("findAddresses", () => {
  it("interroge l'API Adresse et préserve plusieurs choix sans choisir à la place de l'utilisateur", async () => {
    const fetchMock = vi.fn(async (input: URL) => {
      const url = new URL(String(input));
      expect(`${url.origin}${url.pathname}`).toBe(primary);
      expect(url.searchParams.get("q")).toBe("1 rue de l'Église Les Clefs");
      expect(url.searchParams.get("limit")).toBe("5");
      return response([
        feature("74080_1", "1 Rue de l'Église 74230 Les Clefs", 0.95),
        feature("74080_2", "1 Chemin de l'Église 74230 Les Clefs", 0.7),
      ]);
    });
    vi.stubGlobal("fetch", fetchMock);
    const result = await findAddresses("1 rue de l'Église Les Clefs", new AbortController().signal);
    expect(result.source).toBe(primary);
    expect(result.addresses).toEqual([
      { id: "74080_1", label: "1 Rue de l'Église 74230 Les Clefs", score: 0.95, longitude: 6.1, latitude: 45.9 },
      { id: "74080_2", label: "1 Chemin de l'Église 74230 Les Clefs", score: 0.7, longitude: 6.1, latitude: 45.9 },
    ]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("utilise le relais IGN et son GeoJSON si l'API Adresse échoue", async () => {
    const urls: string[] = [];
    vi.stubGlobal("fetch", vi.fn(async (input: URL) => {
      const url = new URL(String(input));
      urls.push(`${url.origin}${url.pathname}`);
      return urls.length === 1
        ? new Response("Indisponible", { status: 503 })
        : response([feature("74080_1", "Les Clefs")]);
    }));
    const result = await findAddresses("Les Clefs", new AbortController().signal);
    expect(urls).toEqual([primary, fallback]);
    expect(result.source).toBe(fallback);
    expect(result.addresses[0]).toMatchObject({ label: "Les Clefs", latitude: 45.9, longitude: 6.1 });
  });

  it("utilise aussi le relais si le format primaire est invalide", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ features: [{ geometry: null }] })))
      .mockResolvedValueOnce(response([feature("74080_1", "Les Clefs")]));
    vi.stubGlobal("fetch", fetchMock);
    expect((await findAddresses("Les Clefs", new AbortController().signal)).source).toBe(fallback);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("conserve une recherche sans résultat, sans inventer d'adresse", async () => {
    const fetchMock = vi.fn(async () => response([]));
    vi.stubGlobal("fetch", fetchMock);
    expect(await findAddresses("Adresse introuvable", new AbortController().signal))
      .toEqual({ addresses: [], source: primary });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("signale l'indisponibilité si les deux services échouent", async () => {
    const fetchMock = vi.fn(async () => { throw new TypeError("Network error"); });
    vi.stubGlobal("fetch", fetchMock);
    await expect(findAddresses("Les Clefs", new AbortController().signal))
      .rejects.toThrow("recherche d'adresse est indisponible");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("ne déclenche pas le relais après une annulation utilisateur", async () => {
    const controller = new AbortController();
    const fetchMock = vi.fn(async () => {
      controller.abort();
      throw new DOMException("Aborted", "AbortError");
    });
    vi.stubGlobal("fetch", fetchMock);
    await expect(findAddresses("Les Clefs", controller.signal)).rejects.toThrow("indisponible");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
