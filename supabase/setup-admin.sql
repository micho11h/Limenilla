-- ============================================================
-- Setup Admin User for Limenilla
-- Run this AFTER creating the user in Supabase Auth dashboard
-- ============================================================

-- Update the profile to manager role with correct username
update public.profiles
set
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
  failed_attempts = 0
where email = 'admin@limenilla.com';

-- Verify the profile
select id, email, full_name, username, role, status, permissions
from public.profiles
where email = 'admin@limenilla.com';
