// Central API client: token storage, auto-refresh, typed helpers.
// Base URL comes from Vite env so it differs per environment. Request paths already
// include the `/api` prefix, so this must be the API *origin* with no trailing `/api`.
// Use `??` (not `||`) so an explicit empty string is honoured: "" means same-origin,
// i.e. requests go to `/api/...` and are served by a reverse proxy (see nginx.conf).
const API_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:5000') as string

const ACCESS_KEY = 'voski_access'
const REFRESH_KEY = 'voski_refresh'

export const tokenStore = {
  get access() {
    return localStorage.getItem(ACCESS_KEY)
  },
  get refresh() {
    return localStorage.getItem(REFRESH_KEY)
  },
  set(access: string, refresh?: string) {
    if (access) localStorage.setItem(ACCESS_KEY, access)
    if (refresh) localStorage.setItem(REFRESH_KEY, refresh)
  },
  clear() {
    localStorage.removeItem(ACCESS_KEY)
    localStorage.removeItem(REFRESH_KEY)
  },
}

export class ApiError extends Error {
  status: number
  fields?: Record<string, string[]>
  constructor(message: string, status: number, fields?: Record<string, string[]>) {
    super(message)
    this.status = status
    this.fields = fields
  }
}

async function refreshAccessToken(): Promise<boolean> {
  const refresh = tokenStore.refresh
  if (!refresh) return false
  try {
    const res = await fetch(`${API_URL}/api/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: refresh }),
    })
    if (!res.ok) return false
    const json = await res.json()
    if (json?.data?.access_token) {
      tokenStore.set(json.data.access_token)
      return true
    }
    return false
  } catch {
    return false
  }
}

interface RequestOptions {
  method?: string
  body?: unknown
  auth?: boolean
  isForm?: boolean
  _retry?: boolean
}

export async function apiRequest<T = any>(
  path: string,
  { method = 'GET', body, auth = false, isForm = false, _retry = false }: RequestOptions = {}
): Promise<T> {
  const headers: Record<string, string> = {}
  if (!isForm) headers['Content-Type'] = 'application/json'
  if (auth && tokenStore.access) headers['Authorization'] = `Bearer ${tokenStore.access}`

  let res: Response
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: isForm ? (body as FormData) : body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError('Cannot reach the server. Please check your connection.', 0)
  }

  // Transparent token refresh on 401, once.
  if (res.status === 401 && auth && !_retry) {
    const refreshed = await refreshAccessToken()
    if (refreshed) {
      return apiRequest<T>(path, { method, body, auth, isForm, _retry: true })
    }
    tokenStore.clear()
  }

  let json: any = null
  try {
    json = await res.json()
  } catch {
    /* empty body */
  }

  if (!res.ok || (json && json.success === false)) {
    throw new ApiError(
      json?.error || `Request failed (${res.status})`,
      res.status,
      json?.fields
    )
  }
  return (json?.data ?? json) as T
}

export { API_URL }
