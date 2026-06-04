"use client";

import { useState } from "react";
import {
  AtSign, User, Mail, KeyRound, ShieldCheck, Calendar,
  Clock, ChevronRight, Pencil,
} from "lucide-react";
import { useLanguage } from "@/lib/i18n/context";
import { useAuth } from "@/modules/auth/context";
import { PageContainer } from "@/components/common/page-container";
import { PageHeader } from "@/components/common/page-header";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { useBranding } from "@/modules/settings/branding/context";
import { ChangeUsernameDialog, ChangeDisplayNameDialog, ChangeEmailDialog } from "@/modules/users/components/change-identity-dialogs";
import { ChangeOwnPasswordDialog } from "@/modules/users/components/password-management-dialogs";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getInitials(name: string) {
  const p = name.trim().split(/\s+/);
  return p.length >= 2
    ? (p[0][0] + p[p.length - 1][0]).toUpperCase()
    : name.slice(0, 2).toUpperCase();
}

function formatDate(iso?: string) {
  if (!iso) return "—";
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(iso));
}

// ─── Info row inside a card ────────────────────────────────────────────────────

function InfoRow({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-center justify-between py-2.5 text-sm gap-4">
      <span className="text-muted-foreground shrink-0">{label}</span>
      <span className={cn("truncate text-end font-medium", mono && "font-mono text-xs")}>{value}</span>
    </div>
  );
}

// ─── Action card ──────────────────────────────────────────────────────────────

function ActionCard({
  icon: Icon, title, description, badgeText, onClick,
}: {
  icon: React.ElementType;
  title: string;
  description: string;
  badgeText?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group w-full text-start rounded-xl border bg-card px-4 py-4 transition-all hover:border-primary/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors group-hover:bg-primary/20">
          <Icon className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="font-semibold text-sm truncate">{title}</p>
            {badgeText && (
              <Badge variant="secondary" className="text-[10px] h-4 px-1.5 shrink-0">{badgeText}</Badge>
            )}
          </div>
          <p className="text-xs text-muted-foreground mt-0.5 truncate">{description}</p>
        </div>
        <ChevronRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 shrink-0" />
      </div>
    </button>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export function AccountSettingsClient() {
  const { t } = useLanguage();
  const { user, isManager } = useAuth();
  const { getProfileImage, profileImageVersion } = useBranding();

  const [usernameOpen, setUsernameOpen] = useState(false);
  const [displayNameOpen, setDisplayNameOpen] = useState(false);
  const [emailOpen, setEmailOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);

  if (!user) return null;

  const profileImage = getProfileImage(user.id);

  return (
    <PageContainer>
      <PageHeader
        title={t("account.title")}
        description={t("account.description")}
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_1.6fr]">

        {/* ── Left: Profile summary ─────────────────────────────── */}
        <div className="space-y-4">
          {/* Avatar + identity card */}
          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="text-sm">{t("account.profileCard")}</CardTitle>
            </CardHeader>
            <Separator />
            <CardContent className="pt-4">
              <div className="flex flex-col items-center text-center gap-3 pb-4">
                <Avatar className="h-16 w-16" key={profileImageVersion}>
                  <AvatarImage src={profileImage ?? undefined} alt={user.full_name} />
                  <AvatarFallback className="bg-primary/10 text-primary text-lg font-bold">
                    {getInitials(user.full_name)}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-bold text-base">{user.full_name}</p>
                  {user.username && (
                    <p className="text-sm text-muted-foreground">@{user.username}</p>
                  )}
                  <p className="text-xs text-muted-foreground mt-0.5">{user.email}</p>
                </div>
                <Badge
                  variant={isManager ? "default" : "secondary"}
                  className={cn(
                    "gap-1",
                    isManager && "bg-primary/15 text-primary border-transparent hover:bg-primary/15"
                  )}
                >
                  <ShieldCheck className="h-3 w-3" />
                  {isManager ? t("auth.roleManager") : t("auth.roleEmployee")}
                </Badge>
              </div>

              <Separator />

              <div className="divide-y mt-1">
                {user.username && (
                  <InfoRow label={t("account.username")} value={`@${user.username}`} mono />
                )}
                <InfoRow label={t("account.displayName")} value={user.full_name} />
                <InfoRow label={t("account.email")} value={user.email} />
                <InfoRow label={t("account.role")} value={isManager ? t("auth.roleManager") : t("auth.roleEmployee")} />
                <div className="flex items-center justify-between py-2.5 text-sm gap-4">
                  <span className="text-muted-foreground shrink-0 flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" />
                    {t("account.lastLogin")}
                  </span>
                  <span className="text-xs text-muted-foreground text-end">{formatDate(user.last_login)}</span>
                </div>
                <div className="flex items-center justify-between py-2.5 text-sm gap-4">
                  <span className="text-muted-foreground shrink-0 flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5" />
                    {t("account.memberSince")}
                  </span>
                  <span className="text-xs text-muted-foreground text-end">{formatDate(user.created_at)}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Profile image shortcut */}
          <a
            href="/settings/branding"
            className="group flex items-center justify-between rounded-xl border bg-card px-4 py-3 text-sm transition-all hover:border-primary/40 hover:shadow-sm"
          >
            <div className="flex items-center gap-2.5">
              <Pencil className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
              <span className="font-medium">{t("account.editProfileImage")}</span>
            </div>
            <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-all group-hover:translate-x-0.5" />
          </a>
        </div>

        {/* ── Right: Action cards ───────────────────────────────── */}
        <div className="space-y-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground px-1">
            {t("account.identitySection")}
          </p>

          <div className="space-y-2.5">
            <ActionCard
              icon={AtSign}
              title={t("account.changeUsernameTitle")}
              description={user.username ? `@${user.username}` : t("account.noUsername")}
              onClick={() => setUsernameOpen(true)}
            />
            <ActionCard
              icon={User}
              title={t("account.changeDisplayNameTitle")}
              description={user.full_name}
              onClick={() => setDisplayNameOpen(true)}
            />
            <ActionCard
              icon={Mail}
              title={t("account.changeEmailTitle")}
              description={user.email}
              onClick={() => setEmailOpen(true)}
            />
          </div>

          <Separator />
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground px-1 pt-1">
            {t("account.securitySection")}
          </p>

          <div className="space-y-2.5">
            <ActionCard
              icon={KeyRound}
              title={t("auth.changePasswordTitle")}
              description={t("account.changePasswordDescription")}
              onClick={() => setPasswordOpen(true)}
            />
          </div>
        </div>
      </div>

      {/* Dialogs */}
      <ChangeUsernameDialog open={usernameOpen} onOpenChange={setUsernameOpen} />
      <ChangeDisplayNameDialog open={displayNameOpen} onOpenChange={setDisplayNameOpen} />
      <ChangeEmailDialog open={emailOpen} onOpenChange={setEmailOpen} />
      <ChangeOwnPasswordDialog open={passwordOpen} onOpenChange={setPasswordOpen} />
    </PageContainer>
  );
}
