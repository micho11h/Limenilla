-- ============================================================
-- Limenilla — Full Supabase Schema
-- Run this in the Supabase SQL Editor (once, on a fresh project)
-- ============================================================

-- ─── Extensions ───────────────────────────────────────────────────────────────
create extension if not exists "uuid-ossp";

-- ─── Tables ───────────────────────────────────────────────────────────────────

create table public.profiles (
  id              uuid primary key references auth.users(id) on delete cascade,
  email           text not null,
  full_name       text not null,
  username        text unique,
  role            text not null check (role in ('manager','employee')) default 'employee',
  permissions     jsonb not null default '{}',
  status          text not null check (status in ('active','inactive','suspended')) default 'active',
  avatar_url      text,
  last_login      timestamptz,
  failed_attempts int  not null default 0,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create table public.activity_logs (
  id          uuid        primary key default gen_random_uuid(),
  action      text        not null,
  actor_id    uuid,
  actor_name  text        not null,
  target_id   uuid,
  target_name text,
  detail      text,
  created_at  timestamptz not null default now()
);

create table public.sale_products (
  id           uuid        primary key default gen_random_uuid(),
  name         text        not null,
  category     text        not null default '',
  price        numeric(10,2) not null default 0,
  quantity     int         not null default 0,
  min_quantity int         not null default 0,
  unit         text        not null default 'piece',
  status       text        not null check (status in ('available','out_of_stock','discontinued')) default 'available',
  image_url    text,
  description  text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table public.sales (
  id            uuid        primary key default gen_random_uuid(),
  employee_id   uuid,
  employee_name text        not null,
  subtotal      numeric(10,2) not null default 0,
  note          text,
  created_at    timestamptz not null default now()
);

create table public.sale_items (
  id           uuid        primary key default gen_random_uuid(),
  sale_id      uuid        not null references public.sales(id) on delete cascade,
  product_id   uuid,
  product_name text        not null,
  category     text        not null default '',
  unit         text        not null default 'piece',
  quantity     int         not null,
  unit_price   numeric(10,2) not null,
  total        numeric(10,2) not null
);

create table public.invoices (
  id              uuid        primary key default gen_random_uuid(),
  invoice_number  text        not null unique,
  sale_id         uuid,
  employee_id     uuid,
  employee_name   text        not null,
  customer_name   text,
  items           jsonb       not null default '[]',
  subtotal        numeric(10,2) not null default 0,
  discount_pct    numeric(5,2)  not null default 0,
  discount_amount numeric(10,2) not null default 0,
  tax_rate        numeric(5,4)  not null default 0,
  tax_amount      numeric(10,2) not null default 0,
  grand_total     numeric(10,2) not null default 0,
  payment_method  text        not null check (payment_method in ('cash','card','transfer')) default 'cash',
  status          text        not null check (status in ('paid','refunded','cancelled')) default 'paid',
  note            text,
  print_count     int         not null default 0,
  last_printed_at timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create table public.employees (
  id            uuid        primary key default gen_random_uuid(),
  full_name     text        not null,
  email         text,
  phone         text,
  job_title     text,
  salary        numeric(10,2),
  hire_date     date,
  status        text        not null check (status in ('active','inactive')) default 'active',
  address       text,
  notes         text,
  profile_image text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table public.notes (
  id                  uuid        primary key default gen_random_uuid(),
  title               text        not null,
  content             text        not null default '',
  created_by          uuid,
  created_by_name     text        not null default 'System',
  last_edited_by      uuid,
  last_edited_by_name text,
  priority            text        not null check (priority in ('low','medium','high')) default 'medium',
  category            text        not null default 'General',
  pinned              boolean     not null default false,
  color               text        not null default 'default',
  is_draft            boolean     not null default false,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create table public.app_settings (
  key        text        primary key,
  value      jsonb       not null default '{}',
  updated_at timestamptz not null default now()
);

-- ─── Sweets (product catalog) ───────────────────────────────────────────────────
create table public.sweets (
  id          uuid        primary key default gen_random_uuid(),
  name        text        not null,
  description text,
  category    text        not null,
  price       numeric(10,2),
  cost        numeric(10,2),
  image_url   text,
  is_active   boolean     not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ─── Ingredients ───────────────────────────────────────────────────────────────────
create table public.ingredients (
  id           uuid        primary key default gen_random_uuid(),
  name         text        not null,
  unit         text        not null,
  cost_per_unit numeric(10,2),
  description  text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- ─── Recipes ───────────────────────────────────────────────────────────────────────
create table public.recipes (
  id           uuid        primary key default gen_random_uuid(),
  sweet_id     uuid        not null references public.sweets(id) on delete cascade,
  name         text        not null,
  yield        int         not null default 1,
  instructions text,
  is_active    boolean     not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- ─── Recipe Ingredients (junction) ────────────────────────────────────────────────
create table public.recipe_ingredients (
  id            uuid        primary key default gen_random_uuid(),
  recipe_id     uuid        not null references public.recipes(id) on delete cascade,
  ingredient_id uuid        not null references public.ingredients(id) on delete cascade,
  quantity      numeric(10,2) not null,
  created_at    timestamptz not null default now()
);

-- ─── Inventory ────────────────────────────────────────────────────────────────────
create table public.inventory (
  id                uuid        primary key default gen_random_uuid(),
  ingredient_id     uuid        not null references public.ingredients(id) on delete cascade,
  quantity          numeric(10,2) not null default 0,
  minimum_quantity  numeric(10,2) not null default 0,
  location          text,
  last_restocked_at timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

-- ─── Notifications ────────────────────────────────────────────────────────────────
create table public.notifications (
  id          uuid        primary key default gen_random_uuid(),
  user_id     uuid        not null references auth.users(id) on delete cascade,
  title       text        not null,
  message     text        not null,
  type        text        not null check (type in ('info','success','warning','error')) default 'info',
  read        boolean     not null default false,
  created_at  timestamptz not null default now()
);

-- ─── Indexes ──────────────────────────────────────────────────────────────────
create index idx_activity_logs_created_at  on public.activity_logs(created_at desc);
create index idx_activity_logs_actor_id    on public.activity_logs(actor_id);
create index idx_sales_created_at          on public.sales(created_at desc);
create index idx_sales_employee_id         on public.sales(employee_id);
create index idx_sale_items_sale_id        on public.sale_items(sale_id);
create index idx_invoices_created_at       on public.invoices(created_at desc);
create index idx_notes_pinned_created      on public.notes(pinned desc, created_at desc);
create index idx_profiles_username         on public.profiles(username);
create index idx_employees_status          on public.employees(status);
create index idx_sweets_category           on public.sweets(category);
create index idx_sweets_is_active          on public.sweets(is_active);
create index idx_ingredients_name          on public.ingredients(name);
create index idx_recipes_sweet_id          on public.recipes(sweet_id);
create index idx_recipe_ingredients_recipe on public.recipe_ingredients(recipe_id);
create index idx_recipe_ingredients_ing    on public.recipe_ingredients(ingredient_id);
create index idx_inventory_ingredient_id   on public.inventory(ingredient_id);
create index idx_notifications_user_id     on public.notifications(user_id);
create index idx_notifications_read        on public.notifications(read);

-- ─── updated_at trigger ───────────────────────────────────────────────────────
create or replace function public.handle_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_updated_at       before update on public.profiles       for each row execute function public.handle_updated_at();
create trigger sale_products_updated_at before update on public.sale_products for each row execute function public.handle_updated_at();
create trigger invoices_updated_at     before update on public.invoices      for each row execute function public.handle_updated_at();
create trigger employees_updated_at    before update on public.employees     for each row execute function public.handle_updated_at();
create trigger notes_updated_at        before update on public.notes         for each row execute function public.handle_updated_at();
create trigger sweets_updated_at       before update on public.sweets        for each row execute function public.handle_updated_at();
create trigger ingredients_updated_at   before update on public.ingredients   for each row execute function public.handle_updated_at();
create trigger recipes_updated_at       before update on public.recipes       for each row execute function public.handle_updated_at();
create trigger inventory_updated_at     before update on public.inventory     for each row execute function public.handle_updated_at();

-- ─── Auto-create profile on Supabase Auth signup ─────────────────────────────
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  default_perms jsonb := '{"dashboard":true,"sweets":true,"ingredients":false,"recipes":false,"inventory":false,"employees":false,"sales":true,"notes":true,"settings":false}';
begin
  insert into public.profiles (id, email, full_name, role, permissions, status, failed_attempts)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data->>'role', 'employee'),
    coalesce(new.raw_user_meta_data->'permissions', default_perms),
    'active',
    0
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ─── Helper functions (SECURITY DEFINER — callable pre-auth) ─────────────────

-- Returns account status & failed_attempts for a given email (no auth required)
create or replace function public.check_login_state(p_email text)
returns table (status text, failed_count int, user_id uuid)
language plpgsql security definer set search_path = public as $$
begin
  return query
    select p.status::text, p.failed_attempts, p.id
    from public.profiles p
    join auth.users u on u.id = p.id
    where lower(u.email) = lower(p_email)
    limit 1;
end;
$$;

-- Increments failed attempts and auto-suspends after 5 failures
create or replace function public.record_failed_login(p_email text)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_id       uuid;
  v_name     text;
  v_attempts int;
begin
  select p.id, p.full_name, p.failed_attempts
    into v_id, v_name, v_attempts
    from public.profiles p
    join auth.users u on u.id = p.id
    where lower(u.email) = lower(p_email)
    limit 1;

  if v_id is null then return; end if;

  update public.profiles set
    failed_attempts = v_attempts + 1,
    status = case when v_attempts + 1 >= 5 then 'suspended' else status end,
    updated_at = now()
  where id = v_id;

  insert into public.activity_logs (action, actor_id, actor_name, detail)
  values (
    case when v_attempts + 1 >= 5 then 'account_locked' else 'login_failed' end,
    v_id, v_name, 'Attempt ' || (v_attempts + 1) || '/5'
  );
end;
$$;

-- Resets failed attempts and sets last_login after a successful auth
create or replace function public.record_successful_login(p_user_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.profiles set
    failed_attempts = 0,
    last_login      = now(),
    updated_at      = now()
  where id = p_user_id;
end;
$$;

-- Atomic sale: validates stock, deducts quantities, inserts sale + items in one transaction
create or replace function public.create_sale(
  p_employee_id   uuid,
  p_employee_name text,
  p_note          text,
  p_items         jsonb
)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_sale_id   uuid;
  v_subtotal  numeric := 0;
  v_item      jsonb;
  v_product   record;
  v_new_qty   int;
  v_low_stock jsonb[] := '{}';
begin
  -- Validate all items first (fail fast before any mutations)
  for v_item in select * from jsonb_array_elements(p_items) loop
    select * into v_product
      from public.sale_products
      where id = (v_item->>'product_id')::uuid
      for update;

    if v_product.id is null then
      raise exception 'PRODUCT_NOT_FOUND:%', v_item->>'product_id';
    end if;

    if v_product.quantity < (v_item->>'quantity')::int then
      raise exception 'INSUFFICIENT_STOCK:%:%:%',
        v_product.name, v_product.quantity, v_product.unit;
    end if;
  end loop;

  -- Create sale record
  insert into public.sales (employee_id, employee_name, subtotal, note)
    values (p_employee_id, p_employee_name, 0, p_note)
    returning id into v_sale_id;

  -- Process each item
  for v_item in select * from jsonb_array_elements(p_items) loop
    select * into v_product
      from public.sale_products
      where id = (v_item->>'product_id')::uuid;

    v_new_qty := v_product.quantity - (v_item->>'quantity')::int;

    update public.sale_products set
      quantity   = v_new_qty,
      status     = case when v_new_qty <= 0 then 'out_of_stock' else 'available' end,
      updated_at = now()
    where id = v_product.id;

    insert into public.sale_items (
      sale_id, product_id, product_name, category, unit, quantity, unit_price, total
    ) values (
      v_sale_id, v_product.id, v_product.name, v_product.category, v_product.unit,
      (v_item->>'quantity')::int,
      v_product.price,
      (v_item->>'quantity')::int * v_product.price
    );

    v_subtotal := v_subtotal + (v_item->>'quantity')::int * v_product.price;

    -- Track low / out-of-stock
    if v_new_qty <= 0 or v_new_qty <= v_product.min_quantity then
      v_low_stock := v_low_stock || jsonb_build_object(
        'name',     v_product.name,
        'quantity', v_new_qty,
        'unit',     v_product.unit
      );
    end if;
  end loop;

  update public.sales set subtotal = v_subtotal where id = v_sale_id;

  return jsonb_build_object(
    'sale_id',            v_sale_id::text,
    'subtotal',           v_subtotal,
    'low_stock_products', to_jsonb(v_low_stock)
  );
end;
$$;

-- ─── Row Level Security ────────────────────────────────────────────────────────
alter table public.profiles           enable row level security;
alter table public.activity_logs      enable row level security;
alter table public.sale_products      enable row level security;
alter table public.sales              enable row level security;
alter table public.sale_items         enable row level security;
alter table public.invoices           enable row level security;
alter table public.employees          enable row level security;
alter table public.notes              enable row level security;
alter table public.app_settings       enable row level security;
alter table public.sweets             enable row level security;
alter table public.ingredients        enable row level security;
alter table public.recipes            enable row level security;
alter table public.recipe_ingredients enable row level security;
alter table public.inventory          enable row level security;
alter table public.notifications       enable row level security;

-- profiles
create policy "auth_read_profiles"
  on public.profiles for select using (auth.role() = 'authenticated');
create policy "auth_update_own_profile"
  on public.profiles for update using (auth.uid() = id);
create policy "manager_manage_profiles"
  on public.profiles for all
  using (exists (select 1 from public.profiles where id = auth.uid() and role = 'manager'));

-- activity_logs
create policy "auth_read_logs"
  on public.activity_logs for select using (auth.role() = 'authenticated');
create policy "auth_insert_logs"
  on public.activity_logs for insert with check (auth.role() = 'authenticated');

-- sale_products
create policy "auth_manage_sale_products"
  on public.sale_products for all using (auth.role() = 'authenticated');

-- sales
create policy "auth_manage_sales"
  on public.sales for all using (auth.role() = 'authenticated');

-- sale_items
create policy "auth_manage_sale_items"
  on public.sale_items for all using (auth.role() = 'authenticated');

-- invoices
create policy "auth_manage_invoices"
  on public.invoices for all using (auth.role() = 'authenticated');

-- employees
create policy "auth_manage_employees"
  on public.employees for all using (auth.role() = 'authenticated');

-- notes
create policy "auth_manage_notes"
  on public.notes for all using (auth.role() = 'authenticated');

-- app_settings
create policy "auth_manage_app_settings"
  on public.app_settings for all using (auth.role() = 'authenticated');

-- sweets
create policy "auth_manage_sweets"
  on public.sweets for all using (auth.role() = 'authenticated');

-- ingredients
create policy "auth_manage_ingredients"
  on public.ingredients for all using (auth.role() = 'authenticated');

-- recipes
create policy "auth_manage_recipes"
  on public.recipes for all using (auth.role() = 'authenticated');

-- recipe_ingredients
create policy "auth_manage_recipe_ingredients"
  on public.recipe_ingredients for all using (auth.role() = 'authenticated');

-- inventory
create policy "auth_manage_inventory"
  on public.inventory for all using (auth.role() = 'authenticated');

-- notifications
create policy "auth_read_own_notifications"
  on public.notifications for select using (auth.uid() = user_id);
create policy "auth_insert_notifications"
  on public.notifications for insert with check (auth.role() = 'authenticated');
create policy "auth_update_own_notifications"
  on public.notifications for update using (auth.uid() = user_id);
