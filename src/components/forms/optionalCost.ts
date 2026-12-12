/** Seul un champ vide est absent. Une valeur invalide doit rester rejetée par Zod. */
export function optionalCost(value: unknown): number | undefined {
  if (value === "" || value === undefined) return undefined;
  const amount = typeof value === "string" && value.trim() ? Number(value) : value;
  return typeof amount === "number" && Number.isFinite(amount) ? amount : NaN;
}

export const costErrorMessage = "Saisissez un montant supérieur ou égal à zéro.";
