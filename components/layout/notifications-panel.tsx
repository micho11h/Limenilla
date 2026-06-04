"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  X,
  CheckCheck,
  Trash2,
  Info,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  BellOff,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/lib/i18n/context";
import { useNotifications } from "@/lib/notifications/context";
import type { AppNotification, NotificationType } from "@/lib/notifications/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

// ─── Time ago (uses Intl for bilingual support) ───────────────────────────────

function timeAgo(dateStr: string, locale: string): string {
  try {
    const diff = new Date(dateStr).getTime() - Date.now();
    const absDiff = Math.abs(diff);
    const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
    const mins = Math.floor(absDiff / 60_000);
    if (mins < 1) return rtf.format(0, "minute");
    if (mins < 60) return rtf.format(-mins, "minute");
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return rtf.format(-hrs, "hour");
    return rtf.format(-Math.floor(hrs / 24), "day");
  } catch {
    return "";
  }
}

// ─── Per-type icon + colour config ───────────────────────────────────────────

const TYPE_CONFIG: Record<
  NotificationType,
  { icon: React.ElementType; bg: string; text: string }
> = {
  info: {
    icon: Info,
    bg: "bg-blue-100 dark:bg-blue-950/50",
    text: "text-blue-600 dark:text-blue-400",
  },
  success: {
    icon: CheckCircle2,
    bg: "bg-emerald-100 dark:bg-emerald-950/50",
    text: "text-emerald-600 dark:text-emerald-400",
  },
  warning: {
    icon: AlertTriangle,
    bg: "bg-amber-100 dark:bg-amber-950/50",
    text: "text-amber-600 dark:text-amber-400",
  },
  error: {
    icon: AlertCircle,
    bg: "bg-red-100 dark:bg-red-950/50",
    text: "text-red-600 dark:text-red-400",
  },
};

// ─── Main Bell + Panel ────────────────────────────────────────────────────────

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const { locale, t } = useLanguage();
  const { notifications, unreadCount, markAllRead, clearAll, markRead, removeNotification } =
    useNotifications();

  const visible =
    filter === "unread" ? notifications.filter((n) => !n.read) : notifications;

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      {/* ── Bell trigger ── */}
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative h-9 w-9"
          aria-label={t("notifications.title")}
        >
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <span
              className={cn(
                "absolute right-1 top-1 flex items-center justify-center rounded-full",
                "bg-primary text-primary-foreground text-[10px] font-bold leading-none",
                unreadCount > 9 ? "h-4 w-4 text-[9px]" : "h-4 w-4"
              )}
            >
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </Button>
      </SheetTrigger>

      {/* ── Notification panel ── */}
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 p-0 sm:max-w-[380px]"
      >
        {/* Header */}
        <SheetHeader className="flex-row items-center justify-between border-b px-4 py-3 space-y-0">
          <div className="flex items-center gap-2">
            <SheetTitle className="text-base font-semibold">
              {t("notifications.title")}
            </SheetTitle>
            {unreadCount > 0 && (
              <Badge
                variant="secondary"
                className="h-5 px-1.5 text-[11px] font-semibold"
              >
                {t("notifications.unread", { count: String(unreadCount) })}
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-1">
            {unreadCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                className="h-7 gap-1.5 px-2 text-xs text-muted-foreground hover:text-foreground"
                onClick={markAllRead}
              >
                <CheckCheck className="h-3.5 w-3.5" />
                {t("notifications.markAllRead")}
              </Button>
            )}
            {notifications.length > 0 && (
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-muted-foreground hover:text-destructive"
                title={t("notifications.clearAll")}
                onClick={clearAll}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        </SheetHeader>

        {/* Filter tabs */}
        <div className="flex shrink-0 border-b">
          <TabButton
            active={filter === "all"}
            onClick={() => setFilter("all")}
          >
            {t("notifications.tabAll")} ({notifications.length})
          </TabButton>
          <TabButton
            active={filter === "unread"}
            onClick={() => setFilter("unread")}
          >
            {t("notifications.tabUnread")} ({unreadCount})
          </TabButton>
        </div>

        {/* Empty state */}
        {visible.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-muted">
              <BellOff className="h-6 w-6 text-muted-foreground/50" />
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">
                {filter === "unread"
                  ? t("notifications.emptyUnread")
                  : t("notifications.emptyAll")}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground/60">
                {t("notifications.emptyDescription")}
              </p>
            </div>
          </div>
        ) : (
          <ScrollArea className="flex-1">
            <ul className="divide-y">
              {visible.map((notif) => (
                <NotificationItem
                  key={notif.id}
                  notification={notif}
                  locale={locale}
                  onMarkRead={markRead}
                  onRemove={removeNotification}
                  onNavigate={() => setOpen(false)}
                />
              ))}
            </ul>
          </ScrollArea>
        )}
      </SheetContent>
    </Sheet>
  );
}

// ─── Tab button ───────────────────────────────────────────────────────────────

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex-1 py-2.5 text-xs font-medium transition-colors",
        active
          ? "border-b-2 border-primary text-primary"
          : "text-muted-foreground hover:text-foreground"
      )}
    >
      {children}
    </button>
  );
}

// ─── Notification item ────────────────────────────────────────────────────────

function NotificationItem({
  notification: n,
  locale,
  onMarkRead,
  onRemove,
  onNavigate,
}: {
  notification: AppNotification;
  locale: string;
  onMarkRead: (id: string) => void;
  onRemove: (id: string) => void;
  onNavigate: () => void;
}) {
  const router = useRouter();
  const { icon: Icon, bg, text } = TYPE_CONFIG[n.type];

  function handleClick() {
    onMarkRead(n.id);
    if (n.href) {
      onNavigate();
      router.push(n.href);
    }
  }

  return (
    <li
      role="button"
      onClick={handleClick}
      className={cn(
        "group flex cursor-pointer gap-3 px-4 py-3.5 transition-colors",
        "hover:bg-muted/50 focus-visible:bg-muted/50 outline-none",
        !n.read && "bg-primary/[0.04]"
      )}
    >
      {/* Type icon */}
      <div
        className={cn(
          "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full",
          bg
        )}
      >
        <Icon className={cn("h-4 w-4", text)} />
      </div>

      {/* Text */}
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <p
            className={cn(
              "text-sm leading-snug",
              n.read
                ? "font-normal text-muted-foreground"
                : "font-semibold text-foreground"
            )}
          >
            {n.title}
          </p>
          {/* Delete button — appears on hover */}
          <button
            className={cn(
              "shrink-0 rounded p-0.5 text-muted-foreground/50",
              "opacity-0 group-hover:opacity-100 transition-opacity",
              "hover:bg-destructive/10 hover:text-destructive"
            )}
            onClick={(e) => {
              e.stopPropagation();
              onRemove(n.id);
            }}
            aria-label="Remove notification"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
          {n.message}
        </p>

        <div className="mt-1.5 flex items-center gap-2">
          <span className="text-[11px] text-muted-foreground/50">
            {timeAgo(n.created_at, locale)}
          </span>
          {/* Unread dot */}
          {!n.read && (
            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
          )}
        </div>
      </div>
    </li>
  );
}
