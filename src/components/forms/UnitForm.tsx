"use client";

import { useId } from "react";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { unitSchema, type UnitFormData } from "@/lib/validation";
import type { Property } from "@/domain/types";

interface UnitFormProps {
  properties: Property[];
  onSubmit: (data: UnitFormData) => void;
  onCancel: () => void;
  defaultValues?: Partial<UnitFormData>;
}

export function UnitForm({ properties, onSubmit, onCancel, defaultValues }: UnitFormProps) {
  const formId = useId();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<UnitFormData>({
    resolver: zodResolver(unitSchema),
    defaultValues: { status: "Vacant", type: "T2", ...defaultValues },
  });

  return (
    <form aria-busy={isSubmitting} onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div>
        <label htmlFor={formId + "-propertyId"} className="block text-sm font-medium text-gray-700 mb-1">Bien *</label>
        <select id={formId + "-propertyId"} aria-required="true" aria-invalid={!!errors.propertyId} aria-describedby={errors.propertyId ? formId + "-propertyId-error" : undefined}
          {...register("propertyId")}
          className="w-full min-w-0 min-h-11 scroll-mt-24 text-base sm:text-sm px-3 py-2 border aria-invalid:border-red-600 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <option value="">— Sélectionner un bien —</option>
          {properties.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
        {errors.propertyId && <p id={formId + "-propertyId-error"} role="alert" className="text-red-500 text-sm mt-1">{errors.propertyId.message}</p>}
      </div>
      <div>
        <label htmlFor={formId + "-label"} className="block text-sm font-medium text-gray-700 mb-1">Libellé *</label>
        <input id={formId + "-label"} aria-required="true" aria-invalid={!!errors.label} aria-describedby={errors.label ? formId + "-label-error" : undefined}
          type="text"
          {...register("label")}
          placeholder="ex. Apt 1A, Lot 12"
          className="w-full min-w-0 min-h-11 scroll-mt-24 text-base sm:text-sm px-3 py-2 border aria-invalid:border-red-600 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
        />
        {errors.label && <p id={formId + "-label-error"} role="alert" className="text-red-500 text-sm mt-1">{errors.label.message}</p>}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor={formId + "-type"} className="block text-sm font-medium text-gray-700 mb-1">Type *</label>
          <select id={formId + "-type"} aria-required="true" {...register("type")} className="w-full min-w-0 min-h-11 scroll-mt-24 text-base sm:text-sm px-3 py-2 border aria-invalid:border-red-600 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary">
            <option value="Studio">Studio</option>
            <option value="T1">T1</option>
            <option value="T2">T2</option>
            <option value="T3">T3</option>
            <option value="T4">T4</option>
            <option value="T5+">T5+</option>
            <option value="Local">Local</option>
            <option value="Garage">Garage</option>
            <option value="Autre">Autre</option>
          </select>
        </div>
        <div>
          <label htmlFor={formId + "-status"} className="block text-sm font-medium text-gray-700 mb-1">Statut *</label>
          <select id={formId + "-status"} aria-required="true" {...register("status")} className="w-full min-w-0 min-h-11 scroll-mt-24 text-base sm:text-sm px-3 py-2 border aria-invalid:border-red-600 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary">
            <option value="Vacant">Vacant</option>
            <option value="Occupé">Occupé</option>
            <option value="En travaux">En travaux</option>
            <option value="Indispo">Indispo</option>
          </select>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label htmlFor={formId + "-floor"} className="block text-sm font-medium text-gray-700 mb-1">Étage</label>
          <input id={formId + "-floor"} type="number" {...register("floor", { setValueAs: (v) => (v === "" || Number.isNaN(Number(v)) ? undefined : Number(v)) })} className="w-full min-w-0 min-h-11 scroll-mt-24 text-base sm:text-sm px-3 py-2 border aria-invalid:border-red-600 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary" />
        </div>
        <div>
          <label htmlFor={formId + "-rooms"} className="block text-sm font-medium text-gray-700 mb-1">Pièces</label>
          <input id={formId + "-rooms"} type="number" {...register("rooms", { setValueAs: (v) => (v === "" || Number.isNaN(Number(v)) ? undefined : Number(v)) })} className="w-full min-w-0 min-h-11 scroll-mt-24 text-base sm:text-sm px-3 py-2 border aria-invalid:border-red-600 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary" />
        </div>
        <div>
          <label htmlFor={formId + "-areaM2"} className="block text-sm font-medium text-gray-700 mb-1">Surface (m²)</label>
          <input id={formId + "-areaM2"} inputMode="decimal" type="number" step="0.01" {...register("areaM2", { setValueAs: (v) => (v === "" || Number.isNaN(Number(v)) ? undefined : Number(v)) })} className="w-full min-w-0 min-h-11 scroll-mt-24 text-base sm:text-sm px-3 py-2 border aria-invalid:border-red-600 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary" />
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor={formId + "-targetRentExclCharges"} className="block text-sm font-medium text-gray-700 mb-1">Loyer cible (€/mois)</label>
          <input id={formId + "-targetRentExclCharges"} type="number" step="1" {...register("targetRentExclCharges", { setValueAs: (v) => (v === "" || Number.isNaN(Number(v)) ? undefined : Number(v)) })} className="w-full min-w-0 min-h-11 scroll-mt-24 text-base sm:text-sm px-3 py-2 border aria-invalid:border-red-600 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary" />
        </div>
        <div>
          <label htmlFor={formId + "-monthlyCharges"} className="block text-sm font-medium text-gray-700 mb-1">Charges (€/mois)</label>
          <input id={formId + "-monthlyCharges"} type="number" step="1" {...register("monthlyCharges", { setValueAs: (v) => (v === "" || Number.isNaN(Number(v)) ? undefined : Number(v)) })} className="w-full min-w-0 min-h-11 scroll-mt-24 text-base sm:text-sm px-3 py-2 border aria-invalid:border-red-600 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary" />
        </div>
      </div>
      <div>
        <label htmlFor={formId + "-notes"} className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
        <textarea id={formId + "-notes"} {...register("notes")} rows={2} className="w-full min-w-0 min-h-11 scroll-mt-24 text-base sm:text-sm px-3 py-2 border aria-invalid:border-red-600 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary" />
      </div>
      <div className="flex justify-end gap-3 pt-4 border-t">
        <button type="button" onClick={onCancel} className="px-4 py-2 border border-gray-200 rounded-lg hover:bg-gray-50">Annuler</button>
        <button type="submit" disabled={isSubmitting} className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-50">
          {isSubmitting ? "Enregistrement..." : "Enregistrer"}
        </button>
      </div>
    </form>
  );
}
