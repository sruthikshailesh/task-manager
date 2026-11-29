import { createClient } from '@supabase/supabase-js'

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL ?? '').trim()
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim()

const missingVars: string[] = []
if (!supabaseUrl) missingVars.push('VITE_SUPABASE_URL')
if (!supabaseAnonKey) missingVars.push('VITE_SUPABASE_ANON_KEY')

if (missingVars.length > 0) {
  throw new Error(
    `Missing ${missingVars.join(' and ')}. Add ${missingVars.join(
      ' and ',
    )} to the .env file in the project root (see .env.example) and restart the dev server.`,
  )
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
