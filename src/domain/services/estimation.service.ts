/**
 * Estimation « 30 secondes » à partir des ventes DVF géolocalisées (data.gouv).
 *
 * Fonctions pures : aucune I/O ici, pour pouvoir tester le calcul de fourchette.
 * On ne renvoie jamais de transaction individuelle : uniquement des agrégats.
 */

export type PropertyKind = "Maison" | "Appartement";

/** Une vente retenue (interne au serveur, jamais exposée telle quelle). */
export interface Sale {
  year: number;
  pricePerM2: number;
  kind: PropertyKind;
  lat: number;
  lon: number;
}

export interface YearTrend {
  year: number;
  medianPerM2: number;
  count: number;
}

export interface EstimateResult {
  /** Nombre de ventes utilisées après filtrage des valeurs aberrantes. */
  salesUsed: number;
  /** Ventes écartées comme aberrantes. */
  outliersRemoved: number;
  q1PerM2: number;
  medianPerM2: number;
  q3PerM2: number;
  totalLow: number;
  totalMedian: number;
  totalHigh: number;
  trend: YearTrend[];
  /** Évolution en % de la médiane entre la 1re et la dernière année fiables, ou null. */
  trendPct: number | null;
}

/** En dessous, on refuse d'afficher une estimation (trop peu de ventes). */
export const MIN_SALES = 5;
/** Nombre minimal de ventes pour qu'une année compte dans la tendance. */
export const MIN_SALES_PER_YEAR = 3;
/** Bornes absolues de plausibilité du prix au m² (€). */
export const PRICE_M2_BOUNDS = { min: 300, max: 30_000 } as const;
export const MIN_SURFACE_M2 = 9;

// ---------------------------------------------------------------------------
// Statistiques
// ---------------------------------------------------------------------------

/** Quantile par interpolation linéaire (méthode R-7, comme Excel QUARTILE.INC). */
export function quantile(values: number[], q: number): number {
  if (values.length === 0) throw new Error("quantile: liste vide");
  if (q < 0 || q > 1) throw new Error("quantile: q hors [0,1]");
  const sorted = [...values].sort((a, b) => a - b);
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}

export function median(values: number[]): number {
  return quantile(values, 0.5);
}

/**
 * Filtre de Tukey : écarte les valeurs hors [Q1 - k·IQR ; Q3 + k·IQR].
 * Avec moins de 4 valeurs, on ne filtre pas (quartiles non significatifs).
 */
export function filterOutliers(values: number[], k = 1.5): number[] {
  if (values.length < 4) return [...values];
  const q1 = quantile(values, 0.25);
  const q3 = quantile(values, 0.75);
  const iqr = q3 - q1;
  const lo = q1 - k * iqr;
  const hi = q3 + k * iqr;
  return values.filter((v) => v >= lo && v <= hi);
}

// ---------------------------------------------------------------------------
// Géographie
// ---------------------------------------------------------------------------

/** Distance en mètres entre deux points (haversine). */
export function distanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6_371_000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

// ---------------------------------------------------------------------------
// Lecture DVF
// ---------------------------------------------------------------------------

/** Découpe une ligne CSV (gère les champs entre guillemets). */
export function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (quoted) {
      if (c === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (c === '"') {
        quoted = false;
      } else {
        cur += c;
      }
    } else if (c === '"') {
      quoted = true;
    } else if (c === ",") {
      out.push(cur);
      cur = "";
    } else {
      cur += c;
    }
  }
  out.push(cur);
  return out;
}

/**
 * Transforme un CSV DVF géolocalisé en ventes exploitables.
 *
 * Règles : nature « Vente » uniquement ; une mutation n'est retenue que si elle
 * porte sur exactement un local Maison ou Appartement (les dépendances sont
 * ignorées) ; sinon le prix n'est pas attribuable à un logement.
 */
export function parseDvfCsv(csv: string): Sale[] {
  const lines = csv.split(/\r?\n/).filter((l) => l.length > 0);
  if (lines.length < 2) return [];
  const header = splitCsvLine(lines[0]);
  const col = (name: string) => header.indexOf(name);
  const iId = col("id_mutation");
  const iDate = col("date_mutation");
  const iNature = col("nature_mutation");
  const iValue = col("valeur_fonciere");
  const iType = col("type_local");
  const iSurface = col("surface_reelle_bati");
  const iLon = col("longitude");
  const iLat = col("latitude");
  if ([iId, iDate, iNature, iValue, iType, iSurface, iLon, iLat].some((i) => i < 0)) {
    throw new Error("CSV DVF : colonnes attendues absentes");
  }

  interface Acc {
    date: string;
    nature: string;
    value: number;
    /** clé local -> surface, pour dédoublonner les lignes répétées par parcelle */
    locals: Map<string, { kind: PropertyKind; surface: number }>;
    lat: number;
    lon: number;
  }
  const byMutation = new Map<string, Acc>();

  for (let n = 1; n < lines.length; n++) {
    const f = splitCsvLine(lines[n]);
    const id = f[iId];
    let acc = byMutation.get(id);
    if (!acc) {
      acc = {
        date: f[iDate],
        nature: f[iNature],
        value: Number(f[iValue]),
        locals: new Map(),
        lat: Number(f[iLat]),
        lon: Number(f[iLon]),
      };
      byMutation.set(id, acc);
    }
    const type = f[iType];
    if (type === "Maison" || type === "Appartement") {
      const surface = Number(f[iSurface]);
      // Une même vente apparaît sur plusieurs lignes (une par parcelle / lot) :
      // on identifie le local par type + surface.
      const key = `${type}|${surface}`;
      acc.locals.set(key, { kind: type, surface });
    }
    if (!Number.isFinite(acc.lat) && Number.isFinite(Number(f[iLat]))) {
      acc.lat = Number(f[iLat]);
      acc.lon = Number(f[iLon]);
    }
  }

  const sales: Sale[] = [];
  byMutation.forEach((m) => {
    if (m.nature !== "Vente") return;
    if (m.locals.size !== 1) return;
    const local = Array.from(m.locals.values())[0];
    if (!(m.value > 0) || !(local.surface >= MIN_SURFACE_M2)) return;
    if (!Number.isFinite(m.lat) || !Number.isFinite(m.lon) || (m.lat === 0 && m.lon === 0)) return;
    const year = Number(m.date.slice(0, 4));
    if (!Number.isFinite(year)) return;
    sales.push({
      year,
      pricePerM2: m.value / local.surface,
      kind: local.kind,
      lat: m.lat,
      lon: m.lon,
    });
  });
  return sales;
}

// ---------------------------------------------------------------------------
// Estimation
// ---------------------------------------------------------------------------

export interface EstimateInput {
  lat: number;
  lon: number;
  kind: PropertyKind;
  radiusM: number;
  surfaceM2: number;
}

/** Ventes du bon type dans le rayon et dans les bornes de plausibilité. */
export function selectSales(sales: Sale[], input: EstimateInput): Sale[] {
  return sales.filter(
    (s) =>
      s.kind === input.kind &&
      s.pricePerM2 >= PRICE_M2_BOUNDS.min &&
      s.pricePerM2 <= PRICE_M2_BOUNDS.max &&
      distanceMeters(input.lat, input.lon, s.lat, s.lon) <= input.radiusM
  );
}

/** Médiane par année, et évolution entre la première et la dernière année fiables. */
export function computeTrend(sales: Sale[]): { trend: YearTrend[]; trendPct: number | null } {
  const byYear = new Map<number, number[]>();
  for (const s of sales) {
    const list = byYear.get(s.year) ?? [];
    list.push(s.pricePerM2);
    byYear.set(s.year, list);
  }
  const trend: YearTrend[] = Array.from(byYear.entries())
    .filter(([, v]) => v.length >= MIN_SALES_PER_YEAR)
    .map(([year, v]) => ({ year, medianPerM2: Math.round(median(v)), count: v.length }))
    .sort((a, b) => a.year - b.year);
  if (trend.length < 2) return { trend, trendPct: null };
  const first = trend[0].medianPerM2;
  const last = trend[trend.length - 1].medianPerM2;
  return { trend, trendPct: Math.round(((last - first) / first) * 1000) / 10 };
}

/**
 * Calcule la fourchette : Q1–Q3 du prix au m² après filtrage des aberrants,
 * médiane comme valeur centrale. Renvoie null s'il y a trop peu de ventes.
 */
export function computeEstimate(sales: Sale[], input: EstimateInput): EstimateResult | null {
  const selected = selectSales(sales, input);
  const prices = selected.map((s) => s.pricePerM2);
  const kept = filterOutliers(prices);
  if (kept.length < MIN_SALES) return null;

  const keptSet = new Set(kept);
  const keptSales = selected.filter((s) => keptSet.has(s.pricePerM2));

  const q1 = quantile(kept, 0.25);
  const med = median(kept);
  const q3 = quantile(kept, 0.75);
  const { trend, trendPct } = computeTrend(keptSales);

  const round = (v: number, step: number) => Math.round(v / step) * step;
  return {
    salesUsed: kept.length,
    outliersRemoved: prices.length - kept.length,
    q1PerM2: round(q1, 10),
    medianPerM2: round(med, 10),
    q3PerM2: round(q3, 10),
    totalLow: round(q1 * input.surfaceM2, 1000),
    totalMedian: round(med * input.surfaceM2, 1000),
    totalHigh: round(q3 * input.surfaceM2, 1000),
    trend,
    trendPct,
  };
}

// ---------------------------------------------------------------------------
// Validation des paramètres de l'API
// ---------------------------------------------------------------------------

export const RADII_M = [300, 500, 1000, 2000] as const;
export const SURFACE_BOUNDS = { min: 9, max: 1000 } as const;
/** Départements absents de DVF (Alsace-Moselle) et Mayotte. */
export const DVF_NOT_COVERED = ["57", "67", "68", "976"];

export interface EstimateQuery extends EstimateInput {
  citycode: string;
}

/** Département d'un code INSEE (3 caractères outre-mer, 2A/2B en Corse). */
export function departmentOf(citycode: string): string {
  return citycode.startsWith("97") ? citycode.slice(0, 3) : citycode.slice(0, 2);
}

/** Valide les paramètres de requête ; renvoie null si l'un est invalide. */
export function parseEstimateQuery(get: (name: string) => string | null): EstimateQuery | null {
  const num = (name: string) => {
    const raw = get(name);
    return raw === null || raw.trim() === "" ? NaN : Number(raw);
  };
  const lat = num("lat");
  const lon = num("lon");
  const radiusM = num("radius");
  const surfaceM2 = num("surface");
  const citycode = get("citycode") ?? "";
  const kind = get("kind");
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
  if (!/^(\d{5}|2[AB]\d{3})$/.test(citycode)) return null;
  if (kind !== "Maison" && kind !== "Appartement") return null;
  if (!(RADII_M as readonly number[]).includes(radiusM)) return null;
  if (!(surfaceM2 >= SURFACE_BOUNDS.min && surfaceM2 <= SURFACE_BOUNDS.max)) return null;
  return { lat, lon, citycode, kind, radiusM, surfaceM2 };
}
