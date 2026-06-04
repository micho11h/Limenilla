import { createClient } from "@/lib/supabase/client";
import type { Employee, CreateEmployeeInput, UpdateEmployeeInput } from "../types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const q = () => createClient() as any;

export async function getEmployees(): Promise<Employee[]> {
  const { data, error } = await q().from("employees").select("*").order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function createEmployee(data: CreateEmployeeInput): Promise<Employee> {
  const { data: created, error } = await q().from("employees").insert(data).select().single();
  if (error) throw error;
  return created;
}

export async function updateEmployee(id: string, data: UpdateEmployeeInput): Promise<Employee> {
  const { data: updated, error } = await q()
    .from("employees").update({ ...data, updated_at: new Date().toISOString() }).eq("id", id).select().single();
  if (error) throw error;
  return updated;
}

export async function deleteEmployee(id: string): Promise<void> {
  const { error } = await q().from("employees").delete().eq("id", id);
  if (error) throw error;
}
