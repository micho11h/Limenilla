import type { Metadata } from "next";
import { SweetsClient } from "@/modules/sweets/components/sweets-client";

export const metadata: Metadata = { title: "Sweets" };

export default function SweetsPage() {
  return <SweetsClient />;
}
