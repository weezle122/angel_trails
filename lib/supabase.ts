
import { createBrowserClient } from '@supabase/ssr'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const createClient = () => createBrowserClient(supabaseUrl, supabaseAnonKey)

// Fallback for simple scripts (like test-db.js) or if needed separately
// But for React components, we should use createClient() to handle singletons if implied,
// though createBrowserClient handles uniqueness internally mostly.
