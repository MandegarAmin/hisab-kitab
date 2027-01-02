// Supabase connection settings.
// Fill these in from Supabase: Project Settings -> API (or "API Keys").
// The publishable/anon key is meant to be public: Row Level Security in
// supabase/schema.sql is what keeps each user's data private.
// NEVER put the service_role / secret key here.
//
// Leave both empty to run in local mode (no accounts, data in this browser only).
window.HISAB_CONFIG = {
  supabaseUrl: "https://esjkelbghtnabyzjmuob.supabase.co",
  supabaseAnonKey: "sb_publishable_GXePKFWuPGp5d-gneiK5Bg_ZWzcMxTv",
  // Shown to everyone on the Contact us page. Leave a line empty to show nothing for it.
  contact: { email: "", phone: "" },
};
