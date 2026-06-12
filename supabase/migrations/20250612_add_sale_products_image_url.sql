-- Add image_url to sale_products (required for Add Sale Product form)
alter table public.sale_products
  add column if not exists image_url text;
