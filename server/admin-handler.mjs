// The admin endpoint itself, independent of where it's hosted.
// POST { action, ...params }
// Authorization: Bearer <the signed-in user's Supabase access token>
import { createClient } from "@supabase/supabase-js";
import { HttpError, requireAdmin, requireUser, deleteSelf, handleAction } from "./admin-core.mjs";
import { contactAction } from "./contact.mjs";
import { requireStaff, marjaAction } from "./marja-admin.mjs";

export async function handleAdminRequest(req, { url, key, siteOrigin }) {
  if (req.method !== "POST") return Response.json({ error: "Use POST." }, { status: 405 });
  if (!url || !key) {
    return Response.json(
      { error: "Admin isn't set up yet: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set on the host." },
      { status: 503 },
    );
  }

  const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

  try {
    let body;
    try { body = await req.json(); } catch { throw new HttpError(400, "Invalid JSON."); }
    if (body?.action === "deleteSelf") {
      const user = await requireUser(db, req.headers.get("authorization"));
      return Response.json({ data: await deleteSelf(db, user) });
    }
    if (typeof body?.action === "string" && body.action.startsWith("marja.")) {
      const staff = await requireStaff(db, await requireUser(db, req.headers.get("authorization")));
      return Response.json({ data: await marjaAction(db, staff, body) });
    }
    const admin = await requireAdmin(db, req.headers.get("authorization"));
    if (typeof body?.action === "string" && body.action.startsWith("contact.")) {
      return Response.json({ data: await contactAction(db, admin, body) });
    }
    const siteUrl = (siteOrigin || new URL(req.url).origin).replace(/\/$/, "") + "/login.html";
    const result = await handleAction(db, admin, body, { siteUrl });
    return Response.json({ data: result });
  } catch (err) {
    const status = err instanceof HttpError ? err.status : 500;
    if (status === 500) console.error(err);
    return Response.json({ error: err.message || "Something went wrong." }, { status });
  }
}
