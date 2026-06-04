"use client";

import { useState, useEffect } from "react";
import {
  UserPlus, UserMinus, Pencil, KeyRound, RotateCcw,
  LockOpen, Lock, ToggleLeft, ChevronDown, ChevronUp,
  ShieldAlert, AtSign, Mail,
} from "lucide-react";
import { useLanguage } from "@/lib/i18n/context";
import { authService } from "@/modules/auth/services";
import type { ActivityLog, ActivityAction } from "@/modules/auth/types";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// ─── Action icon + colour map ─────────────────────────────────────────────────

const ACTION_META: Record<
  ActivityAction,
  { icon: React.ReactNode; className: string; key: string }
> = {
  account_created:   { icon: <UserPlus className="h-3.5 w-3.5" />,   className: "text-emerald-600 bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-400", key: "auth.actAction_account_created" },
  account_updated:   { icon: <Pencil className="h-3.5 w-3.5" />,     className: "text-blue-600 bg-blue-100 dark:bg-blue-950/50 dark:text-blue-400",           key: "auth.actAction_account_updated" },
  account_deleted:   { icon: <UserMinus className="h-3.5 w-3.5" />,  className: "text-destructive bg-destructive/10",                                          key: "auth.actAction_account_deleted" },
  password_changed:  { icon: <KeyRound className="h-3.5 w-3.5" />,   className: "text-primary bg-primary/10",                                                  key: "auth.actAction_password_changed" },
  password_reset:    { icon: <RotateCcw className="h-3.5 w-3.5" />,  className: "text-primary bg-primary/10",                                                  key: "auth.actAction_password_reset" },
  status_changed:    { icon: <ToggleLeft className="h-3.5 w-3.5" />, className: "text-slate-600 bg-slate-100 dark:bg-slate-800 dark:text-slate-400",           key: "auth.actAction_status_changed" },
  account_locked:    { icon: <Lock className="h-3.5 w-3.5" />,       className: "text-orange-600 bg-orange-100 dark:bg-orange-950/50 dark:text-orange-400",   key: "auth.actAction_account_locked" },
  account_unlocked:  { icon: <LockOpen className="h-3.5 w-3.5" />,   className: "text-emerald-600 bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-400", key: "auth.actAction_account_unlocked" },
  login_failed:        { icon: <ShieldAlert className="h-3.5 w-3.5" />, className: "text-orange-600 bg-orange-100 dark:bg-orange-950/50 dark:text-orange-400",   key: "auth.actAction_login_failed" },
  username_changed:    { icon: <AtSign className="h-3.5 w-3.5" />,     className: "text-blue-600 bg-blue-100 dark:bg-blue-950/50 dark:text-blue-400",           key: "auth.actAction_username_changed" },
  email_changed:       { icon: <Mail className="h-3.5 w-3.5" />,       className: "text-blue-600 bg-blue-100 dark:bg-blue-950/50 dark:text-blue-400",           key: "auth.actAction_email_changed" },
  display_name_changed:{ icon: <Pencil className="h-3.5 w-3.5" />,     className: "text-blue-600 bg-blue-100 dark:bg-blue-950/50 dark:text-blue-400",           key: "auth.actAction_display_name_changed" },
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatRelative(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1)   return "just now";
  if (mins < 60)  return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24)   return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

// ─── Component ────────────────────────────────────────────────────────────────

interface Props {
  refreshKey: number;
}

export function ActivityLogPanel({ refreshKey }: Props) {
  const { t } = useLanguage();
  const [logs, setLogs]       = useState<ActivityLog[]>([]);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    authService.getActivityLogs().then(logs => setLogs(logs.slice(0, 60))).catch(() => {});
  }, [refreshKey]);

  return (
    <div className="rounded-xl border bg-card">
      {/* Header */}
      <button
        className="flex w-full items-center justify-between px-4 py-3 text-start hover:bg-muted/30 transition-colors rounded-xl"
        onClick={() => setExpanded(v => !v)}
      >
        <div>
          <p className="text-sm font-semibold">{t("auth.activityLog")}</p>
          <p className="text-xs text-muted-foreground mt-0.5">
            {t("auth.activityLogDescription")} — {logs.length} {t("auth.activityLogEntries")}
          </p>
        </div>
        {expanded
          ? <ChevronUp className="h-4 w-4 text-muted-foreground" />
          : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
      </button>

      {/* Log list */}
      {expanded && (
        <div className="border-t divide-y max-h-80 overflow-y-auto">
          {logs.length === 0 ? (
            <p className="px-4 py-6 text-sm text-center text-muted-foreground">
              {t("auth.activityEmpty")}
            </p>
          ) : (
            logs.map((log) => {
              const meta = ACTION_META[log.action];
              return (
                <div key={log.id} className="flex items-start gap-3 px-4 py-3 hover:bg-muted/20 transition-colors">
                  <span className={cn("mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs", meta.className)}>
                    {meta.icon}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium">{t(meta.key)}</span>
                      <span className="shrink-0 text-xs text-muted-foreground">{formatRelative(log.created_at)}</span>
                    </div>
                    <p className="text-xs text-muted-foreground truncate">
                      <span className="font-medium text-foreground/70">{log.actor_name}</span>
                      {log.target_name && log.target_name !== log.actor_name && (
                        <> → <span className="font-medium text-foreground/70">{log.target_name}</span></>
                      )}
                      {log.detail && <> · {log.detail}</>}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
