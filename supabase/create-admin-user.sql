-- ============================================================
-- Create Admin User via SQL (bypasses dashboard)
-- ============================================================

-- Step 1: Create the user in auth.users
insert into auth.users (
  id,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_user_meta_data,
  created_at,
  updated_at
)
values (
  gen_random_uuid(),
  'admin@limenilla.com',
  crypt('Admin123456', gen_salt('bf')),
  now(),
  '{"full_name":"Admin","role":"manager"}'::jsonb,
  now(),
  now()
)
on conflict (email) do nothing;

-- Step 2: Create/ensure the profile row with manager role
insert into public.profiles (
  id,
  email,
  full_name,
  username,
  role,
  permissions,
  status,
  failed_attempts
)
select
  u.id,
  u.email,
  coalesce(u.raw_user_meta_data->>'full_name', 'Admin'),
  'admin',
  'manager',
  '{
    "dashboard": true,
    "sweets": true,
    "ingredients": true,
    "recipes": true,
    "inventory": true,
    "employees": true,
    "sales": true,
    "notes": true,
    "settings": true
  }'::jsonb,
  'active',
  0
from auth.users u
where u.email = 'admin@limenilla.com'
on conflict (id) do update set
  username = 'admin',
  full_name = 'Admin',
  role = 'manager',
  permissions = '{
    "dashboard": true,
    "sweets": true,
    "ingredients": true,
    "recipes": true,
    "inventory": true,
    "employees": true,
    "sales": true,
    "notes": true,
    "settings": true
  }'::jsonb,
  status = 'active',
  failed_attempts = 0;

-- Verify
select id, email, full_name, username, role, status
from public.profiles
where email = 'admin@limenilla.com';
