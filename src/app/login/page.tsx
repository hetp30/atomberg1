'use client'

import { useState } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'
import { Radio, ShieldCheck, Video } from 'lucide-react'

const DEMO_ACCOUNTS = [
  { role: 'Agent', email: 'agent@test.com' },
  { role: 'Admin', email: 'admin@test.com' },
  { role: 'QA', email: 'qa@test.com' },
]

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('agent@test.com')
  const [password, setPassword] = useState('password123')
  const [loading, setLoading] = useState(false)
  const [seeding, setSeeding] = useState(false)

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    const result = await signIn('credentials', { email, password, redirect: false })
    setLoading(false)
    if (result?.ok) router.push('/dashboard')
    else toast.error('Invalid login. Initialize the demo database first if this is a fresh deploy.')
  }

  const quickLogin = async (demoEmail: string) => {
    setLoading(true)
    const result = await signIn('credentials', { email: demoEmail, password: 'password123', redirect: false })
    setLoading(false)
    if (result?.ok) router.push('/dashboard')
    else toast.error('Initialize the demo database first.')
  }

  const seedDb = async () => {
    setSeeding(true)
    const res = await fetch('/api/seed')
    const data = await res.json()
    setSeeding(false)
    if (data.seeded) toast.success('AtomCare Live demo database is ready.')
    else toast.error(data.error || 'Seeding failed.')
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <div className="grid min-h-screen lg:grid-cols-[1.05fr_0.95fr]">
        <section className="flex flex-col justify-between border-r border-slate-800 bg-slate-950 p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-cyan-400 text-slate-950">
              <Radio size={24} />
            </div>
            <div>
              <p className="font-bold">AtomCare Live</p>
              <p className="text-xs text-slate-400">AtomQuest Hackathon 1.0 Finale</p>
            </div>
          </div>

          <div className="max-w-2xl py-12">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-3 py-1 text-xs font-medium text-cyan-200">
              <ShieldCheck size={14} />
              Server-owned support sessions, browser-first customer access
            </div>
            <h1 className="text-5xl font-bold leading-tight tracking-tight">
              Resolve visual product issues without asking customers to install an app.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-slate-300">
              Agents create secure support rooms, customers join from a protected link, video and chat run in the browser, and every session leaves a reviewable audit trail.
            </p>
            <div className="mt-8 grid gap-3 sm:grid-cols-3">
              {['Invite links', 'Live video room', 'Chat + history'].map((item) => (
                <div key={item} className="rounded-lg border border-slate-800 bg-slate-900 p-4">
                  <Video className="mb-3 text-cyan-300" size={18} />
                  <p className="text-sm font-semibold">{item}</p>
                </div>
              ))}
            </div>
          </div>

          <p className="text-xs text-slate-500">Demo password for all accounts: password123</p>
        </section>

        <section className="flex items-center justify-center p-6">
          <div className="w-full max-w-md rounded-lg border border-slate-800 bg-slate-900 p-7 shadow-2xl">
            <h2 className="text-xl font-semibold">Open command center</h2>
            <p className="mt-1 text-sm text-slate-400">Use agent credentials to create the judge demo session.</p>

            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="bg-slate-950" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="bg-slate-950" required />
              </div>
              <Button type="submit" disabled={loading} className="w-full bg-cyan-400 font-semibold text-slate-950 hover:bg-cyan-300">
                {loading ? 'Signing in...' : 'Sign in'}
              </Button>
            </form>

            <div className="my-6 border-t border-slate-800" />

            <div className="grid grid-cols-3 gap-2">
              {DEMO_ACCOUNTS.map((account) => (
                <button
                  key={account.email}
                  onClick={() => quickLogin(account.email)}
                  disabled={loading}
                  className="rounded-md border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-cyan-400 hover:text-cyan-200"
                >
                  {account.role}
                </button>
              ))}
            </div>

            <button
              onClick={seedDb}
              disabled={seeding}
              className="mt-4 w-full rounded-md border border-slate-700 py-2 text-xs text-slate-400 transition hover:border-slate-500 hover:text-white"
            >
              {seeding ? 'Initializing...' : 'Initialize Demo Database'}
            </button>
          </div>
        </section>
      </div>
    </div>
  )
}
