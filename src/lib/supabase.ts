// ============================================================================
// CTTH LAB MANAGER (Labochimie)
// Client Supabase partagé + détection souple des clés .env.local
// ============================================================================

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || "").trim();
const supabaseAnonKey = (
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  ""
).trim();

if (!supabaseUrl || !supabaseAnonKey) {
  console.error(
    "Variables Supabase manquantes. Clés détectées dans import.meta.env :",
    Object.keys(import.meta.env)
  );
}

// Valeurs de secours pour éviter l'écran blanc si .env.local n'est pas encore lu
export const supabase: SupabaseClient = createClient(
  supabaseUrl || "https://placeholder.supabase.co",
  supabaseAnonKey || "placeholder-anon-key"
);

export function getSupabaseClient(): SupabaseClient {
  return supabase;
}

export default supabase;
