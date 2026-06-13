import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { prisma } from '@/lib/prisma'
import { canManageSupport, makeInviteToken } from '@/lib/support'
import { getServerSession } from 'next-auth'
import { NextResponse } from 'next/server'

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const user = session.user as any
  const sessions = await prisma.supportSession.findMany({
    where: user.role === 'ADMIN' ? {} : { createdById: user.id },
    include: {
      createdBy: { select: { name: true, email: true } },
      participants: { orderBy: { joinedAt: 'desc' } },
      messages: { orderBy: { createdAt: 'desc' }, take: 1 },
      events: { orderBy: { createdAt: 'desc' }, take: 1 },
    },
    orderBy: { updatedAt: 'desc' },
  })

  return NextResponse.json(sessions)
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const user = session.user as any
  if (!canManageSupport(user.role)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const body = await req.json()
  const title = String(body.title || '').trim()
  const customerName = String(body.customerName || '').trim()
  const product = String(body.product || '').trim()
  const issueSummary = String(body.issueSummary || '').trim()

  if (!title || !customerName || !product || !issueSummary) {
    return NextResponse.json({ error: 'Title, customer name, product, and issue summary are required.' }, { status: 400 })
  }

  const created = await prisma.supportSession.create({
    data: {
      title,
      customerName,
      customerPhone: String(body.customerPhone || '').trim() || null,
      product,
      issueSummary,
      inviteToken: makeInviteToken(),
      createdById: user.id,
      events: {
        create: {
          actorId: user.id,
          actorRole: user.role,
          type: 'SESSION_CREATED',
          detail: `${user.name} created the support session.`,
        },
      },
    },
  })

  return NextResponse.json(created)
}
