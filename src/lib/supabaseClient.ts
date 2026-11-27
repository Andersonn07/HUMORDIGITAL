import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://mphnhozihxesidkosaso.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_w0b_hlDLg0jWig8c9oo9XQ_ZBq62JZp';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
