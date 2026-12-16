"use client";

import { useId } from "react";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { maintenanceSchema, type MaintenanceFormData } from "@/lib/validation";
import type { Property, Unit } from "@/domain/types";

interface MaintenanceFormProps {
  properties: Property[];
  units: Unit[];
  onSubmit: (data: MaintenanceFormData) => void;
  onCancel: () => void;
  defaultValues?: Partial<MaintenanceFormData>;
}

export function MaintenanceForm({
  properties,
  units,
  onSubmit,
  onCancel,
  defaultValues,
}: MaintenanceFormProps) {
  const formId = useId();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<MaintenanceFormData>({
    resolver: zodResolver(maintenanceSchema),
    defaultValues: {
      status: "Planifié",
      ...defaultValues,
    },
  });

  const categories = [
    "Plomberie",
    "Électricité",
    "Peinture",
    "Toiture",
    "Façade",
    "Serrurerie",
    "Chauffage",
    "Entretien",
    "Vitrine",
    "Autre",
  ];

  return (
    <form aria-busy={isSubmitting} onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      {/* Property */}
      <div>
        <label htmlFor={formId + "-propertyId"} className="block text-sm font-medium text-gray-700 mb-1">
          Bien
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
          Lot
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

      {/* Category */}
      <div>
        <label htmlFor={formId + "-category"} className="block text-sm font-medium text-gray-700 mb-1">
          Catégorie *
        </label>
        <select id={formId + "-category"} aria-required="true" aria-invalid={!!errors.category} aria-describedby={errors.category ? formId + "-category-error" : undefined}
          {...register("category")}
          className="w-full min-w-0 min-h-11 scroll-mt-24 text-base sm:text-sm px-3 py-2 border aria-invalid:border-red-600 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <option value="">Sélectionner</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
        {errors.category && (
          <p id={formId + "-category-error"} role="alert" className="text-red-500 text-sm mt-1">{errors.category.message}</p>
        )}
      </div>

      {/* Description */}
      <div>
        <label htmlFor={formId + "-description"} className="block text-sm font-medium text-gray-700 mb-1">
          Description *
        </label>
        <textarea id={formId + "-description"} aria-required="true" aria-invalid={!!errors.description} aria-describedby={errors.description ? formId + "-description-error" : undefined}
          {...register("description")}
          rows={3}
          className="w-full min-w-0 min-h-11 scroll-mt-24 text-base sm:text-sm px-3 py-2 border aria-invalid:border-red-600 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
        />
        {errors.description && (
          <p id={formId + "-description-error"} role="alert" className="text-red-500 text-sm mt-1">{errors.description.message}</p>
        )}
      </div>

      {/* Vendor */}
      <div>
        <label htmlFor={formId + "-vendor"} className="block text-sm font-medium text-gray-700 mb-1">
          Prestataire
        </label>
        <input id={formId + "-vendor"}
          type="text"
          {...register("vendor")}
          className="w-full min-w-0 min-h-11 scroll-mt-24 text-base sm:text-sm px-3 py-2 border aria-invalid:border-red-600 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
        />
      </div>

      {/* Status */}
      <div>
        <label htmlFor={formId + "-status"} className="block text-sm font-medium text-gray-700 mb-1">
          Statut *
        </label>
        <select id={formId + "-status"} aria-required="true"
          {...register("status")}
          className="w-full min-w-0 min-h-11 scroll-mt-24 text-base sm:text-sm px-3 py-2 border aria-invalid:border-red-600 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <option value="Planifié">Planifié</option>
          <option value="En cours">En cours</option>
          <option value="Terminé">Terminé</option>
          <option value="Annulé">Annulé</option>
        </select>
      </div>

      {/* Dates */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor={formId + "-plannedAt"} className="block text-sm font-medium text-gray-700 mb-1">
            Date prévue
          </label>
          <input id={formId + "-plannedAt"}
            type="date"
            {...register("plannedAt")}
            className="w-full min-w-0 min-h-11 scroll-mt-24 text-base sm:text-sm px-3 py-2 border aria-invalid:border-red-600 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
        <div>
          <label htmlFor={formId + "-completedAt"} className="block text-sm font-medium text-gray-700 mb-1">
            Date terminée
          </label>
          <input id={formId + "-completedAt"}
            type="date"
            {...register("completedAt")}
            className="w-full min-w-0 min-h-11 scroll-mt-24 text-base sm:text-sm px-3 py-2 border aria-invalid:border-red-600 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
      </div>

      {/* Costs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor={formId + "-costEstimate"} className="block text-sm font-medium text-gray-700 mb-1">
            Coût estimé (€)
          </label>
          <input id={formId + "-costEstimate"} inputMode="decimal"
            type="number"
            step="0.01"
            {...register("costEstimate", { valueAsNumber: true })}
            className="w-full min-w-0 min-h-11 scroll-mt-24 text-base sm:text-sm px-3 py-2 border aria-invalid:border-red-600 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
        <div>
          <label htmlFor={formId + "-costReal"} className="block text-sm font-medium text-gray-700 mb-1">
            Coût réel (€)
          </label>
          <input id={formId + "-costReal"} inputMode="decimal"
            type="number"
            step="0.01"
            {...register("costReal", { valueAsNumber: true })}
            className="w-full min-w-0 min-h-11 scroll-mt-24 text-base sm:text-sm px-3 py-2 border aria-invalid:border-red-600 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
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
