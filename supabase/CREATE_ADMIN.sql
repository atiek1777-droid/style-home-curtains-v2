-- Run this only AFTER you create the owner account in Supabase Authentication > Users.
-- Replace the UUID and display name. Never expose a service_role key in the app.
insert into public.admin_users (user_id, display_name)
values ('PASTE_AUTH_USER_UUID_HERE', 'مدير ستايل هوم');
