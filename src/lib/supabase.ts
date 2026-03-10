import { createClient } from '@supabase/supabase-js';

// Use a local mock API route to simulate Supabase for the MVP without Docker
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'http://localhost:3000/api';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'fake-anon-key';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
