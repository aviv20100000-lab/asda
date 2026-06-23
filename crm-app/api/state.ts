import { createClient } from "@supabase/supabase-js";

export const config = { runtime: "edge" };

declare const process: {
  env: Record<string, string | undefined>;
};

type AppStatePayload = {
  projects: unknown[];
  propertyOwners: unknown[];
};

const STATE_KEY = "tenant-crm-main";

export default async function handler(request: Request) {
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY;

  if (!supabaseUrl || !supabaseSecretKey) {
    return Response.json(
      {
        error:
          "Supabase server persistence is not configured. Missing SUPABASE_SECRET_KEY.",
      },
      { status: 503 },
    );
  }

  const supabase = createClient(supabaseUrl, supabaseSecretKey, {
    auth: { persistSession: false },
  });

  if (request.method === "GET") {
    const { data, error } = await supabase
      .from("crm_app_state")
      .select("data")
      .eq("key", STATE_KEY)
      .maybeSingle();

    if (error) {
      return Response.json({ error: error.message }, { status: 500 });
    }

    return Response.json({
      data: data?.data ?? { projects: [], propertyOwners: [] },
    });
  }

  if (request.method === "POST") {
    const payload = (await request.json()) as Partial<AppStatePayload>;

    const data: AppStatePayload = {
      projects: Array.isArray(payload.projects) ? payload.projects : [],
      propertyOwners: Array.isArray(payload.propertyOwners)
        ? payload.propertyOwners
        : [],
    };

    const { error } = await supabase.from("crm_app_state").upsert({
      key: STATE_KEY,
      data,
      updated_at: new Date().toISOString(),
    });

    if (error) {
      return Response.json({ error: error.message }, { status: 500 });
    }

    return Response.json({ ok: true });
  }

  return Response.json({ error: "Method not allowed" }, { status: 405 });
}
