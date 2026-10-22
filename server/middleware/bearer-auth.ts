import { createClient } from "@supabase/supabase-js";
import { bearerToken } from "~~/server/lib/app";

// The mobile app sends `Authorization: Bearer <access token>` instead of the web's session cookies.
// #supabase/server reuses the client it caches on the event, so seeding one that carries the token
// makes every API route and RLS act as that user. Relies on @nuxtjs/supabase's cache key (pinned at 2.1.0).
export default defineEventHandler((event) => {
  const token = bearerToken(event);
  if (!token || !event.path.startsWith("/api/")) return;

  const { url, key } = useRuntimeConfig(event).public.supabase;
  event.context._supabaseClient = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
});
