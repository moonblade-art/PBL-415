// src/supabaseClient.ts
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.REACT_APP_SUPABASE_URL || 
                     'https://ablvitkxwsqkujdhjtqj.supabase.co';
const SUPABASE_ANON_KEY = process.env.REACT_APP_SUPABASE_ANON_KEY || 
                          'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFibHZpdGt4d3Nxa3VqZGhqdHFqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODA0MTMxMTQsImV4cCI6MjA5NTk4OTExNH0.jB8vo0nbtDIn_khbCM9E7QZMAZbNiPEDrb3_01wBr8k'; // key kamu yang sudah ada

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);