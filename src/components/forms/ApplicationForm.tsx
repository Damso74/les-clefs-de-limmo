"use client";

import { useId } from "react";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { applicationSchema, type ApplicationFormData } from "@/lib/validation";
import type { Unit } from "@/domain/types";

interface ApplicationFormProps {
  units: Unit[];
  onSubmit: (data: ApplicationFormData) => void;
  onCancel: () => void;
  defaultValues?: Partial<ApplicationFormData>;
}

export function ApplicationForm({
  units,
  onSubmit,
  onCancel,
  defaultValues,
}: ApplicationFormProps) {
  const formId = useId();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ApplicationFormData>({
    resolver: zodResolver(applicationSchema),
    defaultValues: {
      submittedAt: new Date().toISOString().split("T")[0],
      hasGuarantor: false,
      ...defaultValues,
    },
  });

  return (
    <form aria-busy={isSubmitting} onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      {/* Lot */}
      <div>
        <label htmlFor={formId + "-unitId"} className="block text-sm font-medium text-gray-700 mb-1">
          Lot concerné *
        </label>
        <select id={formId + "-unitId"} aria-required="true" aria-invalid={!!errors.unitId} aria-describedby={errors.unitId ? formId + "-unitId-error" : undefined}
          {...register("unitId")}
          className="w-full min-w-0 min-h-11 scroll-mt-24 text-base sm:text-sm px-3 py-2 border aria-invalid:border-red-600 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <option value="">— Sélectionner un lot —</option>
          {units.map((u) => (
            <option key={u.id} value={u.id}>
              {u.label} ({u.id})
            </option>
          ))}
        </select>
        {errors.unitId && (
          <p id={formId + "-unitId-error"} role="alert" className="text-red-500 text-sm mt-1">{errors.unitId.message}</p>
        )}
      </div>

      {/* Nom complet */}
      <div>
        <label htmlFor={formId + "-fullName"} className="block text-sm font-medium text-gray-700 mb-1">
          Nom complet *
        </label>
        <input id={formId + "-fullName"} aria-required="true" aria-invalid={!!errors.fullName} aria-describedby={errors.fullName ? formId + "-fullName-error" : undefined}
          type="text"
          {...register("fullName")}
          className="w-full min-w-0 min-h-11 scroll-mt-24 text-base sm:text-sm px-3 py-2 border aria-invalid:border-red-600 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
        />
        {errors.fullName && (
          <p id={formId + "-fullName-error"} role="alert" className="text-red-500 text-sm mt-1">{errors.fullName.message}</p>
        )}
      </div>

      {/* Téléphone & Email */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor={formId + "-phone"} className="block text-sm font-medium text-gray-700 mb-1">
            Téléphone
          </label>
          <input id={formId + "-phone"} autoCapitalize="none" spellCheck={false}
            type="tel"
            {...register("phone")}
            className="w-full min-w-0 min-h-11 scroll-mt-24 text-base sm:text-sm px-3 py-2 border aria-invalid:border-red-600 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
        <div>
          <label htmlFor={formId + "-email"} className="block text-sm font-medium text-gray-700 mb-1">
            Email
          </label>
          <input id={formId + "-email"} aria-invalid={!!errors.email} aria-describedby={errors.email ? formId + "-email-error" : undefined} autoCapitalize="none" spellCheck={false}
            type="email"
            {...register("email")}
            className="w-full min-w-0 min-h-11 scroll-mt-24 text-base sm:text-sm px-3 py-2 border aria-invalid:border-red-600 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
          />
          {errors.email && (
            <p id={formId + "-email-error"} role="alert" className="text-red-500 text-sm mt-1">{errors.email.message}</p>
          )}
        </div>
      </div>

      {/* Date de candidature */}
      <div>
        <label htmlFor={formId + "-submittedAt"} className="block text-sm font-medium text-gray-700 mb-1">
          Date de candidature *
        </label>
        <input id={formId + "-submittedAt"} aria-required="true" aria-invalid={!!errors.submittedAt} aria-describedby={errors.submittedAt ? formId + "-submittedAt-error" : undefined}
          type="date"
          {...register("submittedAt")}
          className="w-full min-w-0 min-h-11 scroll-mt-24 text-base sm:text-sm px-3 py-2 border aria-invalid:border-red-600 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
        />
        {errors.submittedAt && (
          <p id={formId + "-submittedAt-error"} role="alert" className="text-red-500 text-sm mt-1">{errors.submittedAt.message}</p>
        )}
      </div>

      {/* Revenu mensuel net */}
      <div>
        <label htmlFor={formId + "-netMonthlyIncome"} className="block text-sm font-medium text-gray-700 mb-1">
          Revenu mensuel net (€)
        </label>
        <input id={formId + "-netMonthlyIncome"} aria-invalid={!!errors.netMonthlyIncome} aria-describedby={errors.netMonthlyIncome ? formId + "-netMonthlyIncome-error" : undefined}
          type="number"
          step="1"
          {...register("netMonthlyIncome", {
            setValueAs: (v) => (v === "" || Number.isNaN(Number(v)) ? undefined : Number(v)),
          })}
          className="w-full min-w-0 min-h-11 scroll-mt-24 text-base sm:text-sm px-3 py-2 border aria-invalid:border-red-600 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
        />
        {errors.netMonthlyIncome && (
          <p id={formId + "-netMonthlyIncome-error"} role="alert" className="text-red-500 text-sm mt-1">{errors.netMonthlyIncome.message}</p>
        )}
      </div>

      {/* Garant */}
      <div className="flex items-center gap-2">
        <input
          type="checkbox"
          id={formId + "-hasGuarantor"}
          {...register("hasGuarantor")}
          className="rounded border-gray-300 text-primary focus:ring-primary"
        />
        <label htmlFor={formId + "-hasGuarantor"} className="text-sm font-medium text-gray-700">
          Garant présent
        </label>
      </div>

      {/* Notes */}
      <div>
        <label htmlFor={formId + "-notes"} className="block text-sm font-medium text-gray-700 mb-1">
          Notes
        </label>
        <textarea id={formId + "-notes"}
          {...register("notes")}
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
