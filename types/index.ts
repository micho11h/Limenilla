export type { Database, Json } from "./supabase";
export type { Sweet, SweetInsert, SweetUpdate, SweetCategory, SweetWithRecipes } from "./sweets";
export type { Ingredient, IngredientInsert, IngredientUpdate, MeasurementUnit, IngredientWithInventory } from "./ingredients";
export type { Recipe, RecipeInsert, RecipeUpdate, RecipeIngredient, RecipeIngredientInsert, RecipeWithIngredients } from "./recipes";
export type { InventoryItem, InventoryInsert, InventoryUpdate, StockStatus, InventoryWithIngredient } from "./inventory";
export { getStockStatus } from "./inventory";

export interface ApiResponse<T> {
  data: T | null;
  error: string | null;
}

export interface PaginatedResponse<T> {
  data: T[];
  count: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface SelectOption {
  label: string;
  value: string;
}
