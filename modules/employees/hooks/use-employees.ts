"use client";

import { useState, useCallback, useEffect } from "react";
import {
  getEmployees,
  createEmployee,
  updateEmployee,
  deleteEmployee,
} from "../services";
import type { Employee, CreateEmployeeInput, UpdateEmployeeInput } from "../types";

export function useEmployees() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchEmployees = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getEmployees();
      setEmployees(data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);

  const addEmployee = useCallback(async (data: CreateEmployeeInput): Promise<Employee> => {
    const created = await createEmployee(data);
    setEmployees((prev) => [created, ...prev]);
    return created;
  }, []);

  const editEmployee = useCallback(
    async (id: string, data: UpdateEmployeeInput): Promise<Employee> => {
      const updated = await updateEmployee(id, data);
      setEmployees((prev) => prev.map((e) => (e.id === id ? updated : e)));
      return updated;
    },
    []
  );

  const removeEmployee = useCallback(async (id: string): Promise<void> => {
    await deleteEmployee(id);
    setEmployees((prev) => prev.filter((e) => e.id !== id));
  }, []);

  return { employees, loading, fetchEmployees, addEmployee, editEmployee, removeEmployee };
}
