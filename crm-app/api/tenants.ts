import { withSupabase } from "@supabase/server";
import { z } from "zod";

export const config = { runtime: "edge" };

const TenantInputSchema = z.object({
  full_name: z.string().trim().min(2).max(200),
  id_number: z.string().regex(/^\d{9}$/),
  phone: z.string().trim().max(30).nullable().optional(),
  email: z.string().email().nullable().optional(),
  birth_date: z.string().date().nullable().optional(),
  has_disability: z.boolean().nullable().optional(),
});

export default withSupabase(
    {
      auth: "user",
      cors: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "authorization, content-type",
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      },
    },
    async (request, ctx) => {
      if (request.method === "GET") {
        const { data, error } = await ctx.supabase
          .from("tenants")
          .select(
            "id, full_name, id_number, phone, email, birth_date, has_disability, created_at, updated_at",
          )
          .order("full_name");

        if (error) {
          return Response.json({ error: error.message }, { status: 500 });
        }

        return Response.json({ data });
      }

      if (request.method === "POST") {
        const input = TenantInputSchema.safeParse(await request.json());

        if (!input.success) {
          return Response.json(
            { error: "Invalid tenant data", details: input.error.flatten() },
            { status: 400 },
          );
        }

        const { data, error } = await ctx.supabase
          .from("tenants")
          .upsert([input.data] as never[], { onConflict: "id_number" })
          .select()
          .single();

        if (error) {
          return Response.json({ error: error.message }, { status: 500 });
        }

        return Response.json({ data }, { status: 201 });
      }

      return Response.json({ error: "Method not allowed" }, { status: 405 });
    },
);
