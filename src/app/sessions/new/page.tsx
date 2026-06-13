import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import NewSessionClient from './NewSessionClient'

export default async function NewSessionPage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')
  return <NewSessionClient />
}
