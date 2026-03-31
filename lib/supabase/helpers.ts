/**
 * Typed server-side helpers for common Supabase queries.
 * Wraps Supabase queries with explicit type assertions to avoid TypeScript
 * inference issues with complex select strings in Supabase JS v2.
 */

import type { SupabaseClient } from '@supabase/supabase-js'
import type { Profile } from '@/lib/types/database'

// ---------------------------------------------------------------------------
// Auth context
// ---------------------------------------------------------------------------

export interface AuthContext {
  userId: string
  companyId: string
  profile: Pick<Profile, 'company_id' | 'full_name' | 'role' | 'title'>
}

/**
 * Resolves the authenticated user's company_id from their profile.
 * Returns null if the user is not authenticated or has no profile.
 */
export async function getAuthContext(
  supabase: SupabaseClient,
): Promise<AuthContext | null> {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) return null

  const { data } = await supabase
    .from('profiles')
    .select('company_id, full_name, role, title')
    .eq('id', user.id)
    .single()

  // Explicit cast because Supabase's column-narrowing inference can return
  // `never` when TypeScript can't resolve the template literal select string.
  const profile = data as Pick<Profile, 'company_id' | 'full_name' | 'role' | 'title'> | null

  if (!profile) return null

  return {
    userId: user.id,
    companyId: profile.company_id,
    profile,
  }
}
