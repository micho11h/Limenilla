import type { Session as SupabaseSession } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import type {
  AuthUser,
  AuthSession,
  StoredUser,
  CreateUserInput,
  UpdateUserInput,
  Permissions,
  ActivityLog,
  ActivityAction,
} from "../types";
import { USERNAME_REGEX, DISPLAY_NAME_REGEX } from "../types";



// â”€â”€â”€ IAuthService interface â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export interface IAuthService {
  init(): Promise<void>;
  login(email: string, password: string, rememberMe: boolean): Promise<AuthSession>;
  logout(): void;
  getSession(): AuthSession | null;
  validateSession(): AuthSession | null;
  getAllUsers(): Promise<StoredUser[]>;
  createUser(data: CreateUserInput): Promise<StoredUser>;
  updateUser(id: string, data: UpdateUserInput): Promise<StoredUser>;
  deleteUser(id: string): Promise<void>;
  getActivityLogs(): Promise<ActivityLog[]>;
  unlockAccount(targetId: string): Promise<void>;
  resetPassword(targetId: string, newPassword: string): Promise<void>;
  changeOwnPassword(userId: string, currentPassword: string, newPassword: string): Promise<void>;
  isUsernameAvailable(username: string, excludeUserId?: string): Promise<boolean>;
  changeUsername(userId: string, newUsername: string): Promise<void>;
  changeOwnEmail(userId: string, currentPassword: string, newEmail: string): Promise<void>;
  changeOwnDisplayName(userId: string, newName: string): Promise<void>;
}

// â”€â”€â”€ Supabase implementation â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
class SupabaseAuthService implements IAuthService {
  private supabase = createClient();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private get q(): any { return this.supabase; }
  private cachedSession: AuthSession | null = null;
  private initialized = false;

  async init(): Promise<void> {
    if (this.initialized) return;
    this.initialized = true;

    const { data: { session } } = await this.supabase.auth.getSession(); // eslint-disable-line
    if (session) {
      this.cachedSession = await this.buildSession(session).catch(() => null);
    }

    this.supabase.auth.onAuthStateChange(async (event, session) => {
      if (session) {
        this.cachedSession = await this.buildSession(session).catch(() => null);
        if (event === "SIGNED_IN") {
          try { await this.q.rpc("record_successful_login", { p_user_id: session.user.id }); } catch { /* ignore */ }
        }
      } else {
        this.cachedSession = null;
      }
    });
  }

  private async buildSession(s: SupabaseSession): Promise<AuthSession> {
    const { data, error } = await this.q
      .from("profiles")
      .select("*")
      .eq("id", s.user.id)
      .single();
    if (error || !data) throw new Error("PROFILE_NOT_FOUND");
    const p = data as {
      id: string; email: string; full_name: string; username: string | null;
      role: string; permissions: Record<string, boolean>; status: string;
      avatar_url: string | null; last_login: string | null;
      failed_attempts: number; created_at: string; updated_at: string;
    };
    const user: AuthUser = {
      id: p.id, email: p.email, full_name: p.full_name,
      username: p.username ?? undefined,
      role: p.role as AuthUser["role"],
      permissions: p.permissions as unknown as Permissions,
      status: p.status as AuthUser["status"],
      avatar_url: p.avatar_url ?? undefined,
      last_login: p.last_login ?? undefined,
      failed_attempts: p.failed_attempts,
      created_at: p.created_at, updated_at: p.updated_at,
    };
    return { user, token: s.access_token, expires_at: new Date((s.expires_at ?? 0) * 1000).toISOString(), remember_me: false };
  }

  async login(email: string, password: string, _rememberMe: boolean): Promise<AuthSession> {
    const { data: states } = await this.q.rpc("check_login_state", { p_email: email });
    if (states && states.length > 0) {
      const s = states[0] as { status: string; failed_count: number };
      if (s.status === "inactive")  throw new Error("ACCOUNT_INACTIVE");
      if (s.status === "suspended") throw new Error("ACCOUNT_SUSPENDED");
      if (s.failed_count >= 5)      throw new Error("TOO_MANY_ATTEMPTS");
    }

    const { data, error } = await this.supabase.auth.signInWithPassword({ email, password });
    if (error) {
      try { await this.q.rpc("record_failed_login", { p_email: email }); } catch { /* ignore */ }
      throw new Error("INVALID_CREDENTIALS");
    }

    const session = await this.buildSession(data.session);
    this.cachedSession = session;
    return session;
  }

  logout(): void {
    this.supabase.auth.signOut();
    this.cachedSession = null;
  }

  getSession(): AuthSession | null { return this.cachedSession; }
  validateSession(): AuthSession | null { return this.cachedSession; }

  async getAllUsers(): Promise<StoredUser[]> {
    const { data, error } = await this.q
      .from("profiles").select("*").order("created_at", { ascending: false });
    if (error) throw error;
    type PRow = { id: string; email: string; full_name: string; username: string | null; role: string; permissions: Record<string, boolean>; status: string; avatar_url: string | null; last_login: string | null; failed_attempts: number; created_at: string; updated_at: string };
    return (data ?? []).map((p: PRow) => ({
      id: p.id, email: p.email, full_name: p.full_name,
      username: p.username ?? undefined,
      role: p.role as StoredUser["role"],
      permissions: p.permissions as unknown as Permissions,
      status: p.status as StoredUser["status"],
      avatar_url: p.avatar_url ?? undefined,
      last_login: p.last_login ?? undefined,
      failed_attempts: p.failed_attempts,
      created_at: p.created_at, updated_at: p.updated_at,
      password_hash: "",
    }));
  }

  async createUser(data: CreateUserInput): Promise<StoredUser> {
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const body = await res.json();
    if (!res.ok) throw new Error(body.error ?? "CREATE_USER_FAILED");
    await this.addLog("account_created", { id: body.id, name: body.full_name });
    return { ...body, password_hash: "", role: body.role as StoredUser["role"], permissions: body.permissions as Permissions, status: body.status as StoredUser["status"] };
  }

  async updateUser(id: string, data: UpdateUserInput): Promise<StoredUser> {
    if (data.email || data.password) {
      const res = await fetch(`/api/admin/users/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: data.email, password: data.password }),
      });
      if (!res.ok) { const b = await res.json(); throw new Error(b.error ?? "UPDATE_USER_FAILED"); }
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const patch: any = { updated_at: new Date().toISOString() };
    if (data.full_name)  patch.full_name  = data.full_name;
    if (data.username !== undefined) patch.username = data.username;
    if (data.role)       patch.role       = data.role;
    if (data.permissions) patch.permissions = data.permissions;
    if (data.status)     patch.status     = data.status;
    if (data.email)      patch.email      = data.email;

    const { data: updated, error } = await this.q
      .from("profiles").update(patch).eq("id", id).select("*").single();
    if (error) throw error;

    const changes: string[] = [];
    if (data.email)       changes.push("email");
    if (data.full_name)   changes.push("name");
    if (data.role)        changes.push("role");
    if (data.status)      changes.push("status");
    if (data.permissions) changes.push("permissions");
    if (data.password)    changes.push("password");
    await this.addLog("account_updated", { id, name: updated.full_name }, changes.join(", ") || undefined);

    if (this.cachedSession?.user.id === id) {
      this.cachedSession = {
        ...this.cachedSession,
        user: {
          ...this.cachedSession.user,
          full_name:   updated.full_name,
          email:       updated.email,
          username:    updated.username ?? undefined,
          role:        updated.role as AuthUser["role"],
          permissions: updated.permissions as Permissions,
          status:      updated.status as AuthUser["status"],
          avatar_url:  updated.avatar_url ?? undefined,
        },
      };
    }

    return { ...updated, password_hash: "", role: updated.role as StoredUser["role"], permissions: updated.permissions as Permissions, status: updated.status as StoredUser["status"], username: updated.username ?? undefined, avatar_url: updated.avatar_url ?? undefined, last_login: updated.last_login ?? undefined };
  }

  async deleteUser(id: string): Promise<void> {
    const users = await this.getAllUsers();
    const target = users.find(u => u.id === id);
    if (!target) throw new Error("USER_NOT_FOUND");
    if (target.role === "manager" && users.filter(u => u.role === "manager").length <= 1) {
      throw new Error("LAST_MANAGER");
    }
    const res = await fetch(`/api/admin/users/${id}`, { method: "DELETE" });
    if (!res.ok) { const b = await res.json(); throw new Error(b.error ?? "DELETE_USER_FAILED"); }
    await this.addLog("account_deleted", { id, name: target.full_name });
  }

  async getActivityLogs(): Promise<ActivityLog[]> {
    const { data, error } = await this.q
      .from("activity_logs").select("*").order("created_at", { ascending: false }).limit(200);
    if (error) throw error;
    return (data ?? []) as ActivityLog[];
  }

  async unlockAccount(targetId: string): Promise<void> {
    const { data: p } = await this.q.from("profiles").select("full_name").eq("id", targetId).single();
    await this.q.from("profiles")
      .update({ failed_attempts: 0, status: "active", updated_at: new Date().toISOString() })
      .eq("id", targetId);
    await this.addLog("account_unlocked", { id: targetId, name: (p as { full_name: string } | null)?.full_name ?? targetId });
  }

  async resetPassword(targetId: string, newPassword: string): Promise<void> {
    const { data: p } = await this.q.from("profiles").select("full_name").eq("id", targetId).single();
    const res = await fetch(`/api/admin/users/${targetId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: newPassword }),
    });
    if (!res.ok) throw new Error("RESET_PASSWORD_FAILED");
    await this.addLog("password_reset", { id: targetId, name: (p as { full_name: string } | null)?.full_name ?? targetId });
  }

  async changeOwnPassword(userId: string, currentPassword: string, newPassword: string): Promise<void> {
    const user = this.cachedSession?.user;
    if (!user) throw new Error("NOT_AUTHENTICATED");
    const { error: verifyError } = await this.supabase.auth.signInWithPassword({ email: user.email, password: currentPassword });
    if (verifyError) throw new Error("CURRENT_PASSWORD_WRONG");
    const { error } = await this.supabase.auth.updateUser({ password: newPassword });
    if (error) throw new Error("CHANGE_PASSWORD_FAILED");
    await this.addLog("password_changed", { id: userId, name: user.full_name });
  }

  async isUsernameAvailable(username: string, excludeUserId?: string): Promise<boolean> {
    let query = this.q.from("profiles").select("id").ilike("username", username);
    if (excludeUserId) query = query.neq("id", excludeUserId);
    const { data } = await query;
    return !data || data.length === 0;
  }

  async changeUsername(userId: string, newUsername: string): Promise<void> {
    if (!USERNAME_REGEX.test(newUsername)) throw new Error("INVALID_USERNAME");
    const available = await this.isUsernameAvailable(newUsername, userId);
    if (!available) throw new Error("USERNAME_TAKEN");
    const { data: updated, error } = await this.q
      .from("profiles").update({ username: newUsername, updated_at: new Date().toISOString() })
      .eq("id", userId).select("full_name").single();
    if (error) throw error;
    if (this.cachedSession?.user.id === userId) {
      this.cachedSession = { ...this.cachedSession, user: { ...this.cachedSession.user, username: newUsername } };
    }
    await this.addLog("username_changed", { id: userId, name: (updated as { full_name: string }).full_name }, `@${newUsername}`);
  }

  async changeOwnEmail(userId: string, currentPassword: string, newEmail: string): Promise<void> {
    const user = this.cachedSession?.user;
    if (!user) throw new Error("NOT_AUTHENTICATED");
    const { error: verifyError } = await this.supabase.auth.signInWithPassword({ email: user.email, password: currentPassword });
    if (verifyError) throw new Error("CURRENT_PASSWORD_WRONG");
    const normalized = newEmail.toLowerCase().trim();
    const { data: existing } = await this.q.from("profiles").select("id").ilike("email", normalized).neq("id", userId);
    if (existing && existing.length > 0) throw new Error("EMAIL_EXISTS");
    const res = await fetch(`/api/admin/users/${userId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: normalized }),
    });
    if (!res.ok) throw new Error("CHANGE_EMAIL_FAILED");
    await this.q.from("profiles").update({ email: normalized, updated_at: new Date().toISOString() }).eq("id", userId);
    if (this.cachedSession?.user.id === userId) {
      this.cachedSession = { ...this.cachedSession, user: { ...this.cachedSession.user, email: normalized } };
    }
    await this.addLog("email_changed", { id: userId, name: user.full_name }, normalized);
  }

  async changeOwnDisplayName(userId: string, newName: string): Promise<void> {
    const trimmed = newName.trim();
    if (!DISPLAY_NAME_REGEX.test(trimmed)) throw new Error("INVALID_NAME");
    const { error } = await this.q
      .from("profiles").update({ full_name: trimmed, updated_at: new Date().toISOString() }).eq("id", userId);
    if (error) throw error;
    if (this.cachedSession?.user.id === userId) {
      this.cachedSession = { ...this.cachedSession, user: { ...this.cachedSession.user, full_name: trimmed } };
    }
    await this.addLog("display_name_changed", { id: userId, name: trimmed });
  }

  private async addLog(action: ActivityAction, target?: { id: string; name: string }, detail?: string): Promise<void> {
    const actor = this.cachedSession?.user;
    await this.q.from("activity_logs").insert({
      action,
      actor_id:    actor?.id ?? null,
      actor_name:  actor?.full_name ?? "System",
      target_id:   target?.id ?? null,
      target_name: target?.name,
      detail,
    });
  }
}

export const authService: IAuthService = new SupabaseAuthService();

