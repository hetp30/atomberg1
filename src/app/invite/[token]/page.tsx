import SupportRoomClient from '@/components/SupportRoomClient'
import { prisma } from '@/lib/prisma'
import { notFound } from 'next/navigation'

export default async function CustomerInvitePage({ params }: { params: { token: string } }) {
  const supportSession = await prisma.supportSession.findUnique({
    where: { inviteToken: params.token },
    include: {
      messages: { orderBy: { createdAt: 'asc' } },
      participants: { orderBy: { joinedAt: 'asc' } },
    },
  })
  if (!supportSession) notFound()

  return (
    <main className="min-h-screen bg-slate-950 p-4 text-white md:p-8">
      <div className="mx-auto max-w-7xl">
        <SupportRoomClient
          initialSession={supportSession}
          role="CUSTOMER"
          inviteToken={params.token}
          displayName={supportSession.customerName}
        />
      </div>
    </main>
  )
}
