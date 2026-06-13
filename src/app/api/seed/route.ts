import { prisma } from '@/lib/prisma'
import bcrypt from 'bcryptjs'
import { NextResponse } from 'next/server'

export async function GET() {
  try {
    const hashedPassword = await bcrypt.hash('password123', 10)

    const admin = await prisma.user.upsert({
      where: { email: 'admin@test.com' },
      update: { role: 'ADMIN', department: 'Support Ops' },
      create: {
        name: 'Ops Admin',
        email: 'admin@test.com',
        password: hashedPassword,
        role: 'ADMIN',
        department: 'Support Ops',
      },
    })

    const agent = await prisma.user.upsert({
      where: { email: 'agent@test.com' },
      update: { role: 'AGENT', department: 'Customer Support' },
      create: {
        name: 'Asha Agent',
        email: 'agent@test.com',
        password: hashedPassword,
        role: 'AGENT',
        department: 'Customer Support',
      },
    })

    await prisma.user.upsert({
      where: { email: 'qa@test.com' },
      update: { role: 'AGENT', department: 'Quality Team' },
      create: {
        name: 'Quality Reviewer',
        email: 'qa@test.com',
        password: hashedPassword,
        role: 'AGENT',
        department: 'Quality Team',
      },
    })

    const existing = await prisma.supportSession.findFirst({
      where: { title: 'Mixer grinder motor noise diagnosis' },
    })

    if (!existing) {
      const sample = await prisma.supportSession.create({
        data: {
          title: 'Mixer grinder motor noise diagnosis',
          customerName: 'Rahul Sharma',
          customerPhone: '+91 98765 43210',
          product: 'Atomberg Mixer Grinder',
          issueSummary: 'Customer reports unusual motor noise after recent installation.',
          inviteToken: `acl-demo-${Date.now().toString(36)}`,
          status: 'WAITING',
          createdById: agent.id,
        },
      })

      await prisma.supportEvent.create({
        data: {
          sessionId: sample.id,
          actorId: admin.id,
          actorRole: 'ADMIN',
          type: 'DEMO_SEEDED',
          detail: 'Sample support session created for judge walkthrough.',
        },
      })
    }

    return NextResponse.json({
      message: 'AtomCare Live demo database is ready.',
      seeded: true,
      credentials: [
        { role: 'Agent', email: 'agent@test.com', password: 'password123' },
        { role: 'Admin', email: 'admin@test.com', password: 'password123' },
        { role: 'QA Agent', email: 'qa@test.com', password: 'password123' },
      ],
    })
  } catch (error: any) {
    console.error(error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
