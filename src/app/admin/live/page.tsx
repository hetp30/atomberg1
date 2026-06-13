import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Activity, AlertTriangle, Radio, ShieldCheck } from 'lucide-react'

export default async function LiveOpsPage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')
  const user = session.user as any

  const sessions = await prisma.supportSession.findMany({
    where: user.role === 'ADMIN' ? { status: { in: ['WAITING', 'LIVE'] } } : { createdById: user.id, status: { in: ['WAITING', 'LIVE'] } },
    include: {
      createdBy: { select: { name: true } },
      participants: { orderBy: { joinedAt: 'desc' } },
      events: { orderBy: { createdAt: 'desc' }, take: 5 },
    },
    orderBy: { updatedAt: 'desc' },
  })

  const activeParticipants = sessions.reduce((sum, item) => sum + item.participants.filter((p) => !p.leftAt).length, 0)

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-medium text-cyan-300">Operations dashboard</p>
        <h1 className="mt-1 text-3xl font-bold text-white">Live support oversight</h1>
        <p className="mt-2 text-sm text-slate-400">Monitor current rooms, participant presence, and important events during judging.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="border-slate-800 bg-slate-900">
          <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-sm text-slate-400"><Radio size={15} />Active rooms</CardTitle></CardHeader>
          <CardContent><p className="text-3xl font-bold text-cyan-300">{sessions.length}</p></CardContent>
        </Card>
        <Card className="border-slate-800 bg-slate-900">
          <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-sm text-slate-400"><Activity size={15} />Participants</CardTitle></CardHeader>
          <CardContent><p className="text-3xl font-bold text-emerald-300">{activeParticipants}</p></CardContent>
        </Card>
        <Card className="border-slate-800 bg-slate-900">
          <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-sm text-slate-400"><ShieldCheck size={15} />Access posture</CardTitle></CardHeader>
          <CardContent><p className="text-sm font-semibold text-white">Invite-token protected</p></CardContent>
        </Card>
      </div>

      {sessions.length === 0 && (
        <div className="rounded-lg border border-slate-800 bg-slate-900 p-8 text-center text-slate-400">
          <AlertTriangle className="mx-auto mb-3 text-slate-500" />
          No waiting or live sessions right now.
        </div>
      )}

      <div className="grid gap-4">
        {sessions.map((item) => (
          <Card key={item.id} className="border-slate-800 bg-slate-900">
            <CardContent className="flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between">
              <div>
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <h2 className="font-semibold text-white">{item.title}</h2>
                  <Badge className={item.status === 'LIVE' ? 'bg-emerald-600' : 'bg-amber-600'}>{item.status}</Badge>
                  <Badge className="bg-slate-800">{item.recordingState}</Badge>
                </div>
                <p className="text-sm text-slate-400">{item.customerName} · {item.product} · Agent: {item.createdBy.name}</p>
                <p className="mt-1 text-xs text-slate-500">{item.participants.length} participant events · {item.events[0]?.detail || 'No event yet'}</p>
              </div>
              <Link href={`/call/${item.id}`}>
                <Button className="bg-cyan-400 text-slate-950 hover:bg-cyan-300">Open room</Button>
              </Link>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
