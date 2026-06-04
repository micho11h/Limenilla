import type { Metadata } from "next";
import { RecipesClient } from "@/modules/recipes/components/recipes-client";

export const metadata: Metadata = { title: "Recipes" };

export default function RecipesPage() {
  return <RecipesClient />;
}
