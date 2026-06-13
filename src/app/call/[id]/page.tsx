import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import SupportRoomClient from '@/components/SupportRoomClient'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { notFound, redirect } from 'next/navigation'

export default async function AgentCallPage({ params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')
  const user = session.user as any

  const supportSession = await prisma.supportSession.findUnique({
    where: { id: params.id },
    include: {
      messages: { orderBy: { createdAt: 'asc' } },
      participants: { orderBy: { joinedAt: 'asc' } },
    },
  })
  if (!supportSession) notFound()
  if (user.role !== 'ADMIN' && supportSession.createdById !== user.id) redirect('/dashboard')

  return <SupportRoomClient initialSession={supportSession} role="AGENT" displayName={user.name} />
}
