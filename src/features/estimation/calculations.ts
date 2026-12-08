export type PropertyType = "Appartement" | "Maison";

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface Sale extends Coordinates {
  id: string;
  date: string;
  type: PropertyType;
  value: number;
  surface: number;
}

export interface PriceSummary {
  count: number;
  p25: number | null;
  median: number | null;
  p75: number | null;
}

export interface TypeEstimate extends PriceSummary {
  type: PropertyType;
  trend: Array<{ year: number; count: number; median: number | null }>;
}

const EARTH_RADIUS_METERS = 6_371_008.8;
const PROPERTY_TYPES: readonly PropertyType[] = ["Appartement", "Maison"];

function validCoordinates(point: Coordinates): boolean {
  return (
    Number.isFinite(point.latitude) &&
    Math.abs(point.latitude) <= 90 &&
    Number.isFinite(point.longitude) &&
    Math.abs(point.longitude) <= 180
  );
}

/** Quantile interpolé au rang (n - 1) × p ; les valeurs non finies sont ignorées. */
export function percentile(values: number[], fraction: number): number | null {
  if (!Number.isFinite(fraction) || fraction < 0 || fraction > 1) {
    throw new RangeError("Le percentile doit être compris entre 0 et 1.");
  }

  const sorted = values.filter(Number.isFinite).sort((a, b) => a - b);
  if (sorted.length === 0) return null;

  const rank = (sorted.length - 1) * fraction;
  const lower = Math.floor(rank);
  const weight = rank - lower;
  return sorted[lower] * (1 - weight) + sorted[Math.ceil(rank)] * weight;
}

/** Distance orthodromique en mètres (formule de Haversine). */
export function distanceMeters(a: Coordinates, b: Coordinates): number {
  if (!validCoordinates(a) || !validCoordinates(b)) {
    throw new RangeError("Les coordonnées géographiques sont invalides.");
  }

  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  const latitudeDelta = radians(b.latitude - a.latitude);
  const longitudeDelta = radians(b.longitude - a.longitude);
  const haversine =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(radians(a.latitude)) *
      Math.cos(radians(b.latitude)) *
      Math.sin(longitudeDelta / 2) ** 2;
  return (
    2 * EARTH_RADIUS_METERS * Math.asin(Math.sqrt(Math.min(1, haversine)))
  );
}

function saleYear(date: string): number | null {
  if (!/^[1-9]\d{3}-\d{2}-\d{2}$/.test(date)) return null;
  const parsed = new Date(`${date}T00:00:00.000Z`);
  if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) {
    return null;
  }
  return parsed.getUTCFullYear();
}

function sameSale(a: Sale, b: Sale): boolean {
  return (
    a.id === b.id &&
    a.date === b.date &&
    a.type === b.type &&
    a.value === b.value &&
    a.surface === b.surface &&
    a.latitude === b.latitude &&
    a.longitude === b.longitude
  );
}

/**
 * Une mutation = une observation : les répétitions identiques sont dédupliquées,
 * et tout identifiant contradictoire est écarté avant les filtres géographiques.
 */
export function summarizeSales(
  sales: Sale[],
  center: Coordinates,
  years: readonly number[],
  radiusMeters = 500,
): TypeEstimate[] {
  if (!validCoordinates(center)) {
    throw new RangeError("Le centre de recherche est invalide.");
  }
  if (!Number.isFinite(radiusMeters) || radiusMeters < 0) {
    throw new RangeError("Le rayon doit être positif ou nul.");
  }
  if (years.some((year) => !Number.isInteger(year) || year < 1000 || year > 9999)) {
    throw new RangeError("Les années doivent être des entiers entre 1000 et 9999.");
  }

  const orderedYears = Array.from(new Set(years)).sort((a, b) => a - b);
  const byId = new Map<string, { sale: Sale; conflict: boolean }>();
  for (const sale of sales) {
    if (typeof sale.id !== "string" || !sale.id.trim()) continue;
    const previous = byId.get(sale.id);
    if (!previous) {
      byId.set(sale.id, { sale, conflict: false });
    } else if (!sameSale(previous.sale, sale)) {
      previous.conflict = true;
    }
  }

  const eligible: Array<{ sale: Sale; year: number; price: number }> = [];
  for (const { sale, conflict } of Array.from(byId.values())) {
    if (
      conflict ||
      !PROPERTY_TYPES.includes(sale.type) ||
      !Number.isFinite(sale.value) ||
      sale.value <= 0 ||
      !Number.isFinite(sale.surface) ||
      sale.surface <= 0 ||
      !validCoordinates(sale)
    ) continue;

    const year = saleYear(sale.date);
    const price = sale.value / sale.surface;
    if (
      year !== null &&
      orderedYears.includes(year) &&
      Number.isFinite(price) &&
      distanceMeters(center, sale) <= radiusMeters
    ) {
      eligible.push({ sale, year, price });
    }
  }

  return PROPERTY_TYPES.map((type) => {
    const observations = eligible.filter(({ sale }) => sale.type === type);
    const prices = observations.map(({ price }) => price);
    return {
      type,
      count: prices.length,
      p25: percentile(prices, 0.25),
      median: percentile(prices, 0.5),
      p75: percentile(prices, 0.75),
      trend: orderedYears.map((year) => {
        const yearlyPrices = observations
          .filter((observation) => observation.year === year)
          .map(({ price }) => price);
        return { year, count: yearlyPrices.length, median: percentile(yearlyPrices, 0.5) };
      }),
    };
  });
}
