type Env = Record<string, string | undefined>;

function withProtocol(host: string): string {
  return /^https?:\/\//.test(host) ? host : `https://${host}`;
}

/**
 * URL publique de base (metadataBase, image de partage).
 * Ordre : URL explicite, domaine de production Vercel, URL du déploiement, local.
 * Le domaine de production évite de pointer vers une URL de déploiement protégée.
 */
export function resolveSiteUrl(env: Env = process.env): string {
  const explicit = env.NEXT_PUBLIC_APP_URL?.trim();
  if (explicit) return withProtocol(explicit);
  const production = env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (production) return withProtocol(production);
  const deployment = env.VERCEL_URL?.trim();
  if (deployment) return withProtocol(deployment);
  return "http://localhost:3000";
}
