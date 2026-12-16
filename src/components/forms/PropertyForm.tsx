"use client";

import { useId } from "react";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { propertySchema, type PropertyFormData } from "@/lib/validation";

interface PropertyFormProps {
  onSubmit: (data: PropertyFormData) => void;
  onCancel: () => void;
  defaultValues?: Partial<PropertyFormData>;
}

export function PropertyForm({ onSubmit, onCancel, defaultValues }: PropertyFormProps) {
  const formId = useId();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<PropertyFormData>({
    resolver: zodResolver(propertySchema),
    defaultValues: { type: "Immeuble", ...defaultValues },
  });

  return (
    <form aria-busy={isSubmitting} onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div>
        <label htmlFor={formId + "-name"} className="block text-sm font-medium text-gray-700 mb-1">Nom *</label>
        <input id={formId + "-name"} aria-required="true" aria-invalid={!!errors.name} aria-describedby={errors.name ? formId + "-name-error" : undefined}
          type="text"
          {...register("name")}
          className="w-full min-w-0 min-h-11 scroll-mt-24 text-base sm:text-sm px-3 py-2 border aria-invalid:border-red-600 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
        />
        {errors.name && <p id={formId + "-name-error"} role="alert" className="text-red-500 text-sm mt-1">{errors.name.message}</p>}
      </div>
      <div>
        <label htmlFor={formId + "-address"} className="block text-sm font-medium text-gray-700 mb-1">Adresse *</label>
        <input id={formId + "-address"} aria-required="true" aria-invalid={!!errors.address} aria-describedby={errors.address ? formId + "-address-error" : undefined}
          type="text"
          {...register("address")}
          className="w-full min-w-0 min-h-11 scroll-mt-24 text-base sm:text-sm px-3 py-2 border aria-invalid:border-red-600 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
        />
        {errors.address && <p id={formId + "-address-error"} role="alert" className="text-red-500 text-sm mt-1">{errors.address.message}</p>}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor={formId + "-city"} className="block text-sm font-medium text-gray-700 mb-1">Ville *</label>
          <input id={formId + "-city"} aria-required="true" aria-invalid={!!errors.city} aria-describedby={errors.city ? formId + "-city-error" : undefined}
            type="text"
            {...register("city")}
            className="w-full min-w-0 min-h-11 scroll-mt-24 text-base sm:text-sm px-3 py-2 border aria-invalid:border-red-600 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
          />
          {errors.city && <p id={formId + "-city-error"} role="alert" className="text-red-500 text-sm mt-1">{errors.city.message}</p>}
        </div>
        <div>
          <label htmlFor={formId + "-postalCode"} className="block text-sm font-medium text-gray-700 mb-1">Code postal *</label>
          <input id={formId + "-postalCode"} aria-required="true" aria-invalid={!!errors.postalCode} aria-describedby={errors.postalCode ? formId + "-postalCode-error" : undefined}
            type="text"
            {...register("postalCode")}
            className="w-full min-w-0 min-h-11 scroll-mt-24 text-base sm:text-sm px-3 py-2 border aria-invalid:border-red-600 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
          />
          {errors.postalCode && <p id={formId + "-postalCode-error"} role="alert" className="text-red-500 text-sm mt-1">{errors.postalCode.message}</p>}
        </div>
      </div>
      <div>
        <label htmlFor={formId + "-type"} className="block text-sm font-medium text-gray-700 mb-1">Type *</label>
        <select id={formId + "-type"} aria-required="true"
          {...register("type")}
          className="w-full min-w-0 min-h-11 scroll-mt-24 text-base sm:text-sm px-3 py-2 border aria-invalid:border-red-600 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <option value="Immeuble">Immeuble</option>
          <option value="Maison">Maison</option>
          <option value="Terrain">Terrain</option>
          <option value="Local">Local</option>
          <option value="Autre">Autre</option>
        </select>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor={formId + "-purchaseDate"} className="block text-sm font-medium text-gray-700 mb-1">Date d&apos;achat</label>
          <input id={formId + "-purchaseDate"} type="date" {...register("purchaseDate")} className="w-full min-w-0 min-h-11 scroll-mt-24 text-base sm:text-sm px-3 py-2 border aria-invalid:border-red-600 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary" />
        </div>
        <div>
          <label htmlFor={formId + "-purchasePrice"} className="block text-sm font-medium text-gray-700 mb-1">Prix d&apos;achat (€)</label>
          <input id={formId + "-purchasePrice"}
            type="number"
            step="1"
            {...register("purchasePrice", { setValueAs: (v) => (v === "" || Number.isNaN(Number(v)) ? undefined : Number(v)) })}
            className="w-full min-w-0 min-h-11 scroll-mt-24 text-base sm:text-sm px-3 py-2 border aria-invalid:border-red-600 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor={formId + "-estimatedValue"} className="block text-sm font-medium text-gray-700 mb-1">Valeur estimée (€)</label>
          <input id={formId + "-estimatedValue"}
            type="number"
            step="1"
            {...register("estimatedValue", { setValueAs: (v) => (v === "" || Number.isNaN(Number(v)) ? undefined : Number(v)) })}
            className="w-full min-w-0 min-h-11 scroll-mt-24 text-base sm:text-sm px-3 py-2 border aria-invalid:border-red-600 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
        <div>
          <label htmlFor={formId + "-annualPropertyTax"} className="block text-sm font-medium text-gray-700 mb-1">Taxe foncière annuelle (€)</label>
          <input id={formId + "-annualPropertyTax"}
            type="number"
            step="1"
            {...register("annualPropertyTax", { setValueAs: (v) => (v === "" || Number.isNaN(Number(v)) ? undefined : Number(v)) })}
            className="w-full min-w-0 min-h-11 scroll-mt-24 text-base sm:text-sm px-3 py-2 border aria-invalid:border-red-600 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
      </div>
      <div>
        <label htmlFor={formId + "-annualCharges"} className="block text-sm font-medium text-gray-700 mb-1">Charges annuelles (€)</label>
        <input id={formId + "-annualCharges"}
          type="number"
          step="1"
          {...register("annualCharges", { setValueAs: (v) => (v === "" || Number.isNaN(Number(v)) ? undefined : Number(v)) })}
          className="w-full min-w-0 min-h-11 scroll-mt-24 text-base sm:text-sm px-3 py-2 border aria-invalid:border-red-600 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
        />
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
