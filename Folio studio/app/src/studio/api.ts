import type { Design } from '../document'

export type Session = { accountId: string, workspaceId: string, csrf: string, local: boolean, signIn?:'folio', agentConnections?:boolean, limits: { projects: number, pages: number } }
export type Summary = { projectId: string, revisionId: string, updatedAt: number, title: string }
export type Project = Omit<Summary, 'title'> & { document: Design, digest: string }
export class Failure extends Error {
  constructor(public status: number, message: string, public requestId?: string, public retryAfter?: number, public code?: string) {
    super(message)
  }
}

export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch('/api/' + path, { ...init, cache: 'no-store', redirect: 'manual' })
  const id = response.headers.get('x-request-id') ?? undefined
  const type = response.headers.get('content-type')
  if (response.type === 'opaqueredirect' || type?.includes('text/html') || response.status === 401)
    throw new Failure(401, 'Sign in again to open your designs.', id)
  if (response.status === 403) throw new Failure(403, 'Access denied. Check your invitation.', id)
  if (!type?.includes('application/json')) throw new Failure(503, 'Unexpected response. Try again.', id)
  const data = await response.json() as {error?:{code?:string,message?:string}}
  if (!response.ok) throw new Failure(response.status, data?.error?.message || 'Try again shortly.', id, Number(response.headers.get('retry-after')), data?.error?.code)
  return data as T
}
export function write<T>(path: string, session: Session, body: unknown, method = 'POST') {
  return request<T>(path, {
    method, headers: { 'Content-Type': 'application/json', 'X-Folio-CSRF': session.csrf },
    body: JSON.stringify(body)
  })
}
export const sessionInfo = () => request<Session>('session')
export const sameOwner = (a: Session, b: Session) => a.accountId === b.accountId && a.workspaceId === b.workspaceId
