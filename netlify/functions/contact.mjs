// The Contact us form on the old Netlify host. Goes away together with admin.mjs.
import { handleContactRequest } from "../../server/contact.mjs";

export default (req, context) =>
  handleContactRequest(req, {
    url: Netlify.env.get("SUPABASE_URL"),
    key: Netlify.env.get("SUPABASE_SERVICE_ROLE_KEY"),
    ip: context?.ip,
  });

export const config = { path: "/api/contact" };
