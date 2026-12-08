import { NextResponse, type NextRequest } from "next/server";
import {
  computeEstimate,
  parseDvfCsv,
  type PropertyKind,
  type Sale,
} from "@/domain/services/estimation.service";

/**
 * GET /api/estimation?lat=&lon=&citycode=&kind=Appartement|Maison&radius=&surface=
 *
 * Source : DVF géolocalisées (Etalab, data.gouv.fr), fichiers CSV publics par
 * commune et par année. Aucune clé, aucun secret. Ne renvoie que des agrégats :
 * aucune transaction individuelle n'est exposée.
 */

const DVF_BASE = "https://files.data.gouv.fr/geo-dvf/latest/csv";
const RADII = [300, 500, 1000, 2000] as const;
const YEARS_BACK = 5;
/** Départements absents de DVF (Alsace-Moselle) et Mayotte. */
const NOT_COVERED = ["57", "67", "68", "976"];

interface YearData {
  sales: Sale[];
  lastModified: string | null;
}

// Petit cache mémoire (par instance) pour éviter de retélécharger les CSV.
const memo = new Map<string, Promise<YearData | null>>();
const MEMO_MAX = 40;

function departmentOf(citycode: string): string {
  return citycode.startsWith("97") ? citycode.slice(0, 3) : citycode.slice(0, 2);
}

function loadYear(citycode: string, year: number): Promise<YearData | null> {
  const key = `${citycode}-${year}`;
  const cached = memo.get(key);
  if (cached) return cached;
  const url = `${DVF_BASE}/${year}/communes/${departmentOf(citycode)}/${citycode}.csv`;
  const p = fetch(url, { next: { revalidate: 60 * 60 * 24 } })
    .then(async (res) => {
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`DVF ${year} : HTTP ${res.status}`);
      return {
        sales: parseDvfCsv(await res.text()),
        lastModified: res.headers.get("last-modified"),
      };
    })
    .catch((err) => {
      memo.delete(key);
      throw err;
    });
  if (memo.size >= MEMO_MAX) memo.delete(memo.keys().next().value as string);
  memo.set(key, p);
  return p;
}

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const lat = Number(q.get("lat"));
  const lon = Number(q.get("lon"));
  const citycode = q.get("citycode") ?? "";
  const kind = q.get("kind") as PropertyKind;
  const radius = Number(q.get("radius"));
  const surface = Number(q.get("surface"));

  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lon) ||
    Math.abs(lat) > 90 ||
    Math.abs(lon) > 180 ||
    !/^(\d{5}|2[AB]\d{3})$/.test(citycode) ||
    (kind !== "Maison" && kind !== "Appartement") ||
    !RADII.includes(radius as (typeof RADII)[number]) ||
    !(surface >= 9 && surface <= 1000)
  ) {
    return NextResponse.json({ error: "Paramètres invalides" }, { status: 400 });
  }

  if (NOT_COVERED.includes(departmentOf(citycode))) {
    return NextResponse.json(
      { error: "Les données DVF ne couvrent pas ce département (Alsace-Moselle, Mayotte)." },
      { status: 422 }
    );
  }

  try {
    const currentYear = new Date().getFullYear();
    const years = Array.from({ length: YEARS_BACK + 1 }, (_, i) => currentYear - YEARS_BACK + i);
    const loaded = (await Promise.all(years.map((y) => loadYear(citycode, y))))
      .map((d, i) => (d ? { year: years[i], ...d } : null))
      .filter((d): d is { year: number } & YearData => d !== null)
      .slice(-YEARS_BACK);

    if (loaded.length === 0) {
      return NextResponse.json({ error: "Aucune donnée DVF pour cette commune." }, { status: 404 });
    }

    const sales = loaded.flatMap((d) => d.sales);
    const estimate = computeEstimate(sales, { lat, lon, kind, radiusM: radius, surfaceM2: surface });
    const lastModified = loaded
      .map((d) => (d.lastModified ? new Date(d.lastModified).getTime() : 0))
      .reduce((a, b) => Math.max(a, b), 0);

    return NextResponse.json({
      estimate,
      source: {
        name: "Demandes de valeurs foncières (DVF) géolocalisées — DGFiP / Etalab, data.gouv.fr",
        url: "https://www.data.gouv.fr/fr/datasets/demandes-de-valeurs-foncieres-geolocalisees/",
        updatedAt: lastModified ? new Date(lastModified).toISOString() : null,
        yearsCovered: loaded.map((d) => d.year),
      },
    });
  } catch (error) {
    console.error("API estimation:", error);
    return NextResponse.json(
      { error: "Données DVF momentanément indisponibles" },
      { status: 502 }
    );
  }
}
