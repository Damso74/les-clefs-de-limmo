"use client";

import { useId } from "react";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { contractSchema, type ContractFormData } from "@/lib/validation";
import type { Property, Unit } from "@/domain/types";

interface ContractFormProps {
  properties: Property[];
  units: Unit[];
  onSubmit: (data: ContractFormData) => void;
  onCancel: () => void;
  defaultValues?: Partial<ContractFormData>;
}

export function ContractForm({
  properties,
  units,
  onSubmit,
  onCancel,
  defaultValues,
}: ContractFormProps) {
  const formId = useId();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ContractFormData>({
    resolver: zodResolver(contractSchema),
    defaultValues: {
      type: "Autre",
      ...defaultValues,
    },
  });

  return (
    <form aria-busy={isSubmitting} onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      {/* Type */}
      <div>
        <label htmlFor={formId + "-type"} className="block text-sm font-medium text-gray-700 mb-1">
          Type *
        </label>
        <select id={formId + "-type"} aria-required="true" aria-invalid={!!errors.type} aria-describedby={errors.type ? formId + "-type-error" : undefined}
          {...register("type")}
          className="w-full min-w-0 min-h-11 scroll-mt-24 text-base sm:text-sm px-3 py-2 border aria-invalid:border-red-600 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <option value="HP">HP (Hors-Période)</option>
          <option value="Assurance">Assurance</option>
          <option value="Entretien">Entretien</option>
          <option value="Syndic">Syndic</option>
          <option value="Autre">Autre</option>
        </select>
        {errors.type && (
          <p id={formId + "-type-error"} role="alert" className="text-red-500 text-sm mt-1">{errors.type.message}</p>
        )}
      </div>

      {/* Vendor */}
      <div>
        <label htmlFor={formId + "-vendor"} className="block text-sm font-medium text-gray-700 mb-1">
          Prestataire *
        </label>
        <input id={formId + "-vendor"} aria-required="true" aria-invalid={!!errors.vendor} aria-describedby={errors.vendor ? formId + "-vendor-error" : undefined}
          type="text"
          {...register("vendor")}
          className="w-full min-w-0 min-h-11 scroll-mt-24 text-base sm:text-sm px-3 py-2 border aria-invalid:border-red-600 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
        />
        {errors.vendor && (
          <p id={formId + "-vendor-error"} role="alert" className="text-red-500 text-sm mt-1">{errors.vendor.message}</p>
        )}
      </div>

      {/* Property */}
      <div>
        <label htmlFor={formId + "-propertyId"} className="block text-sm font-medium text-gray-700 mb-1">
          Bien associé
        </label>
        <select id={formId + "-propertyId"}
          {...register("propertyId")}
          className="w-full min-w-0 min-h-11 scroll-mt-24 text-base sm:text-sm px-3 py-2 border aria-invalid:border-red-600 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <option value="">— Aucun —</option>
          {properties.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>

      {/* Unit */}
      <div>
        <label htmlFor={formId + "-unitId"} className="block text-sm font-medium text-gray-700 mb-1">
          Lot associé
        </label>
        <select id={formId + "-unitId"}
          {...register("unitId")}
          className="w-full min-w-0 min-h-11 scroll-mt-24 text-base sm:text-sm px-3 py-2 border aria-invalid:border-red-600 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <option value="">— Aucun —</option>
          {units.map((u) => (
            <option key={u.id} value={u.id}>
              {u.label} ({u.id})
            </option>
          ))}
        </select>
      </div>

      {/* Dates */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor={formId + "-startDate"} className="block text-sm font-medium text-gray-700 mb-1">
            Date de début
          </label>
          <input id={formId + "-startDate"}
            type="date"
            {...register("startDate")}
            className="w-full min-w-0 min-h-11 scroll-mt-24 text-base sm:text-sm px-3 py-2 border aria-invalid:border-red-600 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
        <div>
          <label htmlFor={formId + "-endDate"} className="block text-sm font-medium text-gray-700 mb-1">
            Date de fin
          </label>
          <input id={formId + "-endDate"}
            type="date"
            {...register("endDate")}
            className="w-full min-w-0 min-h-11 scroll-mt-24 text-base sm:text-sm px-3 py-2 border aria-invalid:border-red-600 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
      </div>

      {/* Renewal Date */}
      <div>
        <label htmlFor={formId + "-renewalDate"} className="block text-sm font-medium text-gray-700 mb-1">
          Date de renouvellement
        </label>
        <input id={formId + "-renewalDate"}
          type="date"
          {...register("renewalDate")}
          className="w-full min-w-0 min-h-11 scroll-mt-24 text-base sm:text-sm px-3 py-2 border aria-invalid:border-red-600 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
        />
      </div>

      {/* Annual Cost */}
      <div>
        <label htmlFor={formId + "-annualCost"} className="block text-sm font-medium text-gray-700 mb-1">
          Coût annuel (€)
        </label>
        <input id={formId + "-annualCost"} inputMode="decimal"
          type="number"
          step="0.01"
          {...register("annualCost", { valueAsNumber: true })}
          className="w-full min-w-0 min-h-11 scroll-mt-24 text-base sm:text-sm px-3 py-2 border aria-invalid:border-red-600 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
        />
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
