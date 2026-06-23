import { withSupabase } from "@supabase/server";

export const config = { runtime: "edge" };

export default withSupabase({ auth: "none" }, async (_request, ctx) => {
    const { error } = await ctx.supabase.from("tenants").select("id").limit(1);

    if (error) {
      return Response.json(
        {
          status: "error",
          message: "Supabase is configured, but the tenants table is unavailable.",
          databaseError: error.message,
        },
        { status: 503 },
      );
    }

    return Response.json({
      status: "ok",
      service: "tenant-crm",
      supabase: "connected",
    });
});
