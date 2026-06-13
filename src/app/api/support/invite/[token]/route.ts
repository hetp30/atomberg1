import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'

export async function GET(_: Request, { params }: { params: { token: string } }) {
  const session = await prisma.supportSession.findUnique({
    where: { inviteToken: params.token },
    include: {
      createdBy: { select: { name: true } },
      participants: { orderBy: { joinedAt: 'asc' } },
      messages: { orderBy: { createdAt: 'asc' } },
    },
  })

  if (!session) return NextResponse.json({ error: 'Invalid or expired invite.' }, { status: 404 })
  return NextResponse.json(session)
}
