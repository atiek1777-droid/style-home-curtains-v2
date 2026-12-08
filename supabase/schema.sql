-- STYLE HOME CURTAINS — Supabase setup
-- Run this entire file once in Supabase Dashboard > SQL Editor.

create extension if not exists pgcrypto;
create sequence if not exists public.quote_code_seq start with 1001 increment by 1;

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'مدير ستايل هوم',
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null default ('item-' || replace(gen_random_uuid()::text, '-', '')),
  name text not null,
  category text not null,
  description text not null default '',
  image_url text not null,
  badge text not null default '',
  is_featured boolean not null default false,
  is_active boolean not null default true,
  sort_order integer not null default 100,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.quote_requests (
  id uuid primary key default gen_random_uuid(),
  request_code text unique not null default ('SH-' || to_char(now(), 'YYMMDD') || '-' || lpad(nextval('public.quote_code_seq')::text, 5, '0')),
  customer_name text not null check (char_length(customer_name) between 2 and 100),
  phone text not null check (char_length(phone) between 7 and 22),
  city text not null default '',
  district text not null default '',
  room_type text not null default '',
  curtain_type text not null,
  width_cm numeric(10,2) check (width_cm is null or width_cm > 0),
  height_cm numeric(10,2) check (height_cm is null or height_cm > 0),
  quantity integer not null default 1 check (quantity between 1 and 100),
  fabric_color text not null default '',
  service_type text not null default 'تفصيل وتركيب',
  notes text not null default '',
  attachment_path text,
  status text not null default 'جديد',
  admin_price numeric(12,2) check (admin_price is null or admin_price >= 0),
  admin_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists products_active_sort_idx on public.products(is_active, sort_order);
create index if not exists quote_requests_created_idx on public.quote_requests(created_at desc);
create index if not exists quote_requests_phone_idx on public.quote_requests(phone);

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists products_set_updated_at on public.products;
create trigger products_set_updated_at before update on public.products
for each row execute procedure public.set_updated_at();
drop trigger if exists quote_requests_set_updated_at on public.quote_requests;
create trigger quote_requests_set_updated_at before update on public.quote_requests
for each row execute procedure public.set_updated_at();

-- SECURITY DEFINER avoids recursive RLS evaluation when checking the role table.
create or replace function public.is_style_home_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists(select 1 from public.admin_users where user_id = auth.uid());
$$;

alter table public.admin_users enable row level security;
alter table public.products enable row level security;
alter table public.quote_requests enable row level security;

-- A signed-in user can read only their own admin profile. No public role assignment.
drop policy if exists "admin reads own profile" on public.admin_users;
create policy "admin reads own profile" on public.admin_users
for select to authenticated using (user_id = auth.uid());

-- Public catalog: only active products. Authorized admins can manage all products.
drop policy if exists "public reads active products" on public.products;
create policy "public reads active products" on public.products
for select to anon, authenticated using (is_active = true or public.is_style_home_admin());
drop policy if exists "admin inserts products" on public.products;
create policy "admin inserts products" on public.products
for insert to authenticated with check (public.is_style_home_admin());
drop policy if exists "admin updates products" on public.products;
create policy "admin updates products" on public.products
for update to authenticated using (public.is_style_home_admin()) with check (public.is_style_home_admin());
drop policy if exists "admin deletes products" on public.products;
create policy "admin deletes products" on public.products
for delete to authenticated using (public.is_style_home_admin());

-- Customers may create quote requests, but only admins can read or change them.
drop policy if exists "public submits quote requests" on public.quote_requests;
create policy "public submits quote requests" on public.quote_requests
for insert to anon, authenticated
with check (
  status = 'جديد'
  and admin_price is null
  and admin_notes is null
  and char_length(customer_name) between 2 and 100
  and char_length(phone) between 7 and 22
  and quantity between 1 and 100
);
drop policy if exists "admin reads quote requests" on public.quote_requests;
create policy "admin reads quote requests" on public.quote_requests
for select to authenticated using (public.is_style_home_admin());
drop policy if exists "admin updates quote requests" on public.quote_requests;
create policy "admin updates quote requests" on public.quote_requests
for update to authenticated using (public.is_style_home_admin()) with check (public.is_style_home_admin());
drop policy if exists "admin deletes quote requests" on public.quote_requests;
create policy "admin deletes quote requests" on public.quote_requests
for delete to authenticated using (public.is_style_home_admin());

grant usage on schema public to anon, authenticated;
grant select on public.products to anon, authenticated;
grant insert on public.products to authenticated;
grant update, delete on public.products to authenticated;
grant select on public.admin_users to authenticated;
grant insert on public.quote_requests to anon, authenticated;
grant select, update, delete on public.quote_requests to authenticated;
grant usage, select on sequence public.quote_code_seq to anon, authenticated;

-- Create public catalogue image bucket and private customer-attachment bucket.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 10485760, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = true, file_size_limit = 10485760, allowed_mime_types = array['image/jpeg','image/png','image/webp'];
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('quote-attachments', 'quote-attachments', false, 8388608, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = false, file_size_limit = 8388608, allowed_mime_types = array['image/jpeg','image/png','image/webp'];

drop policy if exists "public reads product images" on storage.objects;
create policy "public reads product images" on storage.objects
for select to anon, authenticated using (bucket_id = 'product-images');
drop policy if exists "admins manage product images" on storage.objects;
create policy "admins manage product images" on storage.objects
for all to authenticated using (bucket_id = 'product-images' and public.is_style_home_admin())
with check (bucket_id = 'product-images' and public.is_style_home_admin());
drop policy if exists "customers upload quote photos" on storage.objects;
create policy "customers upload quote photos" on storage.objects
for insert to anon, authenticated
with check (bucket_id = 'quote-attachments' and (storage.foldername(name))[1] = 'incoming');
drop policy if exists "admins read quote photos" on storage.objects;
create policy "admins read quote photos" on storage.objects
for select to authenticated using (bucket_id = 'quote-attachments' and public.is_style_home_admin());
drop policy if exists "admins delete quote photos" on storage.objects;
create policy "admins delete quote photos" on storage.objects
for delete to authenticated using (bucket_id = 'quote-attachments' and public.is_style_home_admin());

-- Seed catalogue. These images are bundled locally from the curtain photos supplied by the owner.
insert into public.products (slug, name, category, description, image_url, badge, is_featured, is_active, sort_order) values
('modern-soft-folds', 'ستائر مودرن بطيات ناعمة', 'مودرن', 'تصميم عصري بانسدالات مرتبة يناسب الصالات وغرف المعيشة.', '/images/curtain-modern-grey.webp', 'الأكثر طلباً', true, true, 1),
('classic-luxury', 'ستائر كلاسيكية فاخرة', 'كلاسيك', 'تفاصيل أنيقة وخامات راقية للمجالس والصالات.', '/images/curtain-classic-beige.webp', '', true, true, 2),
('living-majlis', 'ستائر الصالات والمجالس', 'مجالس وصالات', 'تنسيق طبقات وألوان متناسقة حسب مساحة المكان.', '/images/curtain-living-room.webp', '', true, true, 3),
('blackout', 'ستائر بلاك أوت', 'بلاك أوت', 'حجب قوي للضوء وخصوصية أعلى لغرف النوم.', '/images/curtain-blackout.webp', '', false, true, 4),
('pleated', 'ستائر طيات منتظمة', 'مودرن', 'مظهر مرتب وعملي مع خيارات متعددة للأقمشة.', '/images/curtain-pleated.webp', '', false, true, 5),
('wave', 'ستائر ويفي Wave', 'مودرن', 'تموجات متساوية وانسيابية بطابع معاصر.', '/images/curtain-wave.webp', 'تصميم عصري', false, true, 6),
('eyelet', 'ستائر حلقات معدنية', 'كلاسيك', 'سهولة حركة ومظهر بسيط يناسب مختلف الديكورات.', '/images/curtain-eyelet.webp', '', false, true, 7),
('sheer', 'ستائر شفافة شيفون', 'شفافة', 'تسمح بدخول الضوء الطبيعي وتحافظ على نعومة المكان.', '/images/curtain-sheer.webp', '', false, true, 8),
('fabric-detail', 'تفاصيل وخامات الستائر', 'خامات', 'خيارات أقمشة وألوان وتفاصيل تنفيذ حسب الطلب.', '/images/curtain-detail.webp', '', false, true, 9),
('smart-motorized', 'ستائر كهربائية ذكية', 'ذكية وكهربائية', 'فتح وإغلاق آلي مع خيارات التحكم بالريموت أو الجوال والواي فاي.', '/images/curtain-modern-grey.webp', 'حل ذكي', true, true, 10),
('roller', 'ستائر رول', 'رول', 'حل عملي للنوافذ والمكاتب وغرف النوم بتصاميم متعددة.', '/images/curtain-blackout.webp', '', false, true, 11),
('modern-sofas', 'كنب وصوفا مودرن', 'كنب وأثاث', 'كنب للمجالس والصالات بأقمشة وألوان متنوعة.', '/images/curtain-living-room.webp', '', false, true, 12),
('tab-top', 'ستائر تاب توب Tab Top', 'تثبيت علوي', 'أشرطة قماشية علوية ظاهرة تمر على القضيب، بمظهر هادئ وغير رسمي.', '/images/curtain-classic-beige.webp', 'تفصيل حسب الطلب', false, true, 13),
('ripple-fold', 'ستائر ريبـل فولد Ripple Fold', 'مودرن', 'تموجات متوازنة ومتتابعة تعطي مظهراً انسيابياً مع المسارات المناسبة.', '/images/curtain-wave.webp', '', false, true, 14),
('grommet', 'ستائر جروميت Grommet', 'حلقات', 'حلقات معدنية أو حلقات مخصصة تمر عبر القضيب لسهولة الحركة.', '/images/curtain-eyelet.webp', '', false, true, 15),
('rod-pocket', 'ستائر رود بوكيت Rod Pocket', 'تثبيت علوي', 'جيب علوي مخفي يمر داخله القضيب، ويمنح الستارة تجمّعاً ناعماً.', '/images/curtain-detail.webp', '', false, true, 16),
('goblet-pleat', 'ستائر جوبلت بليت Goblet Pleat', 'طيات كلاسيكية', 'طيات علوية مشكلة كالكأس تضيف طابعاً كلاسيكياً راقياً.', '/images/curtain-classic-beige.webp', '', false, true, 17),
('double-pinch-pleat', 'دبل بنش بليت Double Pinch Pleat', 'طيات كلاسيكية', 'طيات مزدوجة منتظمة لمظهر مفصل وأنيق.', '/images/curtain-pleated.webp', '', false, true, 18),
('triple-pinch-pleat', 'تريبل بنش بليت Triple Pinch Pleat', 'طيات كلاسيكية', 'ثلاث طيات متقاربة تمنح امتلاءً وفخامة في أعلى الستارة.', '/images/curtain-classic-beige.webp', '', false, true, 19),
('pencil-pleat', 'بنسل بليت Pencil Pleat', 'طيات كلاسيكية', 'تجميعات رفيعة متقاربة تشبه صفوف أقلام صغيرة.', '/images/curtain-sheer.webp', '', false, true, 20),
('inverted-pleat', 'إنفرتد بليت Inverted Pleat', 'طيات مودرن', 'طيات مقلوبة تمنح الواجهة الأمامية خطوطاً نظيفة ومنظمة.', '/images/curtain-modern-grey.webp', '', false, true, 21),
('euro-fan-pleat', 'يورو فان بليت Euro Fan Pleat', 'طيات كلاسيكية', 'تفاصيل علوية مروحية بتشكيل ديكوري مميز.', '/images/curtain-living-room.webp', '', false, true, 22),
('tie-top', 'تاي توب Tie Top', 'تثبيت علوي', 'ربطات قماشية علوية تربط بالقضيب وتضيف لمسة ناعمة.', '/images/curtain-classic-beige.webp', '', false, true, 23),
('flat-panel', 'فلات بانل Flat Panel', 'طيات مودرن', 'ألواح مستقيمة بسيطة تناسب التصاميم الحديثة والمساحات الهادئة.', '/images/curtain-modern-grey.webp', '', false, true, 24)
on conflict (slug) do nothing;

-- IMPORTANT: Create an owner in Supabase Authentication > Users first, then run:
-- insert into public.admin_users (user_id, display_name)
-- values ('PASTE_AUTH_USER_UUID_HERE', 'مدير ستايل هوم');
