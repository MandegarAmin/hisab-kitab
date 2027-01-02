// Cloudflare Worker: answers /api/admin and /api/contact. Cloudflare serves everything in
// public/ itself, before this code runs (see [assets] in wrangler.toml).
import { handleAdminRequest } from "./admin-handler.mjs";
import { handleContactRequest } from "./contact.mjs";

export default {
  fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (path === "/api/contact") {
      return handleContactRequest(request, { url: env.SUPABASE_URL, key: env.SUPABASE_SERVICE_ROLE_KEY, ip: request.headers.get("cf-connecting-ip") });
    }
    if (path === "/api/admin") {
      return handleAdminRequest(request, { url: env.SUPABASE_URL, key: env.SUPABASE_SERVICE_ROLE_KEY });
    }
    return new Response("Not found", { status: 404 });
  },
};
