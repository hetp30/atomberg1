import { ensureDemoData } from '@/lib/demoData'
import { NextResponse } from 'next/server'

export async function GET() {
  try {
    const demo = await ensureDemoData()

    return NextResponse.json({
      message: 'AtomCare Live demo database is ready.',
      seeded: true,
      credentials: demo.credentials,
    })
  } catch (error: any) {
    console.error(error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
