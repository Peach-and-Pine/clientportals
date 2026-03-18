'use client'

import { useRouter } from 'next/navigation'
import { LogOut, User } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import type { Profile } from '@/lib/types/database'

interface TopBarProps {
  profile: Profile | null
}

export function TopBar({ profile }: TopBarProps) {
  const router = useRouter()

  async function handleSignOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.refresh()
    router.push('/login')
  }

  const displayName = profile?.full_name || 'Team Member'
  const initials = displayName
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

  return (
    <header className="h-14 border-b border-stone-200 bg-white flex items-center justify-end px-6 gap-3 shrink-0">

      {/* User info */}
      <div className="flex items-center gap-2.5">
        <div className="flex flex-col items-end">
          <span className="text-sm font-medium text-stone-800 leading-tight">{displayName}</span>
          {profile?.title && (
            <span className="text-xs text-stone-400 leading-tight">{profile.title}</span>
          )}
        </div>
        <div className="flex items-center justify-center w-8 h-8 rounded-full bg-stone-100 text-stone-700">
          {profile?.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={profile.avatar_url}
              alt={displayName}
              className="w-8 h-8 rounded-full object-cover"
            />
          ) : (
            <span className="text-xs font-semibold">
              {initials || <User className="w-4 h-4" />}
            </span>
          )}
        </div>
      </div>

      {/* Divider */}
      <div className="w-px h-5 bg-stone-200" />

      {/* Sign out */}
      <button
        onClick={handleSignOut}
        className="flex items-center gap-1.5 text-sm text-stone-500 hover:text-stone-900 transition-colors px-2 py-1.5 rounded-lg hover:bg-stone-50"
        title="Sign out"
      >
        <LogOut className="w-4 h-4" />
        <span className="hidden sm:inline">Sign out</span>
      </button>

    </header>
  )
}
