"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Candy,
  Leaf,
  ChefHat,
  Package2,
  Users,
  Settings2,
  ShieldCheck,
  ShoppingCart,
  History,
  PackageCheck,
  StickyNote,
  ChevronRight,
  Cookie,
  Receipt,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/lib/i18n/context";
import { useAuth } from "@/modules/auth/context";
import { type Permissions } from "@/modules/auth/types";
import { useBranding } from "@/modules/settings/branding/context";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

const ALL_NAV_ITEMS = [
  { href: "/dashboard",   labelKey: "nav.dashboard",   icon: LayoutDashboard, permKey: "dashboard" as keyof Permissions },
  { href: "/sweets",      labelKey: "nav.sweets",      icon: Candy,           permKey: "sweets"    as keyof Permissions },
  { href: "/ingredients", labelKey: "nav.ingredients", icon: Leaf,            permKey: "ingredients" as keyof Permissions },
  { href: "/recipes",     labelKey: "nav.recipes",     icon: ChefHat,         permKey: "recipes"   as keyof Permissions },
  { href: "/inventory",   labelKey: "nav.inventory",   icon: Package2,        permKey: "inventory" as keyof Permissions },
  { href: "/employees",   labelKey: "nav.employees",   icon: Users,           permKey: "employees" as keyof Permissions },
  { href: "/sales",         labelKey: "nav.sales",       icon: ShoppingCart,  permKey: "sales"  as keyof Permissions },
  { href: "/sales/history",   labelKey: "nav.salesHistory",   icon: History,      permKey: "sales"  as keyof Permissions },
  { href: "/sales/invoices",  labelKey: "nav.salesInvoices",  icon: Receipt,      permKey: "sales"  as keyof Permissions },
  { href: "/notes",           labelKey: "nav.notes",          icon: StickyNote,   permKey: "notes"  as keyof Permissions },
];

const MANAGER_NAV_ITEMS = [
  { href: "/users",          labelKey: "nav.users",         icon: ShieldCheck },
  { href: "/sales/products", labelKey: "nav.salesProducts", icon: PackageCheck },
];

const BOTTOM_NAV_ITEMS = [
  { href: "/settings", labelKey: "nav.settings", icon: Settings2, permKey: "settings" as keyof Permissions },
];

const STORAGE_KEY = "sidebar-collapsed";

export function Sidebar() {
  const pathname = usePathname();
  const { t, isRTL } = useLanguage();
  const { hasPermission, isManager } = useAuth();
  const { branding } = useBranding();

  const navItems = ALL_NAV_ITEMS.filter((item) => hasPermission(item.permKey));
  const bottomNavItems = BOTTOM_NAV_ITEMS.filter((item) => hasPermission(item.permKey));

  const [collapsed, setCollapsed] = useState(false);
  // `mounted` prevents hydration mismatch: SSR always renders expanded,
  // then client syncs from localStorage after mount.
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved !== null) setCollapsed(JSON.parse(saved) === true);
    } catch {
      // ignore — keep default
    }
  }, []);

  function toggle() {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }

  // Only apply persisted collapsed state after client mount to avoid hydration mismatch
  const isCollapsed = mounted && collapsed;

  // ChevronRight (→) rotation logic:
  // LTR: expanded → rotate-180 (shows ←, meaning "collapse left")
  //      collapsed → rotate-0  (shows →, meaning "expand right")
  // RTL: expanded → rotate-0   (shows →, meaning "collapse right")
  //      collapsed → rotate-180 (shows ←, meaning "expand left")
  const chevronShouldRotate = isRTL ? isCollapsed : !isCollapsed;

  return (
    <aside
      className={cn(
        "sidebar-glass hidden lg:flex flex-col border-r bg-sidebar overflow-hidden",
        "transition-[width] duration-300 ease-in-out",
        isCollapsed ? "w-[72px]" : "w-[240px]"
      )}
    >
      {/* ── Header ───────────────────────────────────────────────────────── */}
      <div className="flex h-16 shrink-0 items-center gap-2 border-b px-3">
        <Link
          href="/dashboard"
          className={cn(
            "flex min-w-0 flex-1 items-center gap-2.5",
            isCollapsed && "justify-center"
          )}
        >
          {branding.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={branding.logoUrl} alt={branding.shopName} className="h-8 w-8 shrink-0 rounded-lg object-contain" />
          ) : (
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary">
              <Cookie className="h-4 w-4 text-primary-foreground" />
            </div>
          )}
          <span
            className={cn(
              "overflow-hidden whitespace-nowrap font-semibold tracking-tight text-foreground",
              "transition-[max-width,opacity] duration-300 ease-in-out",
              isCollapsed ? "max-w-0 opacity-0" : "max-w-[140px] opacity-100"
            )}
          >
            {branding.shopName}
          </span>
        </Link>

        {/* Single toggle button — always visible */}
        <Button
          variant="ghost"
          size="icon"
          onClick={toggle}
          className="h-7 w-7 shrink-0"
          aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          <ChevronRight
            className={cn(
              "h-4 w-4 transition-transform duration-300 ease-in-out",
              chevronShouldRotate && "rotate-180"
            )}
          />
        </Button>
      </div>

      {/* ── Main Nav ─────────────────────────────────────────────────────── */}
      <ScrollArea className="flex-1 py-3">
        <nav className="space-y-1 px-2">
          {navItems.map((item) => (
            <NavItem
              key={item.href}
              item={item}
              label={t(item.labelKey)}
              isActive={pathname === item.href || pathname.startsWith(item.href + "/")}
              collapsed={isCollapsed}
            />
          ))}
          {/* Manager-only items */}
          {isManager && MANAGER_NAV_ITEMS.map((item) => (
            <NavItem
              key={item.href}
              item={item}
              label={t(item.labelKey)}
              isActive={pathname === item.href || pathname.startsWith(item.href + "/")}
              collapsed={isCollapsed}
            />
          ))}
        </nav>
      </ScrollArea>

      {/* ── Bottom Nav ───────────────────────────────────────────────────── */}
      <div className="shrink-0 border-t py-3">
        <nav className="space-y-1 px-2">
          {bottomNavItems.map((item) => (
            <NavItem
              key={item.href}
              item={item}
              label={t(item.labelKey)}
              isActive={pathname === item.href}
              collapsed={isCollapsed}
            />
          ))}
        </nav>
      </div>
    </aside>
  );
}

// ─── NavItem ──────────────────────────────────────────────────────────────────

interface NavItemProps {
  item: { href: string; labelKey: string; icon: React.ElementType };
  label: string;
  isActive: boolean;
  collapsed: boolean;
}

function NavItem({ item, label, isActive, collapsed }: NavItemProps) {
  const Icon = item.icon;

  const link = (
    <Link
      href={item.href}
      className={cn(
        "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium",
        "transition-colors duration-150",
        "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
        isActive ? "bg-primary/10 text-primary" : "text-muted-foreground",
        collapsed && "justify-center px-2"
      )}
    >
      <Icon
        className={cn(
          "h-4 w-4 shrink-0",
          isActive ? "text-primary" : "text-muted-foreground"
        )}
      />
      <span
        className={cn(
          "overflow-hidden whitespace-nowrap",
          "transition-[max-width,opacity] duration-300 ease-in-out",
          collapsed ? "max-w-0 opacity-0" : "max-w-[160px] opacity-100"
        )}
      >
        {label}
      </span>
    </Link>
  );

  if (collapsed) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>{link}</TooltipTrigger>
        <TooltipContent side="right" className="font-medium">
          {label}
        </TooltipContent>
      </Tooltip>
    );
  }

  return link;
}
