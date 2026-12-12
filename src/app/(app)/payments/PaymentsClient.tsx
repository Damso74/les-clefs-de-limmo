"use client";

import { useState, useMemo } from "react";
import { Plus } from "lucide-react";
import type { Payment, Lease } from "@/domain/types";
import { getPaymentGroups } from "@/domain/services/payment.service";
import { formatMoney, today } from "@/lib/utils";
import { DataTable } from "@/components/tables/DataTable";
import { paymentColumns } from "@/components/tables/columns";
import { FilterButton } from "@/components/ui/FilterButton";
import { Modal } from "@/components/ui/Modal";
import { PaymentForm } from "@/components/forms";
import type { PaymentFormData } from "@/lib/validation";

interface PaymentsClientProps {
  payments: Payment[];
  leases: Lease[];
}

type FilterType = "all" | "paid" | "late" | "unpaid";

export function PaymentsClient({ payments: initialPayments, leases }: PaymentsClientProps) {
  const [payments, setPayments] = useState(initialPayments);
  const [filter, setFilter] = useState<FilterType>("all");
  const [isModalOpen, setIsModalOpen] = useState(false);

  const asOf = today();
  const groups = useMemo(() => getPaymentGroups(payments, asOf), [payments, asOf]);

  const handleAddPayment = (data: PaymentFormData) => {
    // Create new payment (demo mode - in-memory)
    const newPayment: Payment = {
      id: `PM${String(payments.length + 1).padStart(4, "0")}`,
      leaseId: data.leaseId,
      period: data.period,
      dueDate: data.dueDate,
      amountDue: data.amountDue,
      amountPaid: data.amountPaid,
      paidAt: data.paidAt,
      method: data.method,
      comment: data.comment,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    setPayments([...payments, newPayment]);
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Paiements</h1>
        <p className="text-gray-500 mt-1" aria-live="polite">
          {groups.all.length} échéance{groups.all.length > 1 ? "s" : ""} •{" "}
          {groups.paid.length} réglée{groups.paid.length > 1 ? "s" : ""} •{" "}
          {groups.unpaid.length} impayée{groups.unpaid.length > 1 ? "s" : ""} dont {groups.late.length} en retard
          {" • "}{formatMoney(groups.outstanding)} à encaisser
        </p>
      </div>
      <div className="flex justify-end mb-4">
        <button
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Ajouter un paiement
        </button>
      </div>

      <DataTable
        columns={paymentColumns}
        data={groups[filter]}
        searchPlaceholder="Rechercher un paiement..."
        filters={
          <>
            <FilterButton
              label="Tous"
              active={filter === "all"}
              onClick={() => setFilter("all")}
              count={groups.all.length}
            />
            <FilterButton
              label="Payés"
              active={filter === "paid"}
              onClick={() => setFilter("paid")}
              count={groups.paid.length}
            />
            <FilterButton
              label="En retard"
              active={filter === "late"}
              onClick={() => setFilter("late")}
              count={groups.late.length}
            />
            <FilterButton
              label="Impayés"
              active={filter === "unpaid"}
              onClick={() => setFilter("unpaid")}
              count={groups.unpaid.length}
            />
          </>
        }
      />

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Ajouter un paiement"
        size="md"
      >
        <PaymentForm
          leases={leases}
          onSubmit={handleAddPayment}
          onCancel={() => setIsModalOpen(false)}
        />
      </Modal>
    </div>
  );
}
