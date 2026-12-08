import { afterEach, describe, expect, it, vi } from "vitest";
import {
  DVF_RESOURCES,
  EstimationError,
  fetchPublicJson,
  loadNearbySales,
  normalizeMutations,
  type DvfRow,
} from "./dvf";

const center = { latitude: 45.9, longitude: 6.1 };
const signal = () => new AbortController().signal;

function row(overrides: Partial<DvfRow> = {}): DvfRow {
  return {
    id_mutation: "2022-1",
    date_mutation: "2022-06-15",
    numero_disposition: 1,
    nature_mutation: "Vente",
    valeur_fonciere: 300_000,
    type_local: "Maison",
    surface_reelle_bati: 100,
    latitude: center.latitude,
    longitude: center.longitude,
    id_parcelle: "74080000AB0001",
    ...overrides,
  };
}

function dependency(overrides: Partial<DvfRow> = {}): DvfRow {
  return row({ type_local: "Dépendance", surface_reelle_bati: null, ...overrides });
}

function response(data: DvfRow[], total = data.length): Response {
  return new Response(JSON.stringify({ data, meta: { total } }), {
    headers: { "Content-Type": "application/json" },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("normalizeMutations", () => {
  it("normalise une vente de maison et les nombres reçus comme chaînes", () => {
    expect(normalizeMutations([row({
      valeur_fonciere: "300000.50", surface_reelle_bati: "100",
      latitude: "45.9", longitude: "6.1", numero_disposition: "1",
    })])).toEqual({
      sales: [{
        id: "2022-1", date: "2022-06-15", type: "Maison",
        value: 300_000.5, surface: 100, ...center,
      }],
      excludedMutations: 0,
    });
  });

  it("accepte une dépendance et une ligne de terrain de la même vente et parcelle", () => {
    const result = normalizeMutations([
      row(), dependency(), dependency({ type_local: null, latitude: null, longitude: null }),
    ]);
    expect(result.sales).toHaveLength(1);
    expect(result.sales[0]).toMatchObject({ value: 300_000, surface: 100 });
    expect(result.excludedMutations).toBe(0);
  });

  it("exclut une mutation avec plusieurs logements plutôt que diviser la valeur totale", () => {
    expect(normalizeMutations([row(), row({ type_local: "Appartement", surface_reelle_bati: 40 })]))
      .toEqual({ sales: [], excludedMutations: 1 });
  });

  it("exclut les mutations avec plusieurs parcelles ou dispositions", () => {
    const result = normalizeMutations([
      row(), dependency({ id_parcelle: "74080000AB0002" }),
      row({ id_mutation: "2022-2" }), dependency({ id_mutation: "2022-2", numero_disposition: 2 }),
    ]);
    expect(result).toEqual({ sales: [], excludedMutations: 2 });
  });

  it("exclut un local commercial associé et les mutations autres qu'une vente", () => {
    const result = normalizeMutations([
      row(), dependency({ type_local: "Local industriel. commercial ou assimilé" }),
      row({ id_mutation: "2022-2", nature_mutation: "Vente en l'état futur d'achèvement" }),
    ]);
    expect(result).toEqual({ sales: [], excludedMutations: 2 });
  });

  it("exclut des valeurs foncières ou dates contradictoires dans une mutation", () => {
    const result = normalizeMutations([
      row(), dependency({ valeur_fonciere: 200_000 }),
      row({ id_mutation: "2022-2" }), dependency({ id_mutation: "2022-2", date_mutation: "2022-06-16" }),
    ]);
    expect(result).toEqual({ sales: [], excludedMutations: 2 });
  });

  it("exclut dates impossibles, coordonnées invalides, valeurs et surfaces manquantes", () => {
    const invalid: Partial<DvfRow>[] = [
      { date_mutation: "2022-02-29" }, { date_mutation: "2022-13-01" },
      { date_mutation: "2022-6-15" }, { latitude: null }, { latitude: 91 },
      { longitude: "invalide" }, { longitude: -181 },
      { valeur_fonciere: null }, { valeur_fonciere: "" }, { valeur_fonciere: -1 },
      { surface_reelle_bati: null }, { surface_reelle_bati: " " }, { surface_reelle_bati: 0 },
      { id_parcelle: " " },
    ];
    const result = normalizeMutations(invalid.map((overrides, index) => row({
      id_mutation: `2022-${index + 1}`, ...overrides,
    })));
    expect(result).toEqual({ sales: [], excludedMutations: invalid.length });
  });

  it("compte les mutations exclues et conserve une vente indépendante valide", () => {
    const result = normalizeMutations([
      dependency(), row({ id_mutation: "2022-2", type_local: "Appartement" }),
    ]);
    expect(result.excludedMutations).toBe(1);
    expect(result.sales).toHaveLength(1);
    expect(result.sales[0]).toMatchObject({ id: "2022-2", type: "Appartement" });
    expect(normalizeMutations([])).toEqual({ sales: [], excludedMutations: 0 });
  });
});

describe("loadNearbySales", () => {
  it("interroge cinq millésimes par rectangle puis recharge chaque mutation entière", async () => {
    const urls: URL[] = [];
    vi.stubGlobal("fetch", vi.fn(async (input: URL) => {
      const url = new URL(String(input));
      urls.push(url);
      const resource = DVF_RESOURCES.find(({ id }) => url.pathname.includes(id));
      if (!resource) throw new Error("Ressource inattendue");
      const home = row({ id_mutation: `${resource.year}-1`, date_mutation: `${resource.year}-06-15` });
      return response([home]);
    }));

    const result = await loadNearbySales(center, signal());
    expect(result.sales.map(({ date }) => Number(date.slice(0, 4))))
      .toEqual(DVF_RESOURCES.map(({ year }) => year));
    expect(result.excludedMutations).toBe(0);
    expect(urls).toHaveLength(10);
    for (let index = 0; index < urls.length; index += 2) {
      const rectangle = urls[index].searchParams;
      expect(Number(rectangle.get("latitude__greater"))).toBeLessThan(center.latitude);
      expect(Number(rectangle.get("latitude__less"))).toBeGreaterThan(center.latitude);
      expect(Number(rectangle.get("longitude__greater"))).toBeLessThan(center.longitude);
      expect(Number(rectangle.get("longitude__less"))).toBeGreaterThan(center.longitude);
      expect(urls[index + 1].searchParams.get("id_mutation__in"))
        .toBe(`${DVF_RESOURCES[index / 2].year}-1`);
      expect(urls[index + 1].searchParams.has("latitude__greater")).toBe(false);
    }
  });

  it("ne recharge pas les ventes hors des 500 m ni les dépendances isolées", async () => {
    const fetchMock = vi.fn(async () => response([
      row({ latitude: 46 }), dependency({ id_mutation: "2022-2" }),
    ]));
    vi.stubGlobal("fetch", fetchMock);
    expect(await loadNearbySales(center, signal())).toEqual({ sales: [], excludedMutations: 0 });
    expect(fetchMock).toHaveBeenCalledTimes(5);
  });

  it("pagine par 200 lignes, y compris au rechargement du détail", async () => {
    const urls: URL[] = [];
    const firstPage = [row(), ...Array.from({ length: 199 }, () => dependency())];
    vi.stubGlobal("fetch", vi.fn(async (input: URL) => {
      const url = new URL(String(input));
      urls.push(url);
      if (!url.pathname.includes(DVF_RESOURCES[0].id)) return response([]);
      expect(url.searchParams.get("page_size")).toBe("200");
      return url.searchParams.get("page") === "1"
        ? response(firstPage, 201)
        : response([dependency()], 201);
    }));

    expect((await loadNearbySales(center, signal())).sales).toHaveLength(1);
    expect(urls.filter((url) => url.pathname.includes(DVF_RESOURCES[0].id))
      .map((url) => url.searchParams.get("page"))).toEqual(["1", "2", "1", "2"]);
  });

  it("détecte une seconde parcelle hors du rectangle dans le détail complet", async () => {
    vi.stubGlobal("fetch", vi.fn(async (input: URL) => {
      const url = new URL(String(input));
      if (!url.pathname.includes(DVF_RESOURCES[0].id)) return response([]);
      return url.searchParams.has("id_mutation__in")
        ? response([row(), dependency({ id_parcelle: "74080000AB0002", latitude: 46 })])
        : response([row()]);
    }));
    expect(await loadNearbySales(center, signal())).toEqual({ sales: [], excludedMutations: 1 });
  });

  it("refuse le résultat si le détail d'une mutation manque", async () => {
    vi.stubGlobal("fetch", vi.fn(async (input: URL) => {
      const url = new URL(String(input));
      return url.searchParams.has("id_mutation__in") ? response([]) : response([row()]);
    }));
    await expect(loadNearbySales(center, signal())).rejects.toThrow("détail de certaines mutations manque");
  });

  it("refuse plus de 2 000 lignes avant de télécharger la suite", async () => {
    const fetchMock = vi.fn(async () => response([row()], 2_001));
    vi.stubGlobal("fetch", fetchMock);
    await expect(loadNearbySales(center, signal())).rejects.toMatchObject({ status: 422 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("refuse une pagination tronquée ou dont l'effectif change", async () => {
    let calls = 0;
    vi.stubGlobal("fetch", vi.fn(async () => {
      calls++;
      return calls === 1 ? response([dependency()], 2) : response([], 2);
    }));
    await expect(loadNearbySales(center, signal())).rejects.toThrow("pagination DVF est incomplète");

    calls = 0;
    vi.stubGlobal("fetch", vi.fn(async () => {
      calls++;
      return calls === 1 ? response([dependency()], 2) : response([dependency()], 3);
    }));
    await expect(loadNearbySales(center, signal())).rejects.toThrow("données ont changé");
  });

  it("ne renvoie pas les années déjà chargées si une année suivante est indisponible", async () => {
    vi.stubGlobal("fetch", vi.fn(async (input: URL) => {
      const url = new URL(String(input));
      return url.pathname.includes(DVF_RESOURCES[0].id)
        ? response([row()])
        : new Response("Indisponible", { status: 503 });
    }));
    await expect(loadNearbySales(center, signal())).rejects.toBeInstanceOf(EstimationError);
  });

  it("refuse un schéma modifié et un millésime incorrect", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ data: [], meta: {} }))));
    await expect(loadNearbySales(center, signal())).rejects.toThrow("format des données DVF a changé");

    vi.stubGlobal("fetch", vi.fn(async () => response([row({ date_mutation: "2021-06-15" })])));
    await expect(loadNearbySales(center, signal())).rejects.toThrow("millésime des données DVF");
  });
});

describe("fetchPublicJson", () => {
  it("lit du JSON et relaie une annulation sans mettre en cache", async () => {
    const controller = new AbortController();
    const fetchMock = vi.fn(async (_url: URL, options: RequestInit) => {
      expect(options.cache).toBe("no-store");
      controller.abort();
      expect(options.signal?.aborted).toBe(true);
      return new Response(JSON.stringify({ ok: true }));
    });
    vi.stubGlobal("fetch", fetchMock);
    expect(await fetchPublicJson(new URL("https://tabular-api.data.gouv.fr/test"), controller.signal))
      .toEqual({ ok: true });
  });

  it("arrête une réponse de plus de 2 Mio sans tenter de la parser", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(new Uint8Array(2 * 1024 * 1024 + 1))));
    await expect(fetchPublicJson(new URL("https://tabular-api.data.gouv.fr/test"), signal()))
      .rejects.toMatchObject({ status: 422 });
  });
});
