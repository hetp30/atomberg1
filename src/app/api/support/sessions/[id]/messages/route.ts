import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { NextResponse } from 'next/server'

async function authorize(sessionId: string, role: string, inviteToken?: string) {
  const supportSession = await prisma.supportSession.findUnique({ where: { id: sessionId } })
  if (!supportSession) return { error: NextResponse.json({ error: 'Session not found' }, { status: 404 }) }

  if (role === 'CUSTOMER') {
    if (inviteToken !== supportSession.inviteToken) return { error: NextResponse.json({ error: 'Invalid invite token' }, { status: 403 }) }
    return { supportSession, user: null }
  }

  const session = await getServerSession(authOptions)
  if (!session) return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) }
  const user = session.user as any
  if (user.role !== 'AGENT' && user.role !== 'ADMIN') return { error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) }
  if (user.role !== 'ADMIN' && supportSession.createdById !== user.id) return { error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) }

  return { supportSession, user }
}

export async function GET(req: Request, { params }: { params: { id: string } }) {
  const url = new URL(req.url)
  const role = String(url.searchParams.get('role') || 'AGENT').toUpperCase()
  const inviteToken = url.searchParams.get('inviteToken') || undefined
  const auth = await authorize(params.id, role, inviteToken)
  if (auth.error) return auth.error

  const messages = await prisma.supportMessage.findMany({
    where: { sessionId: params.id },
    orderBy: { createdAt: 'asc' },
  })
  return NextResponse.json(messages)
}

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const body = await req.json()
  const senderRole = String(body.senderRole || 'AGENT').toUpperCase()
  const auth = await authorize(params.id, senderRole, body.inviteToken)
  if (auth.error) return auth.error

  const messageBody = String(body.body || '').trim()
  if (!messageBody) return NextResponse.json({ error: 'Message cannot be empty.' }, { status: 400 })

  const message = await prisma.supportMessage.create({
    data: {
      sessionId: params.id,
      senderId: auth.user?.id,
      senderRole,
      senderName: auth.user?.name || String(body.senderName || 'Customer').slice(0, 60),
      body: messageBody.slice(0, 1200),
      attachmentName: body.attachmentName || null,
      attachmentType: body.attachmentType || null,
    },
  })

  return NextResponse.json(message)
}
