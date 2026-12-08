import { z } from "zod";
import { type Coordinates, type Sale, distanceMeters } from "./calculations";

export const DVF_SOURCE = {
  name: "DVF géolocalisées · DGFiP / data.gouv.fr",
  url: "https://www.data.gouv.fr/datasets/demandes-de-valeurs-foncieres-geolocalisees",
  publishedAt: "2026-10-20",
  coverage: "2022–2026 ; 2026 limité au premier semestre (30 juin).",
} as const;

export const DVF_RESOURCES = [
  { year: 2022, id: "8e32f824-9382-40b3-b0f5-3997aa4c4351" },
  { year: 2023, id: "c7cc1608-2e27-4754-8f59-54391ef363c6" },
  { year: 2024, id: "e7421d40-c719-459c-a942-38d3a0a23fdf" },
  { year: 2025, id: "b3a0c6d2-2a5a-45a3-81a8-9e860caf5e14" },
  { year: 2026, id: "4fa87df4-ac08-447f-8460-2daed16c2cfb" },
] as const;

export class EstimationError extends Error {
  constructor(message: string, public readonly status = 503) {
    super(message);
    this.name = "EstimationError";
  }
}

const numeric = z.union([z.number(), z.string()]).nullable();
export const dvfRowSchema = z.object({
  id_mutation: z.string().regex(/^\d{4}-\d+$/),
  date_mutation: z.string(),
  numero_disposition: z.union([z.number(), z.string()]),
  nature_mutation: z.string(),
  valeur_fonciere: numeric,
  type_local: z.string().nullable(),
  surface_reelle_bati: numeric,
  latitude: numeric,
  longitude: numeric,
  id_parcelle: z.string(),
});
export type DvfRow = z.infer<typeof dvfRowSchema>;

function numberOrNaN(value: string | number | null): number {
  return value === null || (typeof value === "string" && !value.trim())
    ? NaN
    : Number(value);
}

/** Périmètre volontairement conservateur : un logement, une parcelle, une disposition. */
export function normalizeMutations(rows: DvfRow[]): { sales: Sale[]; excludedMutations: number } {
  const groups = new Map<string, DvfRow[]>();
  for (const row of rows) {
    const group = groups.get(row.id_mutation) ?? [];
    group.push(row);
    groups.set(row.id_mutation, group);
  }
  const sales: Sale[] = [];
  for (const [id, group] of Array.from(groups)) {
    const housing = group.filter((row) => row.type_local === "Appartement" || row.type_local === "Maison");
    if (housing.length !== 1) continue;
    const home = housing[0];
    const value = numberOrNaN(home.valeur_fonciere);
    const surface = numberOrNaN(home.surface_reelle_bati);
    const latitude = numberOrNaN(home.latitude);
    const longitude = numberOrNaN(home.longitude);
    const parsedDate = new Date(`${home.date_mutation}T00:00:00.000Z`);
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(home.date_mutation) ||
      !Number.isFinite(parsedDate.getTime()) ||
      parsedDate.toISOString().slice(0, 10) !== home.date_mutation ||
      !Number.isFinite(value) || value <= 0 ||
      !Number.isFinite(surface) || surface <= 0 ||
      !Number.isFinite(latitude) || Math.abs(latitude) > 90 ||
      !Number.isFinite(longitude) || Math.abs(longitude) > 180 ||
      !home.id_parcelle.trim() ||
      group.some((row) =>
        row.nature_mutation !== "Vente" ||
        row.date_mutation !== home.date_mutation ||
        numberOrNaN(row.valeur_fonciere) !== value ||
        String(row.numero_disposition) !== String(home.numero_disposition) ||
        row.id_parcelle !== home.id_parcelle ||
        ![null, "Dépendance", "Appartement", "Maison"].includes(row.type_local),
      )
    ) continue;
    sales.push({ id, date: home.date_mutation, type: home.type_local as Sale["type"], value, surface, latitude, longitude });
  }
  return { sales, excludedMutations: groups.size - sales.length };
}

/** Lecture bornée, sans cache disque ni fichier national. */
export async function fetchPublicJson(url: URL, signal: AbortSignal): Promise<unknown> {
  const timeout = AbortSignal.timeout(8_000);
  const response = await fetch(url, {
    signal: AbortSignal.any([signal, timeout]),
    cache: "no-store",
    headers: { Accept: "application/json" },
  });
  if (!response.ok) {
    await response.body?.cancel();
    throw new EstimationError("Le service public est indisponible ou limite les requêtes. Réessayez plus tard.");
  }
  const reader = response.body?.getReader();
  if (!reader) throw new EstimationError("Le service public a renvoyé une réponse vide.");
  const decoder = new TextDecoder();
  let bytes = 0;
  let content = "";
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > 2 * 1024 * 1024) {
        throw new EstimationError("Réponse trop volumineuse pour ce prototype. Aucun résultat partiel n'est affiché.", 422);
      }
      content += decoder.decode(value, { stream: true });
    }
    content += decoder.decode();
    return JSON.parse(content);
  } finally {
    await reader.cancel();
    reader.releaseLock();
  }
}

const pageSchema = z.object({
  data: z.array(dvfRowSchema),
  meta: z.object({ total: z.number().int().nonnegative() }),
});

async function readRows(resource: string, filters: Record<string, string>, signal: AbortSignal): Promise<DvfRow[]> {
  const rows: DvfRow[] = [];
  let expectedTotal: number | undefined;
  // 10 pages de 200 lignes maximum par requête filtrée, jamais de troncature silencieuse.
  for (let page = 1; page <= 10; page++) {
    const url = new URL(`https://tabular-api.data.gouv.fr/api/resources/${resource}/data/`);
    url.search = new URLSearchParams({ ...filters, page: String(page), page_size: "200" }).toString();
    const parsed = pageSchema.safeParse(await fetchPublicJson(url, signal));
    if (!parsed.success) throw new EstimationError("Le format des données DVF a changé. Aucun calcul n'a été effectué.");
    const result = parsed.data;
    if (result.meta.total > 2_000) {
      throw new EstimationError("Secteur trop dense pour ce prototype (plus de 2 000 lignes par requête). Aucun résultat partiel n'est affiché.", 422);
    }
    if (expectedTotal !== undefined && expectedTotal !== result.meta.total) {
      throw new EstimationError("Les données ont changé pendant la recherche. Veuillez recommencer.");
    }
    expectedTotal = result.meta.total;
    rows.push(...result.data);
    if (rows.length === expectedTotal) return rows;
    if (!result.data.length || rows.length > expectedTotal) break;
  }
  throw new EstimationError("La pagination DVF est incomplète. Aucun résultat partiel n'est affiché.");
}

export function boundingBox(center: Coordinates): Record<string, string> {
  // Une marge de 2 m couvre les arrondis ; la distance exacte est filtrée ensuite.
  const latitudeDelta = (502 / 6_371_008.8) * (180 / Math.PI);
  const longitudeDelta = latitudeDelta / Math.cos((center.latitude * Math.PI) / 180);
  return {
    latitude__greater: String(center.latitude - latitudeDelta),
    latitude__less: String(center.latitude + latitudeDelta),
    longitude__greater: String(center.longitude - longitudeDelta),
    longitude__less: String(center.longitude + longitudeDelta),
  };
}

export async function loadNearbySales(center: Coordinates, signal: AbortSignal) {
  const sales: Sale[] = [];
  let excludedMutations = 0;
  for (const resource of DVF_RESOURCES) {
    const nearby = await readRows(resource.id, boundingBox(center), signal);
    const candidateIds = Array.from(new Set(nearby.filter((row) => {
      if (row.type_local !== "Appartement" && row.type_local !== "Maison") return false;
      const point = { latitude: numberOrNaN(row.latitude), longitude: numberOrNaN(row.longitude) };
      return Number.isFinite(point.latitude) && Math.abs(point.latitude) <= 90 &&
        Number.isFinite(point.longitude) && Math.abs(point.longitude) <= 180 &&
        distanceMeters(center, point) <= 500;
    }).map((row) => row.id_mutation)));
    if (candidateIds.length > 400) {
      throw new EstimationError("Secteur trop dense pour ce prototype (plus de 400 mutations par année). Aucun résultat partiel n'est affiché.", 422);
    }
    for (let start = 0; start < candidateIds.length; start += 40) {
      const ids = candidateIds.slice(start, start + 40);
      // Recharger hors rectangle pour déceler aussi les locaux/parcelles éloignés de la même vente.
      const complete = await readRows(resource.id, { id_mutation__in: ids.join(",") }, signal);
      const expectedIds = new Set(ids);
      const actualIds = new Set(complete.map((row) => row.id_mutation));
      if (actualIds.size !== expectedIds.size || Array.from(actualIds).some((id) => !expectedIds.has(id))) {
        throw new EstimationError("Le détail de certaines mutations manque. Aucun résultat partiel n'est affiché.");
      }
      const normalized = normalizeMutations(complete);
      // Défense contre une ressource dont le millésime aurait changé.
      if (complete.some((row) => !row.date_mutation.startsWith(`${resource.year}-`))) {
        throw new EstimationError("Le millésime des données DVF ne correspond plus à la source configurée.");
      }
      sales.push(...normalized.sales);
      excludedMutations += normalized.excludedMutations;
    }
  }
  return { sales, excludedMutations };
}
