export type EmployeeStatus = "active" | "inactive";

export interface Employee {
  id: string;
  created_at: string;
  updated_at: string;
  full_name: string;
  profile_image: string | null;
  job_title: string;
  salary: number | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  hire_date: string | null;
  status: EmployeeStatus;
  notes: string | null;
}

export type CreateEmployeeInput = Omit<Employee, "id" | "created_at" | "updated_at">;
export type UpdateEmployeeInput = Partial<CreateEmployeeInput>;
