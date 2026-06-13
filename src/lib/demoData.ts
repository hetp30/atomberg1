import { prisma } from '@/lib/prisma'
import bcrypt from 'bcryptjs'

const DEMO_PASSWORD = 'password123'

const DEMO_USERS = [
  { name: 'Ops Admin', email: 'admin@test.com', role: 'ADMIN', department: 'Support Ops' },
  { name: 'Asha Agent', email: 'agent@test.com', role: 'AGENT', department: 'Customer Support' },
  { name: 'Quality Reviewer', email: 'qa@test.com', role: 'AGENT', department: 'Quality Team' },
]

export function isDemoEmail(email: string) {
  return DEMO_USERS.some((user) => user.email === email.toLowerCase())
}

export async function ensureDemoData() {
  const hashedPassword = await bcrypt.hash(DEMO_PASSWORD, 10)

  const users = await Promise.all(
    DEMO_USERS.map((user) =>
      prisma.user.upsert({
        where: { email: user.email },
        update: {
          name: user.name,
          password: hashedPassword,
          role: user.role,
          department: user.department,
        },
        create: {
          ...user,
          password: hashedPassword,
        },
      })
    )
  )

  const admin = users.find((user) => user.email === 'admin@test.com')!
  const agent = users.find((user) => user.email === 'agent@test.com')!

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

  return {
    users,
    credentials: [
      { role: 'Agent', email: 'agent@test.com', password: DEMO_PASSWORD },
      { role: 'Admin', email: 'admin@test.com', password: DEMO_PASSWORD },
      { role: 'QA Agent', email: 'qa@test.com', password: DEMO_PASSWORD },
    ],
  }
}
