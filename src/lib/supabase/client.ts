import { createBrowserClient } from '@supabase/ssr'

// anon key is public by design (NEXT_PUBLIC_); hardcoded to avoid Vercel build-time env var issues
const SUPABASE_URL = 'https://yfkmulzkyfxtromiwikq.supabase.co'
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inlma211bHpreWZ4dHJvbWl3aWtxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODE2NTQ5MTUsImV4cCI6MjA5NzIzMDkxNX0.72n7WShOEojqdtyFqLl1iYM1V0NI03ffpJbH6hKXto8'

export function createClient() {
  return createBrowserClient(SUPABASE_URL, SUPABASE_ANON_KEY)
}
