export interface ApiUser {
  id: number
  email: string
  name: string
  roles: string[]
}

interface TokenOut {
  access_token: string
  expires_in: number
  user: ApiUser
}

// Access token lives in memory only; the refresh token is an httpOnly cookie.
let accessToken: string | null = null

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  if (init.body) headers.set('Content-Type', 'application/json')
  if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`)
  const res = await fetch(`/api/v1${path}`, { ...init, headers, credentials: 'include' })
  if (!res.ok) {
    let msg = res.statusText
    try {
      const body = await res.json()
      const d = body?.detail
      msg = typeof d === 'string' ? d : Array.isArray(d) ? d.map((e) => e.msg).join(', ') : msg
    } catch { /* non-JSON error body */ }
    throw new ApiError(res.status, msg)
  }
  return res.status === 204 ? (undefined as T) : ((await res.json()) as T)
}

function take(t: TokenOut): ApiUser {
  accessToken = t.access_token
  return t.user
}

export const api = {
  login: (email: string, password: string) =>
    request<TokenOut>('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }).then(take),
  register: (email: string, name: string, password: string) =>
    request<TokenOut>('/auth/register', { method: 'POST', body: JSON.stringify({ email, name, password }) }).then(take),
  restore: () => request<TokenOut>('/auth/refresh', { method: 'POST' }).then(take),
  logout: async () => {
    try { await request<void>('/auth/logout', { method: 'POST' }) } finally { accessToken = null }
  },
  screenParse: (question: string, sectors: string[]) =>
    request<import('@/lib/screen').ScreenSpec>('/ai/screen/parse', { method: 'POST', body: JSON.stringify({ question, sectors }) }),
  request,
}
