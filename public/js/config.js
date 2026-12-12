/* PUBLIC settings. The anon key is meant to be public: Row Level Security is what protects the data.
   NEVER put the service_role key or the Gemini key here. */
window.APP_CONFIG = {
  supabaseUrl: 'https://xwhpsxmisphovyrsxxxa.supabase.co',
  supabaseAnonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inh3aHBzeG1pc3Bob3Z5cnN4eHhhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTIyNDc1MDEsImV4cCI6MjEwNzgyMzUwMX0.fhjKwVyzQjljKJ2OpR-i0EosxDhpHViKvk95EPSYR9k',
  appName: 'STRIVON',
  legalVersion: '2026-12-12',   // bump when you change Terms/Privacy so users can re-consent
  minAge: 15                    // keep in sync with app_settings.min_age in the database
};
