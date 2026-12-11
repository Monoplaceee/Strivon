// Reads server-side settings. Secrets never leave the server.
export function env(name, required = true) {
  const v = process.env[name];
  if (!v && required) throw new Error(`Missing environment variable ${name}`);
  return v || '';
}
export const cfg = {
  get url() { return env('SUPABASE_URL').replace(/\/$/, ''); },
  get anon() { return env('SUPABASE_ANON_KEY'); },
  get service() { return env('SUPABASE_SERVICE_ROLE_KEY'); },
  get pepper() { return env('AUDIT_PEPPER'); },
  get siteUrl() { return env('SITE_URL', false).replace(/\/$/, ''); }
};
