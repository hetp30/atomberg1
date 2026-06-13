import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { History, Video } from 'lucide-react'

function statusClass(status: string) {
  if (status === 'LIVE') return 'bg-emerald-600'
  if (status === 'ENDED') return 'bg-slate-700'
  return 'bg-amber-600'
}

export default async function SessionsPage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')
  const user = session.user as any
  const where = user.role === 'ADMIN' ? {} : { createdById: user.id }

  const sessions = await prisma.supportSession.findMany({
    where,
    include: {
      createdBy: { select: { name: true } },
      participants: true,
      messages: true,
      events: { orderBy: { createdAt: 'desc' }, take: 3 },
    },
    orderBy: { updatedAt: 'desc' },
  })

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-cyan-300">Audit-ready records</p>
          <h1 className="mt-1 text-3xl font-bold text-white">Session history</h1>
          <p className="mt-2 text-sm text-slate-400">Every support room keeps customer context, chat count, participant events, and lifecycle status.</p>
        </div>
        <Link href="/sessions/new">
          <Button className="bg-cyan-400 text-slate-950 hover:bg-cyan-300">
            <Video size={16} className="mr-2" />
            New session
          </Button>
        </Link>
      </div>

      <div className="space-y-4">
        {sessions.map((item) => (
          <Card key={item.id} className="border-slate-800 bg-slate-900">
            <CardHeader className="pb-3">
              <CardTitle className="flex flex-wrap items-center gap-3 text-white">
                <History size={18} className="text-cyan-300" />
                {item.title}
                <Badge className={statusClass(item.status)}>{item.status}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-[1.3fr_1fr_1fr_auto] md:items-center">
                <div>
                  <p className="text-sm text-slate-300">{item.customerName} · {item.product}</p>
                  <p className="mt-1 text-sm text-slate-500">{item.issueSummary}</p>
                </div>
                <div className="text-sm text-slate-400">
                  <p>{item.participants.length} participant events</p>
                  <p>{item.messages.length} chat messages</p>
                </div>
                <div className="text-sm text-slate-400">
                  <p>Created by {item.createdBy.name}</p>
                  <p>{new Date(item.createdAt).toLocaleString()}</p>
                </div>
                <Link href={`/call/${item.id}`}>
                  <Button variant="outline" className="border-slate-700 text-slate-200 hover:bg-slate-800">Open</Button>
                </Link>
              </div>
              {item.events.length > 0 && (
                <div className="mt-4 rounded-lg border border-slate-800 bg-slate-950 p-3">
                  <p className="mb-2 text-xs font-semibold uppercase text-slate-500">Latest events</p>
                  <div className="space-y-1">
                    {item.events.map((event) => (
                      <p key={event.id} className="text-xs text-slate-400">
                        {new Date(event.createdAt).toLocaleTimeString()} · {event.type} · {event.detail}
                      </p>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
