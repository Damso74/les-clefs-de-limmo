import { z } from "zod";
import { parseYearMonth } from "@/lib/utils/dates";

export const paymentSchema = z.object({
  leaseId: z.string().min(1, "Le bail est requis"),
  period: z.string().refine((value) => parseYearMonth(value) !== null, "Mois invalide (AAAA-MM)"),
  dueDate: z.string().min(1, "La date d'échéance est requise"),
  amountDue: z.number().min(0, "Le montant doit être positif"),
  amountPaid: z.number().min(0, "Le montant doit être positif"),
  paidAt: z.string().optional(),
  method: z.preprocess(
    (value) => value === "" ? undefined : value,
    z.enum(["Virement", "CB", "Espèces", "Chèque"], { message: "Méthode de paiement invalide" }).optional()
  ),
  comment: z.string().optional(),
});

export type PaymentFormData = z.infer<typeof paymentSchema>;

export const paymentUpdateSchema = paymentSchema.partial().extend({
  id: z.string().min(1),
});

export type PaymentUpdateData = z.infer<typeof paymentUpdateSchema>;
