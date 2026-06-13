'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'sonner'
import { ArrowLeft, Video } from 'lucide-react'
import Link from 'next/link'

export default function NewSessionClient() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({
    title: 'Smart fan installation video check',
    customerName: 'Demo Customer',
    customerPhone: '+91 90000 00000',
    product: 'Atomberg Renesa Smart Fan',
    issueSummary: 'Customer needs visual guidance to verify wiring, mounting, and remote pairing after installation.',
  })

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    const res = await fetch('/api/support/sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })
    const data = await res.json()
    setLoading(false)
    if (!res.ok) return toast.error(data.error || 'Could not create session')
    toast.success('Support session created')
    router.push(`/call/${data.id}`)
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white">
        <ArrowLeft size={16} />
        Back to command center
      </Link>
      <Card className="border-slate-800 bg-slate-900">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-white">
            <Video className="text-cyan-300" size={20} />
            Create video support session
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="space-y-5">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label>Session title</Label>
                <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Fan installation verification" className="bg-slate-950" required />
              </div>
              <div className="space-y-2">
                <Label>Product</Label>
                <Input value={form.product} onChange={(e) => setForm({ ...form, product: e.target.value })} placeholder="Atomberg Renesa fan" className="bg-slate-950" required />
              </div>
              <div className="space-y-2">
                <Label>Customer name</Label>
                <Input value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} placeholder="Customer name" className="bg-slate-950" required />
              </div>
              <div className="space-y-2">
                <Label>Customer phone</Label>
                <Input value={form.customerPhone} onChange={(e) => setForm({ ...form, customerPhone: e.target.value })} placeholder="+91..." className="bg-slate-950" />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Issue summary</Label>
              <Textarea
                value={form.issueSummary}
                onChange={(e) => setForm({ ...form, issueSummary: e.target.value })}
                placeholder="What does the customer need help with?"
                className="min-h-28 bg-slate-950"
                required
              />
            </div>
            <Button disabled={loading} className="bg-cyan-400 font-semibold text-slate-950 hover:bg-cyan-300">
              {loading ? 'Creating...' : 'Create and open room'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
