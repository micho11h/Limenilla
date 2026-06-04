import type { Database } from "./supabase";

export type Recipe = Database["public"]["Tables"]["recipes"]["Row"];
export type RecipeInsert = Database["public"]["Tables"]["recipes"]["Insert"];
export type RecipeUpdate = Database["public"]["Tables"]["recipes"]["Update"];

export type RecipeIngredient =
  Database["public"]["Tables"]["recipe_ingredients"]["Row"];
export type RecipeIngredientInsert =
  Database["public"]["Tables"]["recipe_ingredients"]["Insert"];

export interface RecipeWithIngredients extends Recipe {
  recipe_ingredients?: Array<
    RecipeIngredient & {
      ingredient?: import("./ingredients").Ingredient;
    }
  >;
}
