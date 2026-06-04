export type UserRole = "manager" | "employee";
export type UserStatus = "active" | "inactive" | "suspended";

export type ActivityAction =
  | "account_created"
  | "account_updated"
  | "account_deleted"
  | "password_changed"
  | "password_reset"
  | "status_changed"
  | "account_locked"
  | "account_unlocked"
  | "login_failed"
  | "username_changed"
  | "email_changed"
  | "display_name_changed";

export interface ActivityLog {
  id: string;
  action: ActivityAction;
  actor_id: string;
  actor_name: string;
  target_id?: string;
  target_name?: string;
  detail?: string;
  created_at: string;
}

export interface Permissions {
  dashboard: boolean;
  sweets: boolean;
  ingredients: boolean;
  recipes: boolean;
  inventory: boolean;
  employees: boolean;
  sales: boolean;
  notes: boolean;
  settings: boolean;
}

export const ALL_PERMISSIONS: Permissions = {
  dashboard: true,
  sweets: true,
  ingredients: true,
  recipes: true,
  inventory: true,
  employees: true,
  sales: true,
  notes: true,
  settings: true,
};

export const DEFAULT_EMPLOYEE_PERMISSIONS: Permissions = {
  dashboard: true,
  sweets: true,
  ingredients: false,
  recipes: false,
  inventory: false,
  employees: false,
  sales: true,
  notes: true,
  settings: false,
};

export interface AuthUser {
  id: string;
  email: string;
  full_name: string;
  username?: string;          // unique handle: letters/digits/underscores, 3-30 chars
  role: UserRole;
  permissions: Permissions;
  status: UserStatus;
  avatar_url?: string;
  last_login?: string;
  failed_attempts: number;
  created_at: string;
  updated_at: string;
}

/** Stored user includes hashed password — never expose to UI. */
export interface StoredUser extends AuthUser {
  password_hash: string;
  password_history?: string[]; // last 5 hashes for reuse prevention
}

export interface AuthSession {
  user: AuthUser;
  token: string;
  expires_at: string;
  remember_me: boolean;
}

export type CreateUserInput = {
  email: string;
  full_name: string;
  password: string;
  role: UserRole;
  permissions: Permissions;
  status: UserStatus;
};

export type UpdateUserInput = Partial<
  Omit<CreateUserInput, "password"> & { password?: string; username?: string }
>;

// ─── Username rules (shared by UI + service) ──────────────────────────────────
export const USERNAME_REGEX  = /^[a-zA-Z][a-zA-Z0-9_]{2,29}$/;   // 3-30 chars
export const DISPLAY_NAME_REGEX = /^[\p{L}\s'.\-]{2,50}$/u;       // 2-50 chars

/** Route → permission key mapping used by RouteGuard & Sidebar. */
export const ROUTE_PERMISSION_MAP: Record<string, keyof Permissions> = {
  "/dashboard": "dashboard",
  "/sweets": "sweets",
  "/ingredients": "ingredients",
  "/recipes": "recipes",
  "/inventory": "inventory",
  "/employees": "employees",
  "/sales": "sales",
  "/notes": "notes",
  "/settings": "settings",
};
