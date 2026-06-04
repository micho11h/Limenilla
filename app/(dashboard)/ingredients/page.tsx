import type { Metadata } from "next";
import { IngredientsClient } from "@/modules/ingredients/components/ingredients-client";

export const metadata: Metadata = { title: "Ingredients" };

export default function IngredientsPage() {
  return <IngredientsClient />;
}
