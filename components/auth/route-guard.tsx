"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter, usePathname } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/modules/auth/context";
import { ROUTE_PERMISSION_MAP, type Permissions } from "@/modules/auth/types";
import { AccessDenied } from "./access-denied";

interface RouteGuardProps {
  children: ReactNode;
}

export function RouteGuard({ children }: RouteGuardProps) {
  const { session, loading, hasPermission } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (loading) return;
    if (!session) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [session, loading, router, pathname]);

  // ── Loading splash ──────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  // ── Not authenticated — render nothing while redirect fires ────────────────
  if (!session) return null;

  // ── Routes open to all authenticated users ────────────────────────────────
  const openToAll = ["/settings/branding", "/settings/account"];
  if (openToAll.some(p => pathname === p || pathname.startsWith(p + "/"))) {
    return <>{children}</>;
  }

  // ── Permission check ────────────────────────────────────────────────────────
  const matchedRoute = Object.keys(ROUTE_PERMISSION_MAP).find(
    (r) => pathname === r || pathname.startsWith(r + "/")
  );

  if (matchedRoute) {
    const permKey = ROUTE_PERMISSION_MAP[matchedRoute] as keyof Permissions;
    if (!hasPermission(permKey)) {
      return <AccessDenied />;
    }
  }

  // Manager-only routes (role check, not permission key)
  const managerOnlyPrefixes = ["/users", "/sales/products"];
  if (managerOnlyPrefixes.some((p) => pathname === p || pathname.startsWith(p + "/")) &&
      session.user.role !== "manager") {
    return <AccessDenied />;
  }

  return <>{children}</>;
}
