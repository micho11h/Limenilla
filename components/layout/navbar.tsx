"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Moon, Sun, User, LogOut, Settings, Globe, Check, KeyRound, UserCog } from "lucide-react";
import { useTheme } from "next-themes";
import { useLanguage } from "@/lib/i18n/context";
import { useAuth } from "@/modules/auth/context";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useBranding } from "@/modules/settings/branding/context";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { MobileSidebar } from "./mobile-sidebar";
import { NotificationBell } from "./notifications-panel";
import { ChangeOwnPasswordDialog } from "@/modules/users/components/password-management-dialogs";

const ROUTE_KEYS: Record<string, string> = {
  "/dashboard": "nav.dashboard",
  "/sweets":    "nav.sweets",
  "/ingredients": "nav.ingredients",
  "/recipes":   "nav.recipes",
  "/inventory": "nav.inventory",
  "/employees": "nav.employees",
  "/users":          "nav.users",
  "/sales":          "nav.sales",
  "/sales/history":  "nav.salesHistory",
  "/sales/products": "nav.salesProducts",
  "/notes":             "nav.notes",
  "/settings":          "nav.settings",
  "/settings/branding": "branding.title",
  "/settings/account": "account.title",
  "/sales/invoices":   "nav.salesInvoices",
};

function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
      className="h-9 w-9"
    >
      <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
      <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
      <span className="sr-only">Toggle theme</span>
    </Button>
  );
}

function LanguageSwitcher() {
  const { locale, setLocale, t } = useLanguage();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="h-9 gap-1.5 px-2.5 text-xs font-semibold"
          title={t("lang.switchTo")}
        >
          <Globe className="h-3.5 w-3.5" />
          {locale.toUpperCase()}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-36">
        <DropdownMenuItem
          onClick={() => setLocale("en")}
          className={cn(
            "flex items-center justify-between gap-2",
            locale === "en" && "text-primary"
          )}
        >
          <span>{t("lang.english")}</span>
          {locale === "en" && <Check className="h-3.5 w-3.5" />}
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => setLocale("ar")}
          className={cn(
            "flex items-center justify-between gap-2",
            locale === "ar" && "text-primary"
          )}
        >
          <span>{t("lang.arabic")}</span>
          {locale === "ar" && <Check className="h-3.5 w-3.5" />}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function Navbar() {
  const pathname = usePathname();
  const { t } = useLanguage();
  const { user, logout, isManager } = useAuth();
  const { getProfileImage, profileImageVersion } = useBranding();
  const profileImage = user ? getProfileImage(user.id) : null;
  const router = useRouter();
  const [changePwOpen, setChangePwOpen] = useState(false);
  const username = user?.username;

  function handleLogout() {
    logout();
    router.replace("/login");
  }

  const routeKey =
    Object.keys(ROUTE_KEYS).find((route) =>
      pathname === route || pathname.startsWith(route + "/")
    ) ?? "/dashboard";

  const currentLabel = t(ROUTE_KEYS[routeKey]);

  return (
    <header className="navbar-glass sticky top-0 z-30 flex h-16 shrink-0 items-center gap-4 border-b bg-background px-4 sm:px-6">
      <MobileSidebar />

      {/* Page title */}
      <div className="flex-1">
        <h1 className="text-base font-semibold text-foreground">
          {currentLabel}
        </h1>
      </div>

      {/* Right actions */}
      <div className="flex items-center gap-1">
        <LanguageSwitcher />

        <NotificationBell />

        <ThemeToggle />

        {/* User menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="relative h-9 w-9 rounded-full p-0">
              <Avatar className="h-8 w-8" key={profileImageVersion}>
                <AvatarImage src={profileImage ?? undefined} alt={user?.full_name} />
                <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
                  {user ? user.full_name.split(" ").map((p) => p[0]).join("").slice(0, 2).toUpperCase() : "?"}
                </AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col space-y-1.5">
                <p className="text-sm font-semibold truncate">{user?.full_name ?? "—"}</p>
                {username && (
                  <p className="text-xs text-muted-foreground truncate font-mono">@{username}</p>
                )}
                <p className="text-xs text-muted-foreground truncate">{user?.email ?? ""}</p>
                <Badge
                  variant={isManager ? "default" : "secondary"}
                  className={cn(
                    "w-fit text-[11px] px-2 py-0",
                    isManager && "bg-primary/15 text-primary border-transparent hover:bg-primary/15"
                  )}
                >
                  {isManager ? t("auth.roleManager") : t("auth.roleEmployee")}
                </Badge>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <a href="/settings/account" className="flex items-center cursor-pointer">
                <UserCog className="me-2 h-4 w-4" />
                {t("account.title")}
              </a>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <a href="/settings/branding" className="flex items-center cursor-pointer">
                <User className="me-2 h-4 w-4" />
                {t("branding.profileSection")}
              </a>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <a href="/settings" className="flex items-center cursor-pointer">
                <Settings className="me-2 h-4 w-4" />
                {t("user.settings")}
              </a>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => setChangePwOpen(true)}>
              <KeyRound className="me-2 h-4 w-4" />
              {t("auth.changePassword")}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="text-destructive focus:text-destructive"
              onClick={handleLogout}
            >
              <LogOut className="me-2 h-4 w-4" />
              {t("auth.signOut")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <ChangeOwnPasswordDialog open={changePwOpen} onOpenChange={setChangePwOpen} />
    </header>
  );
}
