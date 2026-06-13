export function makeInviteToken() {
  const random = Math.random().toString(36).slice(2, 10)
  return `acl-${Date.now().toString(36)}-${random}`
}

export function canManageSupport(role?: string) {
  return role === 'AGENT' || role === 'ADMIN'
}

export function statusLabel(status: string) {
  if (status === 'LIVE') return 'Live'
  if (status === 'ENDED') return 'Ended'
  return 'Waiting'
}
