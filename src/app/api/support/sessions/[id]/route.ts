import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { prisma } from '@/lib/prisma'
import { canManageSupport } from '@/lib/support'
import { getServerSession } from 'next-auth'
import { NextResponse } from 'next/server'

export async function GET(_: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const user = session.user as any

  const supportSession = await prisma.supportSession.findUnique({
    where: { id: params.id },
    include: {
      createdBy: { select: { name: true, email: true } },
      participants: { orderBy: { joinedAt: 'asc' } },
      messages: { orderBy: { createdAt: 'asc' } },
      events: { orderBy: { createdAt: 'desc' } },
    },
  })
  if (!supportSession) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  if (user.role !== 'ADMIN' && supportSession.createdById !== user.id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  return NextResponse.json(supportSession)
}

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const user = session.user as any
  if (!canManageSupport(user.role)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const body = await req.json()
  const action = body.action
  const existing = await prisma.supportSession.findUnique({ where: { id: params.id } })
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  if (user.role !== 'ADMIN' && existing.createdById !== user.id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  let data: any = {}
  let type = 'SESSION_UPDATED'
  let detail = `${user.name} updated the session.`

  if (action === 'start') {
    data = { status: 'LIVE', startedAt: existing.startedAt || new Date() }
    type = 'SESSION_STARTED'
    detail = `${user.name} started the call.`
  } else if (action === 'end') {
    data = { status: 'ENDED', endedAt: new Date(), recordingState: existing.recordingState === 'RECORDING' ? 'PROCESSING' : existing.recordingState }
    type = 'SESSION_ENDED'
    detail = `${user.name} ended the call and closed active connections.`
  } else if (action === 'recording') {
    const next = body.recordingState || 'RECORDING'
    data = { recordingState: next }
    type = 'RECORDING_STATUS'
    detail = `Recording status changed to ${next}.`
  } else {
    return NextResponse.json({ error: 'Unsupported action' }, { status: 400 })
  }

  const updated = await prisma.supportSession.update({
    where: { id: params.id },
    data: {
      ...data,
      events: { create: { actorId: user.id, actorRole: user.role, type, detail } },
    },
  })

  return NextResponse.json(updated)
}
