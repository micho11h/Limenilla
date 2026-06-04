import { EmployeesClient } from "@/modules/employees/components/employees-client";

export const metadata = {
  title: "Employees | Limenilla",
  description: "Manage your shop staff and team members.",
};

export default function EmployeesPage() {
  return <EmployeesClient />;
}
