import { createClient } from "@supabase/supabase-js";

declare global {
  interface ImportMetaEnv {
    readonly VITE_SUPABASE_URL?: string;
    readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string;
  }
}

export type SupabaseConnectionResult =
  | { ok: true; message: string }
  | { ok: false; message: string; status?: number };

/** Checks database access with a read-only query against the existing app_roles table. */
export async function testSupabaseConnection(language: "fr" | "en" = "en"): Promise<SupabaseConnectionResult> {
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
  const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!supabaseUrl || !supabasePublishableKey) {
    return {
      ok: false,
      message: language === "fr"
        ? "Supabase n’est pas configuré. Définissez VITE_SUPABASE_URL et VITE_SUPABASE_PUBLISHABLE_KEY dans .env.local, puis redémarrez Vite."
        : "Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in .env.local, then restart Vite.",
    };
  }
  if (!supabaseUrl.startsWith("https://") || !supabasePublishableKey.startsWith("sb_publishable_")) {
    return {
      ok: false,
      message: language === "fr"
        ? "La configuration Supabase est invalide. Utilisez l’URL HTTPS du projet et une clé publishable Supabase."
        : "Supabase configuration is invalid. Use the HTTPS project URL and a Supabase publishable key.",
    };
  }

  const supabase = createClient(supabaseUrl, supabasePublishableKey);
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 10_000);

  try {
    const { error } = await supabase
      .from("app_roles")
      .select("code")
      .limit(1)
      .abortSignal(controller.signal);

    if (!error) {
      return {
        ok: true,
        message: language === "fr" ? "Connexion réussie à l’API REST Supabase." : "Connected to the Supabase REST API.",
      };
    }

    if (error.code === "PGRST205" || error.code === "42P01") {
      return {
        ok: false,
        status: 404,
        message: language === "fr"
          ? 'Supabase est accessible, mais la table « app_roles » est absente ou non exposée par l’API REST. Aucune modification du schéma ou des permissions n’a été effectuée.'
          : 'Supabase is reachable, but the "app_roles" table is missing or not exposed by the REST API. No schema or permissions were changed.',
      };
    }

    if (error.code === "42501") {
      return {
        ok: false,
        status: 403,
        message: language === "fr"
          ? `Accès refusé lors de la vérification de la table « app_roles » (${error.message}). Les règles RLS et les permissions n’ont pas été modifiées.`
          : `Database permission denied while checking the "app_roles" table (${error.message}). RLS and database permissions were not changed.`,
      };
    }

    return {
      ok: false,
      message: language === "fr"
        ? `Échec de la vérification de la base Supabase${error.code ? ` (${error.code})` : ""} : ${error.message}`
        : `Supabase database check failed${error.code ? ` (${error.code})` : ""}: ${error.message}`,
    };
  } catch (error) {
    const timedOut = error instanceof DOMException && error.name === "AbortError";
    return {
      ok: false,
      message: timedOut
        ? language === "fr" ? "Le test de connexion à Supabase a dépassé 10 secondes." : "The Supabase connection test timed out after 10 seconds."
        : language === "fr" ? "Impossible de joindre Supabase. Vérifiez votre connexion Internet et l’URL du projet." : "Could not reach Supabase. Check your internet connection and the project URL.",
    };
  } finally {
    window.clearTimeout(timeout);
  }
}
