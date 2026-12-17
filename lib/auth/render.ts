import "server-only";

import { cache } from "react";
import { isSupabaseConfigured } from "../supabase/env";
import { createServerSupabaseClient } from "../supabase/server";
import { getAdministrator } from "./server";

// Server Components only. Verify the same client that performs managed reads.
export const getRenderAdminClient = cache(async () => {
  if (!isSupabaseConfigured()) return null;
  const client = await createServerSupabaseClient();
  return (await getAdministrator(client)) ? client : null;
});

export async function requireRenderAdminClient() {
  const client = await getRenderAdminClient();
  if (!client) throw new Error("Administrator authorization required.");
  return client;
}
