import type { ISODate, Payment, PaymentComputedStatus } from "@/domain/types";

/** Le trop-perçu d'une échéance ne solde pas les autres. */
export function totalOutstanding(payments: Payment[]): number {
  return payments.reduce((sum, p) => sum + Math.max(0, p.amountDue - p.amountPaid), 0);
}

export function isPaymentLate(payment: Payment, asOf: ISODate): boolean {
  return payment.dueDate < asOf && payment.amountPaid < payment.amountDue;
}

export function paymentStatus(payment: Payment, asOf: ISODate): PaymentComputedStatus {
  if (payment.amountPaid >= payment.amountDue) return "Payé";
  if (payment.amountPaid > 0) return "Partiel";
  return isPaymentLate(payment, asOf) ? "En retard" : "Non payé";
}

/** Un paiement partiel peut aussi être en retard. Le statut de la démo peut dater. */
export function getPaymentGroups(payments: Payment[], asOf: ISODate) {
  const all = payments.map((payment) => ({
    ...payment,
    computedStatus: paymentStatus(payment, asOf),
  }));
  const unpaid = all.filter((p) => p.computedStatus !== "Payé");
  return {
    all,
    paid: all.filter((p) => p.computedStatus === "Payé"),
    unpaid,
    late: unpaid.filter((p) => isPaymentLate(p, asOf)),
    outstanding: totalOutstanding(unpaid),
  };
}
