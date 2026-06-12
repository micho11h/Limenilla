import { createClient } from "@/lib/supabase/client";
import type { Ingredient, IngredientInsert, IngredientUpdate } from "@/types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const q = () => createClient() as any;

export async function getIngredients(): Promise<Ingredient[]> {
  const { data, error } = await q().from("ingredients").select("*").order("name", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as Ingredient[];
}

export async function getIngredientById(id: string): Promise<Ingredient | null> {
  const { data, error } = await q().from("ingredients").select("*").eq("id", id).single();
  if (error) throw new Error(error.message);
  return data as Ingredient | null;
}

export async function createIngredient(ingredient: IngredientInsert): Promise<Ingredient> {
  const { data, error } = await q().from("ingredients").insert(ingredient).select().single();
  if (error) throw new Error(error.message);
  return data as Ingredient;
}

export async function updateIngredient(id: string, ingredient: IngredientUpdate): Promise<Ingredient> {
  const { data, error } = await q().from("ingredients").update(ingredient).eq("id", id).select().single();
  if (error) throw new Error(error.message);
  return data as Ingredient;
}

export async function deleteIngredient(id: string): Promise<void> {
  const { error } = await q().from("ingredients").delete().eq("id", id);
  if (error) throw new Error(error.message);
}
