import { createClient } from '@supabase/supabase-js';

const env = import.meta.env;
const supabaseUrl = env.VITE_SUPABASE_URL?.trim();
const supabaseKey = (env.VITE_SUPABASE_PUBLISHABLE_KEY || env.VITE_SUPABASE_ANON_KEY || '').trim();

export const isCloudConfigured = Boolean(supabaseUrl && supabaseKey);
export const supabase = isCloudConfigured
  ? createClient(supabaseUrl, supabaseKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    })
  : null;

export function friendlyError(error) {
  const message = error?.message || 'حدث خطأ غير متوقع.';
  if (/Invalid login credentials/i.test(message)) return 'البريد الإلكتروني أو كلمة المرور غير صحيحة.';
  if (/Failed to fetch|NetworkError/i.test(message)) return 'تعذر الاتصال بالخدمة. تحقق من الإنترنت وإعدادات Supabase.';
  if (/relation .* does not exist/i.test(message)) return 'قاعدة البيانات لم تُجهّز بعد. نفّذ ملف supabase/schema.sql أولاً.';
  return message;
}
