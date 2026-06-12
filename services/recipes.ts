import { createClient } from "@/lib/supabase/client";
import type { Recipe, RecipeInsert, RecipeUpdate } from "@/types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const q = () => createClient() as any;

export async function getRecipes(): Promise<Recipe[]> {
  const { data, error } = await q()
    .from("recipes")
    .select("*, ingredients:recipe_ingredients(*, ingredient:ingredients(name, unit))")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as Recipe[];
}

export async function getRecipeById(id: string): Promise<Recipe | null> {
  const { data, error } = await q()
    .from("recipes")
    .select("*, ingredients:recipe_ingredients(*, ingredient:ingredients(name, unit))")
    .eq("id", id).single();
  if (error) throw new Error(error.message);
  return data as Recipe | null;
}

export async function createRecipe(recipe: RecipeInsert): Promise<Recipe> {
  const { data, error } = await q().from("recipes").insert(recipe).select().single();
  if (error) throw new Error(error.message);
  return data as Recipe;
}

export async function updateRecipe(id: string, recipe: RecipeUpdate): Promise<Recipe> {
  const { data, error } = await q().from("recipes").update(recipe).eq("id", id).select().single();
  if (error) throw new Error(error.message);
  return data as Recipe;
}

export async function deleteRecipe(id: string): Promise<void> {
  const { error } = await q().from("recipes").delete().eq("id", id);
  if (error) throw new Error(error.message);
}
