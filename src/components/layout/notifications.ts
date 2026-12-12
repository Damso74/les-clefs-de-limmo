import { z } from "zod";
import { ALERT_SEVERITIES, ALERT_TYPES, type Alert } from "@/domain/types";

const responseSchema = z.object({
  alerts: z.array(z.object({
    id: z.string().min(1),
    type: z.enum(ALERT_TYPES),
    severity: z.enum(ALERT_SEVERITIES),
    title: z.string(),
    description: z.string(),
    link: z.string().regex(/^\/[a-z]/i).optional(),
    relatedId: z.string().optional(),
  })),
});

export async function fetchAlerts(signal: AbortSignal): Promise<Alert[]> {
  const response = await fetch("/api/alerts", { signal });
  if (!response.ok) throw new Error(`Chargement des alertes impossible (HTTP ${response.status})`);
  return responseSchema.parse(await response.json()).alerts;
}
