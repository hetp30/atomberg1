import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { NextResponse } from 'next/server'

async function checkAccess(sessionId: string, role: string, inviteToken?: string) {
  const supportSession = await prisma.supportSession.findUnique({ where: { id: sessionId } })
  if (!supportSession) return { error: NextResponse.json({ error: 'Session not found' }, { status: 404 }) }
  if (role === 'CUSTOMER') {
    if (inviteToken !== supportSession.inviteToken) return { error: NextResponse.json({ error: 'Invalid invite token' }, { status: 403 }) }
    return { supportSession }
  }
  const session = await getServerSession(authOptions)
  if (!session) return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) }
  const user = session.user as any
  if (user.role !== 'AGENT' && user.role !== 'ADMIN') return { error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) }
  if (user.role !== 'ADMIN' && supportSession.createdById !== user.id) return { error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) }
  return { supportSession }
}

export async function GET(req: Request, { params }: { params: { id: string } }) {
  const url = new URL(req.url)
  const role = String(url.searchParams.get('role') || '').toUpperCase()
  const inviteToken = url.searchParams.get('inviteToken') || undefined
  const auth = await checkAccess(params.id, role, inviteToken)
  if (auth.error) return auth.error

  const signals = await prisma.supportSignal.findMany({
    where: { sessionId: params.id, toRole: role, consumed: false },
    orderBy: { createdAt: 'asc' },
    take: 50,
  })
  if (signals.length) {
    await prisma.supportSignal.updateMany({
      where: { id: { in: signals.map((s) => s.id) } },
      data: { consumed: true },
    })
  }
  return NextResponse.json(signals)
}

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const body = await req.json()
  const fromRole = String(body.fromRole || '').toUpperCase()
  const toRole = String(body.toRole || '').toUpperCase()
  const type = String(body.type || '')
  const auth = await checkAccess(params.id, fromRole, body.inviteToken)
  if (auth.error) return auth.error
  if (!['AGENT', 'CUSTOMER'].includes(fromRole) || !['AGENT', 'CUSTOMER'].includes(toRole)) {
    return NextResponse.json({ error: 'Invalid signal roles' }, { status: 400 })
  }
  if (!['offer', 'answer', 'candidate', 'reset'].includes(type)) {
    return NextResponse.json({ error: 'Invalid signal type' }, { status: 400 })
  }

  const signal = await prisma.supportSignal.create({
    data: {
      sessionId: params.id,
      fromRole,
      toRole,
      type,
      payload: JSON.stringify(body.payload || {}),
    },
  })
  return NextResponse.json(signal)
}
