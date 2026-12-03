import { createClient } from '@supabase/supabase-js';

// In Vite, environment variables are accessed via import.meta.env (prefixed with VITE_)
// We also support process.env for standard React compatibility if defined.
const supabaseUrl: string =
  (import.meta.env?.VITE_SUPABASE_URL as string) ||
  (typeof process !== 'undefined' && process.env?.REACT_APP_SUPABASE_URL) ||
  '';

const supabaseKey: string =
  (import.meta.env?.VITE_SUPABASE_ANON_KEY as string) ||
  (typeof process !== 'undefined' && process.env?.REACT_APP_SUPABASE_KEY) ||
  '';

export const supabase = createClient(supabaseUrl, supabaseKey);
