"use client";

import type { ReactNode } from "react";
import { useAuth } from "@/modules/auth/context";
import type { Permissions } from "@/modules/auth/types";

interface PermissionGateProps {
  /** Require a specific permission key */
  permission?: keyof Permissions;
  /** Require manager role */
  managerOnly?: boolean;
  /** What to render when access is denied (defaults to null) */
  fallback?: ReactNode;
  children: ReactNode;
}

/**
 * Conditionally renders `children` based on the current user's role/permissions.
 * Use this for hiding/showing UI elements (buttons, tabs, sections).
 * For full page protection use `RouteGuard`.
 */
export function PermissionGate({
  permission,
  managerOnly,
  fallback = null,
  children,
}: PermissionGateProps) {
  const { hasPermission, isManager } = useAuth();

  if (managerOnly && !isManager) return <>{fallback}</>;
  if (permission && !hasPermission(permission)) return <>{fallback}</>;

  return <>{children}</>;
}
