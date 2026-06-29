import { createClient } from '@supabase/supabase-js';


const supabaseUrl = process.env.REACT_APP_SUPABASE_URL as string;
const supabaseAnonKey = process.env.REACT_APP_SUPABASE_ANON_KEY as string;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('❌ REACT_APP_SUPABASE_URL atau REACT_APP_SUPABASE_ANON_KEY belum diset di .env.local');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);