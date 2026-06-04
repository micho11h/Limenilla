import type { Metadata } from "next";
import { InvoiceHistoryClient } from "@/modules/invoices/components/invoice-history-client";

export const metadata: Metadata = { title: "Invoice History" };

export default function InvoicesPage() {
  return <InvoiceHistoryClient />;
}
