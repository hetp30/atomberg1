'use client'

import { useSession, signOut } from 'next-auth/react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { Activity, FileText, LayoutDashboard, LogOut, Radio, ShieldCheck, Video } from 'lucide-react'
import { Badge } from '@/components/ui/badge'

const links = [
  { href: '/dashboard', label: 'Command Center', icon: LayoutDashboard },
  { href: '/sessions/new', label: 'Create Session', icon: Video },
  { href: '/sessions', label: 'Session History', icon: FileText },
  { href: '/admin/live', label: 'Live Operations', icon: Activity },
]

export default function Sidebar() {
  const { data: session } = useSession()
  const pathname = usePathname()
  const user = session?.user as any

  const roleColor = user?.role === 'ADMIN' ? 'bg-cyan-700' : 'bg-emerald-700'

  return (
    <aside className="fixed left-0 top-0 z-40 flex h-full w-64 flex-col border-r border-slate-800 bg-slate-950">
      <div className="border-b border-slate-800 p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-cyan-500 text-slate-950">
            <Radio size={21} />
          </div>
          <div>
            <p className="text-sm font-bold text-white">AtomCare Live</p>
            <p className="text-xs text-slate-400">Video Support Platform</p>
          </div>
        </div>
      </div>

      <div className="border-b border-slate-800 p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-800 text-sm font-bold text-cyan-200">
            {user?.name?.charAt(0) || '?'}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-white">{user?.name}</p>
            <Badge className={cn('mt-1 text-xs', roleColor)}>
              <ShieldCheck size={12} className="mr-1" />
              {user?.role}
            </Badge>
          </div>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto p-3">
        <p className="mb-2 px-3 text-xs font-semibold uppercase text-slate-500">Support Ops</p>
        {links.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(href + '/')
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'mb-1 flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition',
                active ? 'bg-cyan-500 text-slate-950' : 'text-slate-400 hover:bg-slate-900 hover:text-white'
              )}
            >
              <Icon size={16} />
              {label}
            </Link>
          )
        })}
      </nav>

      <div className="border-t border-slate-800 p-3">
        <button
          onClick={() => signOut({ callbackUrl: '/login' })}
          className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium text-slate-400 transition hover:bg-red-950/40 hover:text-red-300"
        >
          <LogOut size={16} />
          Sign Out
        </button>
      </div>
    </aside>
  )
}
