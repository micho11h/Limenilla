"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Cookie, LayoutDashboard, Candy, Leaf, ChefHat, Package2, Users, Settings2, ShoppingCart, History, PackageCheck, ShieldCheck, StickyNote } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/lib/i18n/context";
import { useAuth } from "@/modules/auth/context";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

const ALL_ITEMS = [
  { href: "/dashboard",     labelKey: "nav.dashboard",    icon: LayoutDashboard, perm: "dashboard" },
  { href: "/sweets",        labelKey: "nav.sweets",       icon: Candy,           perm: "sweets" },
  { href: "/ingredients",   labelKey: "nav.ingredients",  icon: Leaf,            perm: "ingredients" },
  { href: "/recipes",       labelKey: "nav.recipes",      icon: ChefHat,         perm: "recipes" },
  { href: "/inventory",     labelKey: "nav.inventory",    icon: Package2,        perm: "inventory" },
  { href: "/employees",     labelKey: "nav.employees",    icon: Users,           perm: "employees" },
  { href: "/sales",         labelKey: "nav.sales",        icon: ShoppingCart,    perm: "sales" },
  { href: "/sales/history", labelKey: "nav.salesHistory", icon: History,         perm: "sales" },
  { href: "/notes",          labelKey: "nav.notes",        icon: StickyNote,      perm: "notes" },
  { href: "/settings",      labelKey: "nav.settings",     icon: Settings2,       perm: "settings" },
];

const MANAGER_ITEMS = [
  { href: "/users",          labelKey: "nav.users",         icon: ShieldCheck },
  { href: "/sales/products", labelKey: "nav.salesProducts", icon: PackageCheck },
];

export function MobileSidebar() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const { t } = useLanguage();
  const { hasPermission, isManager } = useAuth();
  const navItems = ALL_ITEMS.filter((i) => hasPermission(i.perm as Parameters<typeof hasPermission>[0]));

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="lg:hidden">
          <Menu className="h-5 w-5" />
          <span className="sr-only">Toggle sidebar</span>
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-[240px] p-0">
        <SheetHeader className="border-b px-4 py-4">
          <SheetTitle asChild>
            <Link
              href="/dashboard"
              className="flex items-center gap-2.5"
              onClick={() => setOpen(false)}
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
                <Cookie className="h-4 w-4 text-primary-foreground" />
              </div>
              <span className="font-semibold tracking-tight">Limenilla</span>
            </Link>
          </SheetTitle>
        </SheetHeader>
        <nav className="space-y-1 p-3">
          {[...navItems, ...(isManager ? MANAGER_ITEMS : [])].map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link key={item.href} href={item.href} onClick={() => setOpen(false)}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all",
                  "hover:bg-accent hover:text-accent-foreground",
                  isActive ? "bg-primary/10 text-primary" : "text-muted-foreground"
                )}
              >
                <Icon className={cn("h-4 w-4 shrink-0", isActive ? "text-primary" : "text-muted-foreground")} />
                {t(item.labelKey)}
              </Link>
            );
          })}
        </nav>
      </SheetContent>
    </Sheet>
  );
}
