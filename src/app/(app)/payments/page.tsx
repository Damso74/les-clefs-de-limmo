import { paymentMockRepo, leaseMockRepo } from "@/domain/repositories";
import { PaymentsClient } from "./PaymentsClient";

export default async function PaymentsPage() {
  const [payments, leases] = await Promise.all([
    paymentMockRepo.list(),
    leaseMockRepo.list(),
  ]);

  return <PaymentsClient payments={payments} leases={leases} />;
}
