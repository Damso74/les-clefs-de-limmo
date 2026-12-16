"use client";

import { useId } from "react";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { tenantSchema, type TenantFormData } from "@/lib/validation";

interface TenantFormProps {
  onSubmit: (data: TenantFormData) => void;
  onCancel: () => void;
  defaultValues?: Partial<TenantFormData>;
}

export function TenantForm({ onSubmit, onCancel, defaultValues }: TenantFormProps) {
  const formId = useId();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<TenantFormData>({
    resolver: zodResolver(tenantSchema),
    defaultValues,
  });

  return (
    <form aria-busy={isSubmitting} onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor={formId + "-lastName"} className="block text-sm font-medium text-gray-700 mb-1">Nom *</label>
          <input id={formId + "-lastName"} aria-required="true" aria-invalid={!!errors.lastName} aria-describedby={errors.lastName ? formId + "-lastName-error" : undefined} type="text" {...register("lastName")} className="w-full min-w-0 min-h-11 scroll-mt-24 text-base sm:text-sm px-3 py-2 border aria-invalid:border-red-600 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary" />
          {errors.lastName && <p id={formId + "-lastName-error"} role="alert" className="text-red-500 text-sm mt-1">{errors.lastName.message}</p>}
        </div>
        <div>
          <label htmlFor={formId + "-firstName"} className="block text-sm font-medium text-gray-700 mb-1">Prénom *</label>
          <input id={formId + "-firstName"} aria-required="true" aria-invalid={!!errors.firstName} aria-describedby={errors.firstName ? formId + "-firstName-error" : undefined} type="text" {...register("firstName")} className="w-full min-w-0 min-h-11 scroll-mt-24 text-base sm:text-sm px-3 py-2 border aria-invalid:border-red-600 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary" />
          {errors.firstName && <p id={formId + "-firstName-error"} role="alert" className="text-red-500 text-sm mt-1">{errors.firstName.message}</p>}
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor={formId + "-phone"} className="block text-sm font-medium text-gray-700 mb-1">Téléphone</label>
          <input id={formId + "-phone"} autoCapitalize="none" spellCheck={false} type="tel" {...register("phone")} className="w-full min-w-0 min-h-11 scroll-mt-24 text-base sm:text-sm px-3 py-2 border aria-invalid:border-red-600 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary" />
        </div>
        <div>
          <label htmlFor={formId + "-email"} className="block text-sm font-medium text-gray-700 mb-1">Email</label>
          <input id={formId + "-email"} aria-invalid={!!errors.email} aria-describedby={errors.email ? formId + "-email-error" : undefined} autoCapitalize="none" spellCheck={false} type="email" {...register("email")} className="w-full min-w-0 min-h-11 scroll-mt-24 text-base sm:text-sm px-3 py-2 border aria-invalid:border-red-600 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary" />
          {errors.email && <p id={formId + "-email-error"} role="alert" className="text-red-500 text-sm mt-1">{errors.email.message}</p>}
        </div>
      </div>
      <div>
        <label htmlFor={formId + "-birthDate"} className="block text-sm font-medium text-gray-700 mb-1">Date de naissance</label>
        <input id={formId + "-birthDate"} type="date" {...register("birthDate")} className="w-full min-w-0 min-h-11 scroll-mt-24 text-base sm:text-sm px-3 py-2 border aria-invalid:border-red-600 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary" />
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
