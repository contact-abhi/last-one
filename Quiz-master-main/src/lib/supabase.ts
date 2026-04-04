import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('Supabase credentials missing. Please check your .env file.');
}

export const supabase = createClient(
  supabaseUrl || 'https://ergrpfgfhligvswquwkj.supabase.co',
  supabaseAnonKey || 'sb_publishable_4TbC6WLiGPDjjbCPT8LbPg_Rvk0qJMj'
);
