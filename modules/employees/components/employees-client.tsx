"use client";

import { useState, useMemo } from "react";
import { Plus, Search, Users, Pencil, Trash2, ChevronLeft, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { useLanguage } from "@/lib/i18n/context";
import { useEmployees } from "../hooks/use-employees";
import type { Employee, CreateEmployeeInput } from "../types";
import { PageContainer } from "@/components/common/page-container";
import { PageHeader } from "@/components/common/page-header";
import { EmptyState } from "@/components/common/empty-state";
import { LoadingState } from "@/components/common/loading-state";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { AddEmployeeDialog } from "./add-employee-dialog";
import { cn, formatCurrency } from "@/lib/utils";

// ─── Avatar helpers ────────────────────────────────────────────────────────────

const AVATAR_COLORS = [
  "bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300",
  "bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300",
  "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
  "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
  "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300",
  "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/40 dark:text-cyan-300",
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

function getAvatarColor(name: string): string {
  const sum = name.split("").reduce((acc, c) => acc + c.charCodeAt(0), 0);
  return AVATAR_COLORS[sum % AVATAR_COLORS.length];
}

// ─── Employee Avatar ───────────────────────────────────────────────────────────

function EmployeeAvatar({ employee }: { employee: Employee }) {
  return (
    <Avatar className="h-9 w-9 shrink-0">
      <AvatarImage src={employee.profile_image ?? undefined} alt={employee.full_name} />
      <AvatarFallback className={cn("text-xs font-semibold", getAvatarColor(employee.full_name))}>
        {getInitials(employee.full_name)}
      </AvatarFallback>
    </Avatar>
  );
}

// ─── Hire date formatter (timezone-safe for YYYY-MM-DD strings) ───────────────

function formatHireDate(dateStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(new Date(y, m - 1, d));
}

// ─── Constants ────────────────────────────────────────────────────────────────

const ITEMS_PER_PAGE = 10;

// ─── Main Component ───────────────────────────────────────────────────────────

export function EmployeesClient() {
  const { t, isRTL } = useLanguage();
  const { employees, loading, addEmployee, editEmployee, removeEmployee } = useEmployees();

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [currentPage, setCurrentPage] = useState(1);

  const [open, setOpen] = useState(false);
  const [editItem, setEditItem] = useState<Employee | undefined>(undefined);
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Employee | undefined>(undefined);
  const [deleting, setDeleting] = useState(false);

  // ── Unique job titles for role filter ─────────────────────────────────────
  const roles = useMemo(
    () => ["all", ...Array.from(new Set(employees.map((e) => e.job_title))).sort()],
    [employees]
  );

  // ── Filtered employees ─────────────────────────────────────────────────────
  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return employees.filter((e) => {
      const matchSearch =
        !q ||
        e.full_name.toLowerCase().includes(q) ||
        e.job_title.toLowerCase().includes(q) ||
        (e.email?.toLowerCase().includes(q) ?? false) ||
        (e.phone?.includes(q) ?? false);
      const matchRole = roleFilter === "all" || e.job_title === roleFilter;
      const matchStatus = statusFilter === "all" || e.status === statusFilter;
      return matchSearch && matchRole && matchStatus;
    });
  }, [employees, search, roleFilter, statusFilter]);

  // ── Pagination ─────────────────────────────────────────────────────────────
  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const paginated = filtered.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  function handleSearch(val: string) {
    setSearch(val);
    setCurrentPage(1);
  }
  function handleRoleFilter(val: string) {
    setRoleFilter(val);
    setCurrentPage(1);
  }
  function handleStatusFilter(val: "all" | "active" | "inactive") {
    setStatusFilter(val);
    setCurrentPage(1);
  }

  // ── CRUD ───────────────────────────────────────────────────────────────────
  function handleAdd() {
    setEditItem(undefined);
    setOpen(true);
  }
  function handleEdit(e: Employee) {
    setEditItem(e);
    setOpen(true);
  }
  function handleDialogOpenChange(next: boolean) {
    setOpen(next);
    if (!next) setEditItem(undefined);
  }

  async function handleFormSubmit(data: CreateEmployeeInput) {
    setSubmitting(true);
    try {
      if (editItem) {
        const updated = await editEmployee(editItem.id, data);
        toast.success(`"${updated.full_name}" updated!`);
      } else {
        const created = await addEmployee(data);
        toast.success(`"${created.full_name}" added!`);
      }
      setOpen(false);
      setEditItem(undefined);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteConfirm() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await removeEmployee(deleteTarget.id);
      toast.success(`"${deleteTarget.full_name}" removed.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete.");
    } finally {
      setDeleting(false);
      setDeleteTarget(undefined);
    }
  }

  const selectClass =
    "h-10 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

  const addButton = (
    <Button onClick={handleAdd}>
      <Plus className="me-2 h-4 w-4" />
      {t("employees.addButton")}
    </Button>
  );

  const PrevIcon = isRTL ? ChevronRight : ChevronLeft;
  const NextIcon = isRTL ? ChevronLeft : ChevronRight;

  return (
    <PageContainer>
      <PageHeader
        title={t("employees.pageTitle")}
        description={t("employees.pageDescription")}
        action={addButton}
      />

      {/* ── Search + Filter Toolbar ── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground pointer-events-none" />
          <Input
            placeholder={t("employees.searchPlaceholder")}
            value={search}
            onChange={(e) => handleSearch(e.target.value)}
            className="ps-9"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => handleRoleFilter(e.target.value)}
          className={selectClass}
        >
          {roles.map((role) => (
            <option key={role} value={role}>
              {role === "all" ? t("employees.filterRole") : role}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => handleStatusFilter(e.target.value as "all" | "active" | "inactive")}
          className={selectClass}
        >
          <option value="all">{t("employees.filterStatus")}</option>
          <option value="active">{t("employees.filterActive")}</option>
          <option value="inactive">{t("employees.filterInactive")}</option>
        </select>
      </div>

      {/* ── Result count ── */}
      {!loading && employees.length > 0 && (
        <p className="text-sm text-muted-foreground">
          {t("employees.employeeCount", { count: String(filtered.length) })}
        </p>
      )}

      {/* ── Content ── */}
      {loading ? (
        <LoadingState rows={5} />
      ) : filtered.length === 0 ? (
        employees.length === 0 ? (
          <EmptyState
            icon={Users}
            title={t("employees.emptyTitle")}
            description={t("employees.emptyDescription")}
            action={
              <Button onClick={handleAdd}>
                <Plus className="me-2 h-4 w-4" />
                {t("employees.addButton")}
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon={Search}
            title={t("employees.noResults")}
            description={t("employees.noResultsDescription")}
          />
        )
      ) : (
        <>
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("employees.colEmployee")}</TableHead>
                    <TableHead className="hidden md:table-cell">
                      {t("employees.colSalary")}
                    </TableHead>
                    <TableHead className="hidden lg:table-cell">
                      {t("employees.colPhone")}
                    </TableHead>
                    <TableHead className="hidden lg:table-cell">
                      {t("employees.colHireDate")}
                    </TableHead>
                    <TableHead>{t("employees.colStatus")}</TableHead>
                    <TableHead className="text-end">{t("employees.colActions")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginated.map((employee) => (
                    <EmployeeRow
                      key={employee.id}
                      employee={employee}
                      onEdit={handleEdit}
                      onDelete={setDeleteTarget}
                      t={t}
                    />
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* ── Pagination ── */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                {t("employees.pageOf", {
                  current: String(currentPage),
                  total: String(totalPages),
                })}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                >
                  <PrevIcon className="h-4 w-4 me-1" />
                  {t("employees.prevPage")}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                >
                  {t("employees.nextPage")}
                  <NextIcon className="h-4 w-4 ms-1" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      <AddEmployeeDialog
        open={open}
        onOpenChange={handleDialogOpenChange}
        onSubmit={handleFormSubmit}
        editItem={editItem}
        submitting={submitting}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(v) => {
          if (!v) setDeleteTarget(undefined);
        }}
        title={t("employees.deleteTitle")}
        description={t("employees.deleteDescription", {
          name: deleteTarget?.full_name ?? "",
        })}
        loading={deleting}
        onConfirm={handleDeleteConfirm}
      />
    </PageContainer>
  );
}

// ─── Employee Table Row ────────────────────────────────────────────────────────

function EmployeeRow({
  employee,
  onEdit,
  onDelete,
  t,
}: {
  employee: Employee;
  onEdit: (e: Employee) => void;
  onDelete: (e: Employee) => void;
  t: (key: string, vars?: Record<string, string>) => string;
}) {
  const isActive = employee.status === "active";

  return (
    <TableRow className="group">
      {/* Employee — always visible */}
      <TableCell>
        <div className="flex items-center gap-3">
          <EmployeeAvatar employee={employee} />
          <div className="min-w-0">
            <p className="font-medium leading-tight truncate">{employee.full_name}</p>
            <p className="text-xs text-muted-foreground truncate">{employee.job_title}</p>
          </div>
        </div>
      </TableCell>

      {/* Salary — md+ */}
      <TableCell className="hidden md:table-cell">
        <span className="text-sm font-medium">
          {employee.salary != null ? formatCurrency(employee.salary) : "—"}
        </span>
      </TableCell>

      {/* Phone — lg+ */}
      <TableCell className="hidden lg:table-cell">
        <span className="text-sm text-muted-foreground">
          {employee.phone ?? "—"}
        </span>
      </TableCell>

      {/* Hire Date — lg+ */}
      <TableCell className="hidden lg:table-cell">
        <span className="text-sm text-muted-foreground">
          {employee.hire_date ? formatHireDate(employee.hire_date) : "—"}
        </span>
      </TableCell>

      {/* Status */}
      <TableCell>
        <Badge
          variant={isActive ? "default" : "secondary"}
          className={
            isActive
              ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-transparent dark:bg-emerald-900/40 dark:text-emerald-300"
              : "text-muted-foreground"
          }
        >
          {isActive ? t("employees.statusActive") : t("employees.statusInactive")}
        </Badge>
      </TableCell>

      {/* Actions */}
      <TableCell>
        <div className="flex items-center justify-end gap-1 opacity-0 transition-opacity group-hover:opacity-100">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={() => onEdit(employee)}
          >
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-destructive hover:text-destructive"
            onClick={() => onDelete(employee)}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </TableCell>
    </TableRow>
  );
}
