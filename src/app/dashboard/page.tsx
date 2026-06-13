import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import DashboardClient from './DashboardClient'

export default async function DashboardPage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const user = session.user as any
  const where = user.role === 'ADMIN' ? {} : { createdById: user.id }

  const [sessions, liveCount, endedCount, waitingCount] = await Promise.all([
    prisma.supportSession.findMany({
      where,
      include: {
        createdBy: { select: { name: true } },
        participants: true,
        messages: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
      orderBy: { updatedAt: 'desc' },
      take: 6,
    }),
    prisma.supportSession.count({ where: { ...where, status: 'LIVE' } }),
    prisma.supportSession.count({ where: { ...where, status: 'ENDED' } }),
    prisma.supportSession.count({ where: { ...where, status: 'WAITING' } }),
  ])

  return <DashboardClient user={user} sessions={sessions} stats={{ liveCount, endedCount, waitingCount }} />
}
