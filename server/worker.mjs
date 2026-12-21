// Cloudflare Worker: answers /api/admin. Cloudflare serves everything in
// public/ itself, before this code runs (see [assets] in wrangler.toml).
import { handleAdminRequest } from "./admin-handler.mjs";

export default {
  fetch(request, env) {
    if (new URL(request.url).pathname === "/api/admin") {
      return handleAdminRequest(request, { url: env.SUPABASE_URL, key: env.SUPABASE_SERVICE_ROLE_KEY });
    }
    return new Response("Not found", { status: 404 });
  },
};
