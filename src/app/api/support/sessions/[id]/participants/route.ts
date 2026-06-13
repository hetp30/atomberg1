import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { NextResponse } from 'next/server'

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const body = await req.json()
  const role = String(body.role || '').toUpperCase()
  const displayName = String(body.displayName || '').trim() || (role === 'CUSTOMER' ? 'Customer' : 'Agent')
  const token = String(body.inviteToken || '')

  const supportSession = await prisma.supportSession.findUnique({ where: { id: params.id } })
  if (!supportSession) return NextResponse.json({ error: 'Session not found' }, { status: 404 })

  let user: any = null
  if (role === 'AGENT') {
    const session = await getServerSession(authOptions)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    user = session.user as any
    if (user.role !== 'AGENT' && user.role !== 'ADMIN') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  } else if (role === 'CUSTOMER') {
    if (token !== supportSession.inviteToken) return NextResponse.json({ error: 'Invalid invite token' }, { status: 403 })
  } else {
    return NextResponse.json({ error: 'Invalid role' }, { status: 400 })
  }

  const participant = await prisma.supportParticipant.create({
    data: {
      sessionId: params.id,
      role,
      displayName,
      userId: user?.id,
    },
  })

  await prisma.supportEvent.create({
    data: {
      sessionId: params.id,
      actorId: user?.id,
      actorRole: role,
      type: 'PARTICIPANT_JOINED',
      detail: `${displayName} joined as ${role.toLowerCase()}.`,
    },
  })

  return NextResponse.json(participant)
}
