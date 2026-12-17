// POST /.netlify/functions/admin  { action, ...params }
// Authorization: Bearer <the signed-in user's Supabase access token>
import { createClient } from "@supabase/supabase-js";
import { HttpError, requireAdmin, handleAction } from "../lib/admin-core.mjs";

export default async (req, context) => {
  if (req.method !== "POST") return Response.json({ error: "Use POST." }, { status: 405 });

  const url = Netlify.env.get("SUPABASE_URL");
  const key = Netlify.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) {
    return Response.json(
      { error: "Admin isn't set up yet: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in Netlify." },
      { status: 503 },
    );
  }

  const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

  try {
    let body;
    try { body = await req.json(); } catch { throw new HttpError(400, "Invalid JSON."); }
    const admin = await requireAdmin(db, req.headers.get("authorization"));
    const siteUrl = (context?.site?.url || new URL(req.url).origin).replace(/\/$/, "") + "/login.html";
    const result = await handleAction(db, admin, body, { siteUrl });
    return Response.json({ data: result });
  } catch (err) {
    const status = err instanceof HttpError ? err.status : 500;
    if (status === 500) console.error(err);
    return Response.json({ error: err.message || "Something went wrong." }, { status });
  }
};
