import type { Metadata } from "next";
import { InventoryClient } from "@/modules/inventory/components/inventory-client";

export const metadata: Metadata = { title: "Inventory" };

export default function InventoryPage() {
  return <InventoryClient />;
}
