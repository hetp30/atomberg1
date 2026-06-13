'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { toast } from 'sonner'
import { Copy, Mic, MicOff, PhoneOff, Radio, Send, Video, VideoOff } from 'lucide-react'

type Role = 'AGENT' | 'CUSTOMER'

const rtcConfig: RTCConfiguration = {
  iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
}

export default function SupportRoomClient({
  initialSession,
  role,
  inviteToken,
  displayName,
}: {
  initialSession: any
  role: Role
  inviteToken?: string
  displayName: string
}) {
  const router = useRouter()
  const [session, setSession] = useState(initialSession)
  const [messages, setMessages] = useState<any[]>(initialSession.messages || [])
  const [message, setMessage] = useState('')
  const [micOn, setMicOn] = useState(true)
  const [cameraOn, setCameraOn] = useState(true)
  const [mediaReady, setMediaReady] = useState(false)
  const [remoteReady, setRemoteReady] = useState(false)
  const [connected, setConnected] = useState(false)
  const [recordingUrl, setRecordingUrl] = useState<string | null>(null)
  const [mediaError, setMediaError] = useState('')
  const localVideo = useRef<HTMLVideoElement | null>(null)
  const remoteVideo = useRef<HTMLVideoElement | null>(null)
  const localStream = useRef<MediaStream | null>(null)
  const peer = useRef<RTCPeerConnection | null>(null)
  const recorder = useRef<MediaRecorder | null>(null)
  const chunks = useRef<BlobPart[]>([])
  const offered = useRef(false)
  const joined = useRef(false)

  const otherRole = role === 'AGENT' ? 'CUSTOMER' : 'AGENT'

  const authQuery = role === 'CUSTOMER' ? `role=CUSTOMER&inviteToken=${inviteToken}` : 'role=AGENT'

  const sendSignal = async (type: string, payload: any) => {
    await fetch(`/api/support/sessions/${session.id}/signals`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fromRole: role, toRole: otherRole, type, payload, inviteToken }),
    })
  }

  const ensurePeer = () => {
    if (peer.current) return peer.current
    const pc = new RTCPeerConnection(rtcConfig)
    peer.current = pc

    localStream.current?.getTracks().forEach((track) => pc.addTrack(track, localStream.current!))

    pc.ontrack = (event) => {
      const [stream] = event.streams
      if (remoteVideo.current && stream) {
        remoteVideo.current.srcObject = stream
        setRemoteReady(true)
      }
    }
    pc.onicecandidate = (event) => {
      if (event.candidate) sendSignal('candidate', event.candidate.toJSON()).catch(() => undefined)
    }
    pc.onconnectionstatechange = () => {
      setConnected(pc.connectionState === 'connected')
    }
    return pc
  }

  const startMedia = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true })
      localStream.current = stream
      if (localVideo.current) localVideo.current.srcObject = stream
      setMediaReady(true)
      setMediaError('')
      ensurePeer()
    } catch {
      setMediaError('Camera or microphone permission was blocked. Chat still works; allow permissions and refresh to test video.')
      setMediaReady(false)
    }
  }

  useEffect(() => {
    startMedia()
    return () => {
      localStream.current?.getTracks().forEach((track) => track.stop())
      peer.current?.close()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (joined.current) return
    joined.current = true
    fetch(`/api/support/sessions/${session.id}/participants`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role, displayName, inviteToken }),
    }).catch(() => undefined)
  }, [displayName, inviteToken, role, session.id])

  useEffect(() => {
    if (!mediaReady || role !== 'AGENT' || offered.current) return
    offered.current = true
    const run = async () => {
      await fetch(`/api/support/sessions/${session.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'start' }),
      })
      const pc = ensurePeer()
      const offer = await pc.createOffer()
      await pc.setLocalDescription(offer)
      await sendSignal('offer', offer)
    }
    run().catch(() => toast.error('Could not start video negotiation'))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mediaReady, role, session.id])

  useEffect(() => {
    const poll = setInterval(async () => {
      const [msgRes, sigRes] = await Promise.all([
        fetch(`/api/support/sessions/${session.id}/messages?${authQuery}`),
        fetch(`/api/support/sessions/${session.id}/signals?${authQuery}`),
      ])
      if (msgRes.ok) setMessages(await msgRes.json())
      if (sigRes.ok) {
        const signals = await sigRes.json()
        for (const signal of signals) {
          const payload = JSON.parse(signal.payload)
          const pc = ensurePeer()
          if (signal.type === 'offer' && role === 'CUSTOMER') {
            await pc.setRemoteDescription(new RTCSessionDescription(payload))
            const answer = await pc.createAnswer()
            await pc.setLocalDescription(answer)
            await sendSignal('answer', answer)
          }
          if (signal.type === 'answer' && role === 'AGENT' && !pc.currentRemoteDescription) {
            await pc.setRemoteDescription(new RTCSessionDescription(payload))
          }
          if (signal.type === 'candidate') {
            try {
              await pc.addIceCandidate(new RTCIceCandidate(payload))
            } catch {
              // Candidates can race remote descriptions during polling; the next candidate usually succeeds.
            }
          }
        }
      }
    }, 1800)
    return () => clearInterval(poll)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authQuery, role, session.id])

  useEffect(() => {
    const poll = setInterval(async () => {
      const res = role === 'CUSTOMER'
        ? await fetch(`/api/support/invite/${inviteToken}`)
        : await fetch(`/api/support/sessions/${session.id}`)
      if (res.ok) setSession(await res.json())
    }, 3500)
    return () => clearInterval(poll)
  }, [inviteToken, role, session.id])

  const toggleMic = () => {
    localStream.current?.getAudioTracks().forEach((track) => {
      track.enabled = !micOn
    })
    setMicOn(!micOn)
  }

  const toggleCamera = () => {
    localStream.current?.getVideoTracks().forEach((track) => {
      track.enabled = !cameraOn
    })
    setCameraOn(!cameraOn)
  }

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!message.trim()) return
    const res = await fetch(`/api/support/sessions/${session.id}/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ body: message, senderRole: role, senderName: displayName, inviteToken }),
    })
    if (res.ok) {
      setMessage('')
      setMessages([...(messages || []), await res.json()])
    } else {
      toast.error('Message was not sent')
    }
  }

  const copyInvite = async () => {
    await navigator.clipboard.writeText(`${window.location.origin}/invite/${session.inviteToken}`)
    toast.success('Invite link copied')
  }

  const toggleRecording = async () => {
    if (role !== 'AGENT') return
    if (recorder.current?.state === 'recording') {
      recorder.current.stop()
      recorder.current = null
      const res = await fetch(`/api/support/sessions/${session.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'recording', recordingState: 'PROCESSING' }),
      })
      if (res.ok) setSession(await res.json())
      setTimeout(async () => {
        const ready = await fetch(`/api/support/sessions/${session.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'recording', recordingState: 'READY' }),
        })
        if (ready.ok) setSession(await ready.json())
      }, 1500)
      return
    }

    if (!localStream.current) return toast.error('Start camera/mic before recording')
    chunks.current = []
    recorder.current = new MediaRecorder(localStream.current)
    recorder.current.ondataavailable = (event) => chunks.current.push(event.data)
    recorder.current.onstop = () => {
      const blob = new Blob(chunks.current, { type: 'video/webm' })
      setRecordingUrl(URL.createObjectURL(blob))
    }
    recorder.current.start()
    const res = await fetch(`/api/support/sessions/${session.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'recording', recordingState: 'RECORDING' }),
    })
    if (res.ok) setSession(await res.json())
  }

  const endSession = async () => {
    if (role !== 'AGENT') return router.push('/login')
    const res = await fetch(`/api/support/sessions/${session.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'end' }),
    })
    if (res.ok) {
      setSession(await res.json())
      peer.current?.close()
      toast.success('Session ended')
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
        <div>
          <div className="mb-2 flex flex-wrap gap-2">
            <Badge className={session.status === 'LIVE' ? 'bg-emerald-600' : session.status === 'ENDED' ? 'bg-slate-700' : 'bg-amber-600'}>{session.status}</Badge>
            <Badge className="bg-cyan-900 text-cyan-100">{role}</Badge>
            <Badge className="bg-slate-800 text-slate-200">{connected ? 'Peer connected' : remoteReady ? 'Remote media seen' : 'Waiting for peer'}</Badge>
          </div>
          <h1 className="text-2xl font-bold text-white">{session.title}</h1>
          <p className="mt-1 text-sm text-slate-400">
            {session.customerName} · {session.product} · {session.issueSummary}
          </p>
        </div>
        {role === 'AGENT' && (
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={copyInvite} className="border-slate-700 text-slate-200 hover:bg-slate-900">
              <Copy size={15} className="mr-2" />
              Copy invite
            </Button>
            <Button variant="outline" onClick={toggleRecording} className="border-slate-700 text-slate-200 hover:bg-slate-900">
              <Radio size={15} className="mr-2" />
              {session.recordingState === 'RECORDING' ? 'Stop recording' : `Recording: ${session.recordingState}`}
            </Button>
          </div>
        )}
      </div>

      {mediaError && <div className="rounded-lg border border-amber-800 bg-amber-950/50 p-3 text-sm text-amber-200">{mediaError}</div>}

      <div className="grid gap-5 xl:grid-cols-[1fr_380px]">
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="overflow-hidden border-slate-800 bg-slate-900">
            <CardHeader className="pb-3"><CardTitle className="text-sm text-slate-300">You</CardTitle></CardHeader>
            <CardContent>
              <div className="aspect-video overflow-hidden rounded-lg bg-slate-950">
                <video ref={localVideo} autoPlay muted playsInline className="h-full w-full object-cover" />
              </div>
            </CardContent>
          </Card>
          <Card className="overflow-hidden border-slate-800 bg-slate-900">
            <CardHeader className="pb-3"><CardTitle className="text-sm text-slate-300">Remote participant</CardTitle></CardHeader>
            <CardContent>
              <div className="relative aspect-video overflow-hidden rounded-lg bg-slate-950">
                <video ref={remoteVideo} autoPlay playsInline className="h-full w-full object-cover" />
                {!remoteReady && (
                  <div className="absolute inset-0 flex items-center justify-center text-sm text-slate-500">
                    Open the invite in another browser/tab to connect
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <div className="md:col-span-2 flex flex-wrap items-center justify-center gap-3 rounded-lg border border-slate-800 bg-slate-900 p-4">
            <Button onClick={toggleMic} variant="outline" className="border-slate-700 text-slate-200 hover:bg-slate-800">
              {micOn ? <Mic size={17} /> : <MicOff size={17} />}
            </Button>
            <Button onClick={toggleCamera} variant="outline" className="border-slate-700 text-slate-200 hover:bg-slate-800">
              {cameraOn ? <Video size={17} /> : <VideoOff size={17} />}
            </Button>
            <Button onClick={endSession} className="bg-red-600 hover:bg-red-700">
              <PhoneOff size={17} className="mr-2" />
              {role === 'AGENT' ? 'End session' : 'Leave'}
            </Button>
            {recordingUrl && (
              <a href={recordingUrl} download="atomcare-local-recording.webm" className="text-sm font-medium text-cyan-300 hover:text-cyan-200">
                Download local recording
              </a>
            )}
          </div>
        </div>

        <Card className="border-slate-800 bg-slate-900">
          <CardHeader>
            <CardTitle className="text-base text-white">In-call chat</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="mb-4 h-[390px] space-y-3 overflow-y-auto rounded-lg border border-slate-800 bg-slate-950 p-3">
              {messages.length === 0 && <p className="text-sm text-slate-500">No messages yet.</p>}
              {messages.map((msg) => (
                <div key={msg.id} className="rounded-md bg-slate-900 p-3">
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-cyan-300">{msg.senderName}</span>
                    <span className="text-[11px] text-slate-500">{new Date(msg.createdAt).toLocaleTimeString()}</span>
                  </div>
                  <p className="text-sm text-slate-200">{msg.body}</p>
                </div>
              ))}
            </div>
            <form onSubmit={sendMessage} className="flex gap-2">
              <Input value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Type guidance or notes..." className="bg-slate-950" />
              <Button className="bg-cyan-400 text-slate-950 hover:bg-cyan-300">
                <Send size={16} />
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
