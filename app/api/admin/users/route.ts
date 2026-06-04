import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

async function assertManager() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return null;
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();
  return (profile as { role: string } | null)?.role === "manager" ? user : null;
}

// POST /api/admin/users — create a new Supabase Auth user + profile
export async function POST(req: NextRequest) {
  const manager = await assertManager();
  if (!manager) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const { email, password, full_name, role, permissions, status, username } = body;

  const { data: authData, error: createError } = await supabaseAdmin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name, role, permissions },
  });

  if (createError) {
    const msg = createError.message.includes("already registered") ? "EMAIL_EXISTS" : createError.message;
    return NextResponse.json({ error: msg }, { status: 400 });
  }

  const userId = authData.user.id;

  // Upsert profile with all fields (trigger may run concurrently)
  const { data: profile, error: profileError } = await supabaseAdmin
    .from("profiles")
    .upsert({
      id: userId,
      email,
      full_name,
      role:        role ?? "employee",
      permissions: permissions ?? {},
      status:      status ?? "active",
      username:    username ?? null,
      failed_attempts: 0,
    })
    .select("*")
    .single();

  if (profileError) {
    return NextResponse.json({ error: profileError.message }, { status: 500 });
  }

  return NextResponse.json(profile, { status: 201 });
}
