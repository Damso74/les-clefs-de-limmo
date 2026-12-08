"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Building2, Home, MapPin, TrendingDown, TrendingUp, Loader2, Info, Send } from "lucide-react";
import { cn, formatMoney, formatDate } from "@/lib/utils";
import type { EstimateResult, PropertyKind } from "@/domain/services/estimation.service";
import { TrendChart } from "./TrendChart";

interface Address {
  label: string;
  lat: number;
  lon: number;
  citycode: string;
}

interface ApiResponse {
  estimate: EstimateResult | null;
  source: { name: string; url: string; updatedAt: string | null; yearsCovered: number[] };
}

const RADII = [
  { value: 300, label: "300 m" },
  { value: 500, label: "500 m" },
  { value: 1000, label: "1 km" },
  { value: 2000, label: "2 km" },
];

const BAN_URL = "https://api-adresse.data.gouv.fr/search/";

export function EstimationClient() {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<Address[]>([]);
  const [address, setAddress] = useState<Address | null>(null);
  const [kind, setKind] = useState<PropertyKind>("Appartement");
  const [surface, setSurface] = useState("60");
  const [radius, setRadius] = useState(500);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ApiResponse | null>(null);
  const debounce = useRef<ReturnType<typeof setTimeout>>();

  // Autocomplétion via l'API Adresse (BAN), publique et gratuite.
  useEffect(() => {
    if (address && query === address.label) return;
    clearTimeout(debounce.current);
    if (query.trim().length < 4) {
      setSuggestions([]);
      return;
    }
    const ctrl = new AbortController();
    debounce.current = setTimeout(() => {
      fetch(`${BAN_URL}?q=${encodeURIComponent(query)}&limit=5&autocomplete=1`, {
        signal: ctrl.signal,
      })
        .then((r) => r.json())
        .then((data) =>
          setSuggestions(
            (data.features ?? []).map(
              (f: { geometry: { coordinates: [number, number] }; properties: { label: string; citycode: string } }) => ({
                label: f.properties.label,
                lon: f.geometry.coordinates[0],
                lat: f.geometry.coordinates[1],
                citycode: f.properties.citycode,
              })
            )
          )
        )
        .catch(() => undefined);
    }, 250);
    return () => ctrl.abort();
  }, [query, address]);

  const surfaceNum = Number(surface);
  const canSubmit = address !== null && surfaceNum >= 9 && surfaceNum <= 1000 && !loading;

  async function estimate(e: React.FormEvent) {
    e.preventDefault();
    if (!address || !canSubmit) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const params = new URLSearchParams({
        lat: String(address.lat),
        lon: String(address.lon),
        citycode: address.citycode,
        kind,
        radius: String(radius),
        surface: String(surfaceNum),
      });
      const res = await fetch(`/api/estimation?${params}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Erreur");
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur");
    } finally {
      setLoading(false);
    }
  }

  const est = result?.estimate ?? null;

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-3xl mx-auto px-4 h-14 flex items-center gap-2">
          <div className="relative w-8 h-10 shrink-0">
            <Image src="/images/lesclefs-blason.png" alt="Les Clefs" fill className="object-contain" sizes="32px" priority />
          </div>
          <span className="font-semibold text-gray-800">Les Clefs de l&apos;Immo</span>
          <span className="ml-auto text-xs font-medium px-2 py-1 rounded bg-amber-100 text-amber-800">Prototype</span>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-8 space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Estimez votre bien en 30 secondes</h1>
          <p className="text-gray-600 mt-1">
            À partir des ventes réelles enregistrées autour de chez vous (données publiques DVF).
          </p>
        </div>

        <form onSubmit={estimate} className="bg-white rounded-lg border p-4 sm:p-6 space-y-4">
          <div className="relative">
            <label htmlFor="address" className="block text-sm font-medium text-gray-700 mb-1">
              Adresse du bien
            </label>
            <div className="relative">
              <MapPin className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="address"
                type="text"
                autoComplete="off"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setAddress(null);
                }}
                placeholder="Ex. 1 rue Royale, Annecy"
                className="w-full rounded-lg border border-gray-300 pl-9 pr-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            </div>
            {suggestions.length > 0 && !address && (
              <ul className="absolute z-10 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden">
                {suggestions.map((s) => (
                  <li key={`${s.label}-${s.lat}`}>
                    <button
                      type="button"
                      onClick={() => {
                        setAddress(s);
                        setQuery(s.label);
                        setSuggestions([]);
                      }}
                      className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50"
                    >
                      {s.label}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <fieldset>
              <legend className="block text-sm font-medium text-gray-700 mb-1">Type de bien</legend>
              <div className="grid grid-cols-2 gap-2">
                {(["Appartement", "Maison"] as const).map((k) => {
                  const Icon = k === "Maison" ? Home : Building2;
                  return (
                    <button
                      key={k}
                      type="button"
                      aria-pressed={kind === k}
                      onClick={() => setKind(k)}
                      className={cn(
                        "flex items-center justify-center gap-1 rounded-lg border px-2 py-2 text-sm",
                        kind === k ? "border-primary bg-primary/10 text-primary font-medium" : "border-gray-300 text-gray-700"
                      )}
                    >
                      <Icon className="w-4 h-4" />
                      {k === "Appartement" ? "Appart." : "Maison"}
                    </button>
                  );
                })}
              </div>
            </fieldset>
            <div>
              <label htmlFor="surface" className="block text-sm font-medium text-gray-700 mb-1">
                Surface habitable (m²)
              </label>
              <input
                id="surface"
                type="number"
                min={9}
                max={1000}
                value={surface}
                onChange={(e) => setSurface(e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            </div>
            <div>
              <label htmlFor="radius" className="block text-sm font-medium text-gray-700 mb-1">
                Rayon de recherche
              </label>
              <select
                id="radius"
                value={radius}
                onChange={(e) => setRadius(Number(e.target.value))}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-primary/40"
              >
                {RADII.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={!canSubmit}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-lg bg-primary text-primary-foreground px-5 py-2.5 font-medium disabled:opacity-50"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            Estimer mon bien
          </button>
          {!address && query.length > 0 && (
            <p className="text-xs text-gray-500">Choisissez une adresse dans la liste.</p>
          )}
        </form>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>
        )}

        {result && !est && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
            Pas assez de ventes comparables dans ce rayon pour une estimation fiable. Essayez un rayon plus large.
          </div>
        )}

        {result && est && (
          <section className="bg-white rounded-lg border p-4 sm:p-6 space-y-5" aria-live="polite">
            <div>
              <p className="text-sm text-gray-500">
                Estimation pour {kind === "Maison" ? "une maison" : "un appartement"} de {surfaceNum} m²
              </p>
              <p className="text-3xl font-bold text-gray-900 mt-1">{formatMoney(est.totalMedian)}</p>
              <p className="text-gray-700">
                Fourchette : {formatMoney(est.totalLow)} – {formatMoney(est.totalHigh)}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              {[
                { label: "Bas (Q1)", v: est.q1PerM2 },
                { label: "Médian", v: est.medianPerM2 },
                { label: "Haut (Q3)", v: est.q3PerM2 },
              ].map((x) => (
                <div key={x.label} className="rounded-lg bg-gray-50 p-3">
                  <p className="text-xs text-gray-500">{x.label}</p>
                  <p className="font-semibold text-gray-900">{formatMoney(x.v)}</p>
                  <p className="text-xs text-gray-500">/ m²</p>
                </div>
              ))}
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <h2 className="font-semibold text-gray-900">Tendance du prix médian au m²</h2>
                {est.trendPct !== null && (
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 text-sm font-medium",
                      est.trendPct >= 0 ? "text-green-700" : "text-red-700"
                    )}
                  >
                    {est.trendPct >= 0 ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                    {est.trendPct > 0 ? "+" : ""}
                    {est.trendPct.toLocaleString("fr-FR")} % depuis {est.trend[0].year}
                  </span>
                )}
              </div>
              {est.trend.length >= 2 ? (
                <TrendChart data={est.trend} />
              ) : (
                <p className="text-sm text-gray-500">Trop peu de ventes par année pour tracer une tendance.</p>
              )}
            </div>

            <div className="flex gap-2 text-xs text-gray-500 border-t pt-4">
              <Info className="w-4 h-4 shrink-0" />
              <p>
                Calcul sur <strong>{est.salesUsed} ventes</strong> de{" "}
                {kind === "Maison" ? "maisons" : "appartements"} à moins de{" "}
                {radius >= 1000 ? `${radius / 1000} km` : `${radius} m`}
                {est.outliersRemoved > 0 && ` (${est.outliersRemoved} valeurs atypiques écartées)`}, années{" "}
                {result.source.yearsCovered[0]}–{result.source.yearsCovered[result.source.yearsCovered.length - 1]},
                dans la commune de l&apos;adresse. Source :{" "}
                <a href={result.source.url} target="_blank" rel="noopener noreferrer" className="underline">
                  {result.source.name}
                </a>
                {result.source.updatedAt && `, mise à jour du ${formatDate(result.source.updatedAt)}`}. Fourchette =
                quartiles des prix au m² ; indication non contractuelle, sans visite du bien.
              </p>
            </div>
          </section>
        )}

        <LeadForm />
      </main>
    </div>
  );
}

/** Appel à l'action : affiché seulement, aucun envoi ni stockage (prototype). */
function LeadForm() {
  const [submitted, setSubmitted] = useState(false);
  return (
    <section className="bg-primary/5 border border-primary/20 rounded-lg p-4 sm:p-6">
      <h2 className="text-lg font-semibold text-gray-900">Affinez avec un expert local</h2>
      <p className="text-sm text-gray-600 mt-1">
        Une estimation précise tient compte de l&apos;étage, de l&apos;état, de la vue… Un conseiller Les Clefs de
        l&apos;Immo vous rappelle gratuitement.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setSubmitted(true);
        }}
        className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4"
      >
        <input aria-label="Nom" placeholder="Nom" className="rounded-lg border border-gray-300 px-3 py-2" />
        <input aria-label="Téléphone" placeholder="Téléphone" type="tel" className="rounded-lg border border-gray-300 px-3 py-2" />
        <input aria-label="E-mail" placeholder="E-mail" type="email" className="rounded-lg border border-gray-300 px-3 py-2 sm:col-span-2" />
        <button
          type="submit"
          className="sm:col-span-2 inline-flex items-center justify-center gap-2 rounded-lg bg-primary text-primary-foreground px-5 py-2.5 font-medium"
        >
          <Send className="w-4 h-4" />
          Être rappelé
        </button>
      </form>
      {submitted && (
        <p role="status" className="mt-3 text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3">
          Prototype : formulaire non branché. Rien n&apos;a été envoyé ni enregistré.
        </p>
      )}
    </section>
  );
}
