import type { Database } from "./supabase";

export type Sweet = Database["public"]["Tables"]["sweets"]["Row"];
export type SweetInsert = Database["public"]["Tables"]["sweets"]["Insert"];
export type SweetUpdate = Database["public"]["Tables"]["sweets"]["Update"];

export type SweetCategory =
  | "chocolate"
  | "oriental"
  | "french"
  | "fudge"
  | "caramel"
  | "other";

export interface SweetWithRecipes extends Sweet {
  recipes?: import("./recipes").Recipe[];
}
