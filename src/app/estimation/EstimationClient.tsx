"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import type { TypeEstimate } from "@/features/estimation/calculations";

interface Address {
  id: string;
  label: string;
  latitude: number;
  longitude: number;
  score: number;
}

interface AddressResponse {
  addresses: Address[];
  source: string;
}

interface EstimateResponse {
  estimates: TypeEstimate[];
  years: number[];
  radiusMeters: number;
  excludedMutations: number;
  source: {
    name: string;
    url: string;
    publishedAt: string;
    coverage: string;
  };
  retrievedAt: string;
}

const numberFormat = new Intl.NumberFormat("fr-FR", {
  maximumFractionDigits: 0,
});

function price(value: number | null): string {
  return value === null ? "—" : `${numberFormat.format(value)} €/m²`;
}

function dateLabel(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString("fr-FR", { timeZone: "Europe/Paris" });
}

async function getJson<T>(url: string): Promise<T> {
  const response = await fetch(url, { cache: "no-store" });
  const body = await response.json();
  if (!response.ok) {
    throw new Error(
      typeof body.error === "string"
        ? body.error
        : "Le service est momentanément indisponible. Réessayez dans quelques instants."
    );
  }
  return body as T;
}

function EstimateCard({ estimate }: { estimate: TypeEstimate }) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-xl font-semibold text-slate-900">
          {estimate.type === "Appartement" ? "Appartements" : "Maisons"}
        </h3>
        <span className="text-sm text-slate-600">
          {numberFormat.format(estimate.count)} vente{estimate.count > 1 ? "s" : ""} retenue{estimate.count > 1 ? "s" : ""}
        </span>
      </div>

      {estimate.count === 0 ? (
        <p className="mt-5 rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-600">
          Aucune vente exploitable pour ce type de bien dans le rayon et la période retenus.
        </p>
      ) : (
        <>
          <p className="mt-5 text-sm text-slate-600">Prix médian observé</p>
          <p className="mt-1 text-3xl font-semibold tracking-tight text-slate-950">
            {price(estimate.median)}
          </p>
          <dl className="mt-5 grid grid-cols-2 gap-3 rounded-xl bg-blue-50 p-4">
            <div>
              <dt className="text-xs font-medium text-slate-600">Quartile bas · P25</dt>
              <dd className="mt-1 font-semibold text-blue-950">{price(estimate.p25)}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-600">Quartile haut · P75</dt>
              <dd className="mt-1 font-semibold text-blue-950">{price(estimate.p75)}</dd>
            </div>
          </dl>
          <p className="mt-3 text-xs leading-5 text-slate-600">
            La fourchette P25–P75 contient la moitié centrale des prix observés.
            {estimate.count < 5 && " Échantillon très réduit : repère particulièrement fragile."}
          </p>
        </>
      )}

      <div className="mt-6 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <caption className="mb-3 text-left font-semibold text-slate-800">
            Tendance sur cinq ans · médiane annuelle
          </caption>
          <thead className="border-b border-slate-200 text-xs text-slate-600">
            <tr>
              <th scope="col" className="pb-2 pr-3 font-medium">Année</th>
              <th scope="col" className="pb-2 pr-3 text-right font-medium">Ventes</th>
              <th scope="col" className="pb-2 text-right font-medium">Médiane</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {estimate.trend.map((point) => (
              <tr key={point.year}>
                <th scope="row" className="py-3 pr-3 font-normal text-slate-700">
                  {point.year}{point.year === 2026 ? "*" : ""}
                </th>
                <td className="py-3 pr-3 text-right text-slate-600">{point.count}</td>
                <td className="py-3 text-right font-medium text-slate-900">{price(point.median)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </article>
  );
}

export default function EstimationClient() {
  const [query, setQuery] = useState("");
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [addressSource, setAddressSource] = useState("");
  const [selectedAddress, setSelectedAddress] = useState<Address | null>(null);
  const [result, setResult] = useState<EstimateResponse | null>(null);
  const [busy, setBusy] = useState<"addresses" | "estimate" | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [callNotice, setCallNotice] = useState("");

  function changeQuery(value: string) {
    setQuery(value);
    setAddresses([]);
    setAddressSource("");
    setSelectedAddress(null);
    setResult(null);
    setError("");
    setNotice("");
  }

  async function searchAddresses(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setAddresses([]);
    setSelectedAddress(null);
    setResult(null);
    setError("");
    setNotice("");
    setBusy("addresses");
    try {
      const response = await getJson<AddressResponse>(
        `/api/estimation/adresses?${new URLSearchParams({ q: query.trim() })}`
      );
      setAddresses(response.addresses);
      setAddressSource(response.source);
      setNotice(
        response.addresses.length
          ? "Choisissez l’adresse exacte parmi les propositions ci-dessous."
          : "Aucune adresse trouvée. Précisez le numéro, la voie et la commune."
      );
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "La recherche d’adresse a échoué.");
    } finally {
      setBusy(null);
    }
  }

  async function estimate(address: Address) {
    if (busy) return;
    setSelectedAddress(address);
    setResult(null);
    setError("");
    setNotice("");
    setBusy("estimate");
    try {
      const response = await getJson<EstimateResponse>(
        `/api/estimation?${new URLSearchParams({
          lat: String(address.latitude),
          lon: String(address.longitude),
        })}`
      );
      setResult(response);
      setNotice("Les repères de prix sont disponibles ci-dessous.");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "La recherche de ventes a échoué.");
    } finally {
      setBusy(null);
    }
  }

  function simulateCall(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCallNotice("démonstration, rien n'est envoyé");
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-800">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
        <header className="mb-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link href="/dashboard" className="text-sm font-semibold text-blue-800 underline-offset-4 hover:underline">
              Les Clefs de l’Immo
            </Link>
            <span className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-900">
              Prototype · données publiques
            </span>
          </div>
          <h1 className="mt-8 max-w-3xl text-3xl font-semibold leading-tight tracking-tight text-slate-950 sm:text-4xl">
            Votre estimation en 30 secondes
          </h1>
          <p className="mt-4 max-w-2xl leading-7 text-slate-600">
            Situez le prix au m² d’une maison ou d’un appartement grâce aux ventes
            réalisées à moins de 500 mètres de votre adresse.
          </p>
          <p className="mt-2 text-xs leading-5 text-slate-500">
            Objectif de rapidité indicatif : le délai dépend des API publiques et du nombre de ventes.
          </p>
        </header>

        <section aria-labelledby="address-heading" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <h2 id="address-heading" className="text-lg font-semibold text-slate-950">1. Trouvez votre adresse</h2>
          <form onSubmit={searchAddresses} className="mt-5">
            <label htmlFor="estimation-address" className="block text-sm font-medium text-slate-700">
              Numéro, voie et commune
            </label>
            <div className="mt-2 flex flex-col gap-3 sm:flex-row">
              <input
                id="estimation-address"
                type="search"
                value={query}
                onChange={(event) => changeQuery(event.target.value)}
                disabled={busy !== null}
                required
                minLength={5}
                maxLength={200}
                autoComplete="street-address"
                placeholder="Ex. : 10 rue de la Paix, Paris"
                aria-describedby="address-help"
                className="min-w-0 flex-1 rounded-xl border border-slate-300 px-4 py-3 text-base outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100"
              />
              <button
                type="submit"
                disabled={busy !== null || query.trim().length < 5}
                className="rounded-xl bg-blue-800 px-5 py-3 font-semibold text-white hover:bg-blue-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:cursor-wait disabled:opacity-50"
              >
                {busy === "addresses" ? "Recherche…" : "Rechercher l’adresse"}
              </button>
            </div>
            <p id="address-help" className="mt-3 text-xs leading-5 text-slate-500">
              L’adresse est transmise au service public de géocodage uniquement lors de la recherche.
            </p>
          </form>

          <div aria-live="polite" role="status" className="mt-4 text-sm leading-6 text-slate-600">
            {busy === "estimate" ? "Recherche des ventes DVF et calcul des repères…" : notice}
          </div>
          {error && <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm leading-6 text-red-900">{error}</p>}

          {addresses.length > 0 && (
            <div className="mt-5">
              <h3 className="text-sm font-semibold text-slate-900">2. Confirmez l’adresse pour calculer</h3>
              <ul className="mt-3 space-y-2">
                {addresses.map((address) => (
                  <li key={address.id}>
                    <button
                      type="button"
                      onClick={() => estimate(address)}
                      disabled={busy !== null}
                      aria-pressed={selectedAddress?.id === address.id}
                      className={`w-full rounded-xl border px-4 py-3 text-left text-sm transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:cursor-wait disabled:opacity-60 ${
                        selectedAddress?.id === address.id
                          ? "border-blue-700 bg-blue-50 text-blue-950"
                          : "border-slate-200 bg-white hover:border-blue-400 hover:bg-blue-50"
                      }`}
                    >
                      <span className="block font-medium">{address.label}</span>
                      {address.score < 0.6 && <span className="mt-1 block text-xs text-amber-800">Correspondance incertaine : vérifiez soigneusement la commune et la voie.</span>}
                    </button>
                  </li>
                ))}
              </ul>
              {addressSource && <p className="mt-3 text-xs text-slate-500">Géocodage : {addressSource}.</p>}
            </div>
          )}
        </section>

        {result && selectedAddress && (
          <section aria-labelledby="results-heading" className="mt-9">
            <h2 id="results-heading" className="text-2xl font-semibold tracking-tight text-slate-950">Les prix autour de vous</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              {selectedAddress.label} · rayon de {result.radiusMeters} m · {result.years.join(" / ")}
            </p>
            <div className="mt-5 grid gap-5 md:grid-cols-2">
              {result.estimates.map((item) => <EstimateCard key={item.type} estimate={item} />)}
            </div>
            <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
              <p>* 2026 ne couvre que le premier semestre. Sa médiane ne représente pas une année complète.</p>
              <p className="mt-2">
                Ces prix observés constituent un repère indicatif, pas une expertise de votre bien.
                L’état, la surface, les prestations et la composition des ventes influencent les résultats.
                Une année sans vente est affichée « — ».
              </p>
            </div>
            <p className="mt-4 text-xs leading-5 text-slate-600">
              {result.excludedMutations} mutation{result.excludedMutations > 1 ? "s" : ""} écartée{result.excludedMutations > 1 ? "s" : ""} par les contrôles de qualité.
              {" "}Source : <a className="underline underline-offset-2" href={result.source.url}>{result.source.name}</a>,
              {" "}publication du {dateLabel(result.source.publishedAt)}. {result.source.coverage}.
              {" "}Consultation le {dateLabel(result.retrievedAt)}.
            </p>
          </section>
        )}

        <details className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
          <summary className="cursor-pointer text-base font-semibold text-slate-900">
            Simuler une demande d’appel · facultatif
          </summary>
          <p className="mt-4 max-w-2xl text-sm leading-6 text-slate-600">
            Ce formulaire sert uniquement à découvrir le parcours. Aucune coordonnée
            n’est enregistrée ou transmise et aucun appel n’est programmé.
          </p>
          <form onSubmit={simulateCall} className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="demo-call-firstname" className="block text-sm font-medium text-slate-700">Prénom (facultatif)</label>
              <input id="demo-call-firstname" type="text" maxLength={80} autoComplete="off" placeholder="Ex. : Camille" className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100" />
            </div>
            <div>
              <label htmlFor="demo-call-phone" className="block text-sm font-medium text-slate-700">Téléphone (facultatif)</label>
              <input id="demo-call-phone" type="tel" maxLength={30} autoComplete="off" placeholder="Numéro fictif pour la démonstration" className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100" />
            </div>
            <div className="sm:col-span-2">
              <button type="submit" className="rounded-xl border border-slate-300 bg-slate-50 px-5 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700">
                Tester le formulaire sans envoi
              </button>
              <p role="status" aria-live="polite" className="mt-3 text-sm font-medium text-blue-900">{callNotice}</p>
            </div>
          </form>
        </details>

        <footer className="mt-8 flex flex-wrap gap-x-6 gap-y-3 border-t border-slate-200 pt-5 text-xs leading-5 text-slate-600">
          <Link href="/dashboard" className="underline underline-offset-2">Retour à la gestion du parc</Link>
          <a href="https://www.data.gouv.fr/datasets/demandes-de-valeurs-foncieres-geolocalisees" className="underline underline-offset-2">Source DVF géolocalisées</a>
          <a href="https://adresse.data.gouv.fr/outils/api-doc/adresse" className="underline underline-offset-2">Source API Adresse / BAN</a>
        </footer>
      </div>
    </main>
  );
}
