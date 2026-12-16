"use client";

import { useId } from "react";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { paymentSchema, type PaymentFormData } from "@/lib/validation";
import type { Lease } from "@/domain/types";

interface PaymentFormProps {
  leases: Lease[];
  onSubmit: (data: PaymentFormData) => void;
  onCancel: () => void;
  defaultValues?: Partial<PaymentFormData>;
}

export function PaymentForm({
  leases,
  onSubmit,
  onCancel,
  defaultValues,
}: PaymentFormProps) {
  const formId = useId();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<PaymentFormData>({
    resolver: zodResolver(paymentSchema),
    defaultValues: {
      amountDue: 0,
      amountPaid: 0,
      ...defaultValues,
    },
  });

  return (
    <form aria-busy={isSubmitting} onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      {/* Lease */}
      <div>
        <label htmlFor={formId + "-leaseId"} className="block text-sm font-medium text-gray-700 mb-1">
          Bail *
        </label>
        <select id={formId + "-leaseId"} aria-required="true" aria-invalid={!!errors.leaseId} aria-describedby={errors.leaseId ? formId + "-leaseId-error" : undefined}
          {...register("leaseId")}
          className="w-full min-w-0 min-h-11 scroll-mt-24 text-base sm:text-sm px-3 py-2 border aria-invalid:border-red-600 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <option value="">Sélectionner un bail</option>
          {leases.map((lease) => (
            <option key={lease.id} value={lease.id}>
              {lease.id} - Lot {lease.unitId}
            </option>
          ))}
        </select>
        {errors.leaseId && (
          <p id={formId + "-leaseId-error"} role="alert" className="text-red-500 text-sm mt-1">{errors.leaseId.message}</p>
        )}
      </div>

      {/* Period */}
      <div>
        <label htmlFor={formId + "-period"} className="block text-sm font-medium text-gray-700 mb-1">
          Période (YYYY-MM) *
        </label>
        <input id={formId + "-period"} aria-required="true" aria-invalid={!!errors.period} aria-describedby={errors.period ? formId + "-period-error" : undefined}
          type="month"
          {...register("period")}
          className="w-full min-w-0 min-h-11 scroll-mt-24 text-base sm:text-sm px-3 py-2 border aria-invalid:border-red-600 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
        />
        {errors.period && (
          <p id={formId + "-period-error"} role="alert" className="text-red-500 text-sm mt-1">{errors.period.message}</p>
        )}
      </div>

      {/* Due Date */}
      <div>
        <label htmlFor={formId + "-dueDate"} className="block text-sm font-medium text-gray-700 mb-1">
          Date d&apos;échéance *
        </label>
        <input id={formId + "-dueDate"} aria-required="true" aria-invalid={!!errors.dueDate} aria-describedby={errors.dueDate ? formId + "-dueDate-error" : undefined}
          type="date"
          {...register("dueDate")}
          className="w-full min-w-0 min-h-11 scroll-mt-24 text-base sm:text-sm px-3 py-2 border aria-invalid:border-red-600 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
        />
        {errors.dueDate && (
          <p id={formId + "-dueDate-error"} role="alert" className="text-red-500 text-sm mt-1">{errors.dueDate.message}</p>
        )}
      </div>

      {/* Amount Due */}
      <div>
        <label htmlFor={formId + "-amountDue"} className="block text-sm font-medium text-gray-700 mb-1">
          Montant dû (€) *
        </label>
        <input id={formId + "-amountDue"} aria-required="true" aria-invalid={!!errors.amountDue} aria-describedby={errors.amountDue ? formId + "-amountDue-error" : undefined} inputMode="decimal"
          type="number"
          step="0.01"
          {...register("amountDue", { valueAsNumber: true })}
          className="w-full min-w-0 min-h-11 scroll-mt-24 text-base sm:text-sm px-3 py-2 border aria-invalid:border-red-600 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
        />
        {errors.amountDue && (
          <p id={formId + "-amountDue-error"} role="alert" className="text-red-500 text-sm mt-1">{errors.amountDue.message}</p>
        )}
      </div>

      {/* Amount Paid */}
      <div>
        <label htmlFor={formId + "-amountPaid"} className="block text-sm font-medium text-gray-700 mb-1">
          Montant payé (€)
        </label>
        <input id={formId + "-amountPaid"} aria-invalid={!!errors.amountPaid} aria-describedby={errors.amountPaid ? formId + "-amountPaid-error" : undefined} inputMode="decimal"
          type="number"
          step="0.01"
          {...register("amountPaid", { valueAsNumber: true })}
          className="w-full min-w-0 min-h-11 scroll-mt-24 text-base sm:text-sm px-3 py-2 border aria-invalid:border-red-600 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
        />
        {errors.amountPaid && (
          <p id={formId + "-amountPaid-error"} role="alert" className="text-red-500 text-sm mt-1">{errors.amountPaid.message}</p>
        )}
      </div>

      {/* Payment Method */}
      <div>
        <label htmlFor={formId + "-method"} className="block text-sm font-medium text-gray-700 mb-1">
          Méthode de paiement
        </label>
        <select
          id={formId + "-method"}
          aria-invalid={!!errors.method}
          aria-describedby={errors.method ? formId + "-method-error" : undefined}
          {...register("method")}
          className="w-full min-w-0 min-h-11 scroll-mt-24 text-base sm:text-sm px-3 py-2 border aria-invalid:border-red-600 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <option value="">—</option>
          <option value="Virement">Virement</option>
          <option value="CB">CB</option>
          <option value="Chèque">Chèque</option>
          <option value="Espèces">Espèces</option>
        </select>
        {errors.method && (
          <p id={formId + "-method-error"} role="alert" className="text-red-500 text-sm mt-1">
            {errors.method.message}
          </p>
        )}
      </div>

      {/* Paid At */}
      <div>
        <label htmlFor={formId + "-paidAt"} className="block text-sm font-medium text-gray-700 mb-1">
          Date de paiement
        </label>
        <input id={formId + "-paidAt"}
          type="date"
          {...register("paidAt")}
          className="w-full min-w-0 min-h-11 scroll-mt-24 text-base sm:text-sm px-3 py-2 border aria-invalid:border-red-600 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
        />
      </div>

      {/* Comment */}
      <div>
        <label htmlFor={formId + "-comment"} className="block text-sm font-medium text-gray-700 mb-1">
          Commentaire
        </label>
        <textarea id={formId + "-comment"}
          {...register("comment")}
          rows={2}
          className="w-full min-w-0 min-h-11 scroll-mt-24 text-base sm:text-sm px-3 py-2 border aria-invalid:border-red-600 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
        />
      </div>

      {/* Actions */}
      <div className="flex justify-end gap-3 pt-4 border-t">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 border border-gray-200 rounded-lg hover:bg-gray-50"
        >
          Annuler
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-50"
        >
          {isSubmitting ? "Enregistrement..." : "Enregistrer"}
        </button>
      </div>
    </form>
  );
}
