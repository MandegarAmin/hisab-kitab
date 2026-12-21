// Cloudflare Pages Function, served at /api/admin.
import { handleAdminRequest } from "../../server/admin-handler.mjs";

export const onRequest = ({ request, env }) =>
  handleAdminRequest(request, { url: env.SUPABASE_URL, key: env.SUPABASE_SERVICE_ROLE_KEY });
