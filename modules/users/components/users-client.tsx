"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import {
  Plus, Pencil, Trash2, ShieldCheck, User, KeyRound, LockOpen,
  Search, Users, UserCheck, UserX, ShieldAlert,
} from "lucide-react";
import { toast } from "sonner";
import { useLanguage } from "@/lib/i18n/context";
import { useAuth } from "@/modules/auth/context";
import { authService } from "@/modules/auth/services";
import type { StoredUser } from "@/modules/auth/types";
import { PageContainer } from "@/components/common/page-container";
import { PageHeader } from "@/components/common/page-header";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { AccountFormDialog } from "./account-form-dialog";
import { ResetPasswordDialog } from "./password-management-dialogs";
import { ActivityLogPanel } from "./activity-log-panel";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getInitials(name: string) {
  const p = name.trim().split(/\s+/);
  return p.length >= 2
    ? (p[0][0] + p[p.length - 1][0]).toUpperCase()
    : name.slice(0, 2).toUpperCase();
}

function formatDate(iso?: string) {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium", timeStyle: "short",
  }).format(new Date(iso));
}

const STATUS_CFG = {
  active:    { label: "auth.statusActive",    cls: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400" },
  inactive:  { label: "auth.statusInactive",  cls: "bg-muted text-muted-foreground" },
  suspended: { label: "auth.statusSuspended", cls: "bg-orange-100 text-orange-700 dark:bg-orange-950/50 dark:text-orange-400" },
} as const;

// ─── Stat card ────────────────────────────────────────────────────────────────

function StatCard({ label, value, icon, color }: {
  label: string; value: number;
  icon: React.ReactNode;
  color?: "emerald" | "orange" | "muted";
}) {
  const cls = color === "emerald" ? "text-emerald-600 dark:text-emerald-400"
    : color === "orange"  ? "text-orange-600 dark:text-orange-400"
    : "text-muted-foreground";
  return (
    <div className="rounded-xl border bg-card px-4 py-3 flex items-center gap-3">
      <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted ${cls}`}>
        {icon}
      </div>
      <div>
        <p className="text-xl font-bold tabular-nums">{value}</p>
        <p className="text-xs text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}

// ─── Role badge ───────────────────────────────────────────────────────────────

function RoleBadge({ role }: { role: string }) {
  const { t } = useLanguage();
  return role === "manager" ? (
    <Badge variant="default" className="bg-primary/15 text-primary border-transparent hover:bg-primary/15 gap-1 shrink-0">
      <ShieldCheck className="h-3 w-3" />
      {t("auth.roleManager")}
    </Badge>
  ) : (
    <Badge variant="secondary" className="gap-1 shrink-0">
      <User className="h-3 w-3" />
      {t("auth.roleEmployee")}
    </Badge>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export function UsersClient() {
  const { t } = useLanguage();
  const { user: currentUser } = useAuth();

  // Data
  const [users, setUsers]     = useState<StoredUser[]>([]);
  const [logRefresh, setLogRefresh] = useState(0);

  // Filters
  const [search, setSearch]         = useState("");
  const [roleFilter, setRoleFilter]   = useState<"all" | "manager" | "employee">("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive" | "suspended" | "locked">("all");

  // Dialog state
  const [formOpen, setFormOpen]     = useState(false);
  const [editTarget, setEditTarget] = useState<StoredUser | undefined>();
  const [resetPwTarget, setResetPwTarget] = useState<StoredUser | undefined>();
  const [deleteTarget, setDeleteTarget]   = useState<StoredUser | undefined>();
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting]     = useState(false);

  const load = useCallback(async () => {
    try { setUsers(await authService.getAllUsers()); } catch { /* ignore */ }
  }, []);

  useEffect(() => { load(); }, [load]);

  // ── Stats ──────────────────────────────────────────────────────────────────
  const stats = useMemo(() => ({
    total:     users.length,
    active:    users.filter(u => u.status === "active").length,
    inactive:  users.filter(u => u.status === "inactive").length,
    suspended: users.filter(u => u.status === "suspended" || u.failed_attempts >= 5).length,
  }), [users]);

  // ── Filtered list ──────────────────────────────────────────────────────────
  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return users.filter(u => {
      if (q && !u.full_name.toLowerCase().includes(q) && !u.email.toLowerCase().includes(q)) return false;
      if (roleFilter !== "all" && u.role !== roleFilter) return false;
      if (statusFilter === "locked")    return u.failed_attempts >= 5;
      if (statusFilter !== "all" && u.status !== statusFilter) return false;
      return true;
    });
  }, [users, search, roleFilter, statusFilter]);

  // ── Handlers ───────────────────────────────────────────────────────────────

  async function handleFormSubmit(values: { full_name: string; email: string; password?: string; role: "manager" | "employee"; status: "active" | "inactive" | "suspended"; permissions: StoredUser["permissions"]; isEditing: boolean }) {
    setSubmitting(true);
    try {
      if (values.isEditing && editTarget) {
        await authService.updateUser(editTarget.id, {
          full_name:   values.full_name,
          email:       values.email,
          role:        values.role,
          status:      values.status,
          permissions: values.permissions,
          ...(values.password ? { password: values.password } : {}),
        });
        toast.success(t("auth.accountUpdated"));
      } else {
        await authService.createUser({
          full_name:   values.full_name,
          email:       values.email,
          password:    values.password!,
          role:        values.role,
          status:      values.status,
          permissions: values.permissions,
        });
        toast.success(t("auth.accountCreated"));
      }
      load(); setLogRefresh(n => n + 1); setFormOpen(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      if      (msg === "EMAIL_EXISTS")            toast.error(t("auth.errorEmailExists"));
      else if (msg === "PASSWORD_HISTORY_CONFLICT") toast.error(t("auth.errorPasswordHistory"));
      else toast.error(msg || t("auth.errorGeneric"));
    } finally { setSubmitting(false); }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    if (deleteTarget.id === currentUser?.id) {
      toast.error(t("auth.errorCannotDeleteSelf")); setDeleteTarget(undefined); return;
    }
    setDeleting(true);
    try {
      await authService.deleteUser(deleteTarget.id);
      await load(); setLogRefresh(n => n + 1);
      toast.success(t("auth.accountDeleted"));
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      if (msg === "LAST_MANAGER") toast.error(t("auth.errorLastManager"));
      else toast.error(msg || t("auth.errorGeneric"));
    } finally { setDeleting(false); setDeleteTarget(undefined); }
  }

  async function handleUnlock(u: StoredUser) {
    await authService.unlockAccount(u.id);
    load(); setLogRefresh(n => n + 1);
    toast.success(t("auth.accountUnlocked"));
  }

  const SELECT_CLS = "flex h-9 rounded-md border border-input bg-background px-3 py-1.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

  return (
    <PageContainer>
      <PageHeader
        title={t("auth.usersTitle")}
        description={t("auth.usersDescription")}
        action={
          <Button onClick={() => { setEditTarget(undefined); setFormOpen(true); }}>
            <Plus className="me-2 h-4 w-4" />
            {t("auth.addUser")}
          </Button>
        }
      />

      {/* Stats strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label={t("auth.statsTotal")}     value={stats.total}     icon={<Users className="h-4 w-4" />} />
        <StatCard label={t("auth.statsActive")}    value={stats.active}    icon={<UserCheck className="h-4 w-4" />} color="emerald" />
        <StatCard label={t("auth.statsInactive")}  value={stats.inactive}  icon={<UserX className="h-4 w-4" />} color="muted" />
        <StatCard label={t("auth.statsSuspended")} value={stats.suspended} icon={<ShieldAlert className="h-4 w-4" />} color="orange" />
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={t("auth.searchAccounts")}
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="ps-9 h-9"
          />
        </div>
        <select value={roleFilter} onChange={e => setRoleFilter(e.target.value as typeof roleFilter)} className={SELECT_CLS}>
          <option value="all">{t("auth.filterAllRoles")}</option>
          <option value="manager">{t("auth.roleManager")}</option>
          <option value="employee">{t("auth.roleEmployee")}</option>
        </select>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value as typeof statusFilter)} className={SELECT_CLS}>
          <option value="all">{t("auth.filterAllStatuses")}</option>
          <option value="active">{t("auth.statusActive")}</option>
          <option value="inactive">{t("auth.statusInactive")}</option>
          <option value="suspended">{t("auth.statusSuspended")}</option>
          <option value="locked">{t("auth.statusLocked")}</option>
        </select>
      </div>

      {/* Table */}
      <div className="rounded-xl border bg-card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/40 text-xs text-muted-foreground uppercase tracking-wide">
              <th className="px-4 py-3 text-start">{t("auth.colAccount")}</th>
              <th className="px-4 py-3 text-start hidden sm:table-cell">{t("auth.userRole")}</th>
              <th className="px-4 py-3 text-start">{t("auth.userStatus")}</th>
              <th className="px-4 py-3 text-start hidden lg:table-cell">{t("auth.lastLogin")}</th>
              <th className="px-4 py-3 text-start hidden xl:table-cell">{t("auth.colCreated")}</th>
              <th className="px-4 py-3 text-end">{t("employees.colActions")}</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-sm text-muted-foreground">
                  {t("auth.noAccountsFound")}
                </td>
              </tr>
            ) : filtered.map((u) => {
              const isLocked    = u.failed_attempts >= 5;
              const isSelf      = u.id === currentUser?.id;
              const statusCfg   = STATUS_CFG[u.status] ?? STATUS_CFG.inactive;
              return (
                <tr key={u.id} className="group hover:bg-muted/30 transition-colors">
                  {/* Name + email */}
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-8 w-8 shrink-0">
                        <AvatarImage src={undefined} />
                        <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
                          {getInitials(u.full_name)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="font-medium truncate">{u.full_name}</p>
                          {isSelf && <Badge variant="outline" className="text-[10px] h-4 px-1.5 shrink-0">{t("auth.you")}</Badge>}
                        </div>
                        <p className="text-xs text-muted-foreground truncate">{u.email}</p>
                      </div>
                    </div>
                  </td>

                  {/* Role */}
                  <td className="px-4 py-3 hidden sm:table-cell">
                    <RoleBadge role={u.role} />
                  </td>

                  {/* Status */}
                  <td className="px-4 py-3">
                    <div className="flex flex-col gap-1">
                      <span className={`inline-flex w-fit items-center rounded-full px-2 py-0.5 text-xs font-medium ${statusCfg.cls}`}>
                        {t(statusCfg.label)}
                      </span>
                      {isLocked && (
                        <span className="inline-flex w-fit items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-400">
                          <ShieldAlert className="h-3 w-3" />
                          {t("auth.statusLocked")}
                        </span>
                      )}
                    </div>
                  </td>

                  {/* Last login */}
                  <td className="px-4 py-3 hidden lg:table-cell text-xs text-muted-foreground">
                    {formatDate(u.last_login)}
                  </td>

                  {/* Created */}
                  <td className="px-4 py-3 hidden xl:table-cell text-xs text-muted-foreground">
                    {formatDate(u.created_at)}
                  </td>

                  {/* Actions */}
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button variant="ghost" size="icon" className="h-8 w-8" title={t("auth.editUser")}
                        onClick={() => { setEditTarget(u); setFormOpen(true); }}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-primary/70 hover:text-primary" title={t("auth.resetPassword")}
                        onClick={() => setResetPwTarget(u)}>
                        <KeyRound className="h-3.5 w-3.5" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-orange-500/70 hover:text-orange-600"
                        title={t("auth.unlockAccount")} disabled={!isLocked && u.status !== "suspended"}
                        onClick={() => handleUnlock(u)}>
                        <LockOpen className="h-3.5 w-3.5" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive/70 hover:text-destructive"
                        disabled={isSelf} title={t("auth.deleteUserTitle")}
                        onClick={() => setDeleteTarget(u)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {filtered.length > 0 && (
          <div className="border-t px-4 py-2.5 text-xs text-muted-foreground">
            {t("auth.showingAccounts").replace("{{count}}", String(filtered.length)).replace("{{total}}", String(users.length))}
          </div>
        )}
      </div>

      {/* Dialogs */}
      <AccountFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        editTarget={editTarget}
        onSubmit={handleFormSubmit}
        submitting={submitting}
      />
      <ResetPasswordDialog
        open={!!resetPwTarget}
        onOpenChange={(v) => { if (!v) setResetPwTarget(undefined); }}
        target={resetPwTarget ?? null}
        onSuccess={() => { load(); setLogRefresh(n => n + 1); }}
      />
      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(v) => { if (!v) setDeleteTarget(undefined); }}
        title={t("auth.deleteUserTitle")}
        description={t("auth.deleteUserDescription").replace("{{name}}", deleteTarget?.full_name ?? "")}
        loading={deleting}
        onConfirm={handleDelete}
      />

      {/* Activity log — managers only */}
      <ActivityLogPanel refreshKey={logRefresh} />
    </PageContainer>
  );
}
