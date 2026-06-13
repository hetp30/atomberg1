'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Activity, Clock, Copy, History, MessageSquare, Plus, Radio, Video } from 'lucide-react'
import { toast } from 'sonner'

function statusClass(status: string) {
  if (status === 'LIVE') return 'bg-emerald-600'
  if (status === 'ENDED') return 'bg-slate-700'
  return 'bg-amber-600'
}

export default function DashboardClient({ user, sessions, stats }: { user: any; sessions: any[]; stats: any }) {
  const router = useRouter()
  const [creating, setCreating] = useState(false)

  const createQuickSession = async () => {
    setCreating(true)
    const res = await fetch('/api/support/sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Live product troubleshooting',
        customerName: 'Demo Customer',
        customerPhone: '+91 90000 00000',
        product: 'Atomberg Smart Appliance',
        issueSummary: 'Customer needs visual guidance from an agent.',
      }),
    })
    const data = await res.json()
    setCreating(false)
    if (!res.ok) return toast.error(data.error || 'Could not create session')
    toast.success('Session created. Opening agent room.')
    router.push(`/call/${data.id}`)
  }

  const copyInvite = async (token: string) => {
    const url = `${window.location.origin}/invite/${token}`
    await navigator.clipboard.writeText(url)
    toast.success('Customer invite copied')
  }

  return (
    <div className="space-y-7">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="text-sm font-medium text-cyan-300">AtomQuest Finale Demo</p>
          <h1 className="mt-1 text-3xl font-bold text-white">Support command center</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">
            Create secure video sessions, share customer invites, monitor presence, chat in-call, and review support history after the call ends.
          </p>
        </div>
        <div className="flex gap-3">
          <Link href="/sessions/new">
            <Button variant="outline" className="border-slate-700 text-slate-200 hover:bg-slate-900">
              <Plus size={16} className="mr-2" />
              New session
            </Button>
          </Link>
          <Button onClick={createQuickSession} disabled={creating} className="bg-cyan-400 font-semibold text-slate-950 hover:bg-cyan-300">
            <Video size={16} className="mr-2" />
            {creating ? 'Creating...' : 'Quick demo call'}
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="border-slate-800 bg-slate-900">
          <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-sm text-slate-400"><Activity size={15} />Live sessions</CardTitle></CardHeader>
          <CardContent><p className="text-3xl font-bold text-emerald-300">{stats.liveCount}</p></CardContent>
        </Card>
        <Card className="border-slate-800 bg-slate-900">
          <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-sm text-slate-400"><Clock size={15} />Waiting rooms</CardTitle></CardHeader>
          <CardContent><p className="text-3xl font-bold text-amber-300">{stats.waitingCount}</p></CardContent>
        </Card>
        <Card className="border-slate-800 bg-slate-900">
          <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-sm text-slate-400"><History size={15} />Closed sessions</CardTitle></CardHeader>
          <CardContent><p className="text-3xl font-bold text-slate-100">{stats.endedCount}</p></CardContent>
        </Card>
      </div>

      <Card className="border-slate-800 bg-slate-900">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-white">
            <Radio size={18} className="text-cyan-300" />
            Recent support sessions
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {sessions.length === 0 && (
            <div className="rounded-lg border border-dashed border-slate-700 p-8 text-center text-sm text-slate-400">
              No sessions yet. Create one to generate a customer invite link.
            </div>
          )}
          {sessions.map((session) => (
            <div key={session.id} className="flex flex-col gap-3 rounded-lg border border-slate-800 bg-slate-950 p-4 md:flex-row md:items-center md:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-semibold text-white">{session.title}</h3>
                  <Badge className={statusClass(session.status)}>{session.status}</Badge>
                </div>
                <p className="mt-1 text-sm text-slate-400">
                  {session.customerName} · {session.product} · {session.participants.length} participant events
                </p>
                <p className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                  <MessageSquare size={13} />
                  {session.messages[0]?.body || 'No chat messages yet'}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => copyInvite(session.inviteToken)} className="border-slate-700 text-slate-200 hover:bg-slate-800">
                  <Copy size={14} className="mr-2" />
                  Invite
                </Button>
                <Link href={`/call/${session.id}`}>
                  <Button size="sm" className="bg-cyan-400 text-slate-950 hover:bg-cyan-300">Open room</Button>
                </Link>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}
