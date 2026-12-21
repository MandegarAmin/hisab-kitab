// The old Netlify host, kept working until the move to Cloudflare Pages is finished.
// Then delete this folder and netlify.toml.
import { handleAdminRequest } from "../../server/admin-handler.mjs";

export default (req, context) =>
  handleAdminRequest(req, {
    url: Netlify.env.get("SUPABASE_URL"),
    key: Netlify.env.get("SUPABASE_SERVICE_ROLE_KEY"),
    siteOrigin: context?.site?.url,
  });

export const config = { path: "/api/admin" };
