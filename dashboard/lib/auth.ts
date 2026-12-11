/*
  Session cookie. Two kinds:
  - Shared password: "v1.<expiresAtSeconds>.<signature>".
  - Personal login: "v2.<expiresAtSeconds>.<username>.<signature>". Users live in
    DASHBOARD_USERS as JSON: {"eric": {"salt": "...", "sha256": "<hex of sha256(salt + ':' + password)>"}}.
    The user's hash is mixed into the key, so changing their password signs them out.
  The signature is HMAC-SHA256 over everything before it. The key mixes
  SESSION_SECRET (optional) with DASHBOARD_PASSWORD, so changing the password
  signs everyone out. Web Crypto only, so this runs in the proxy and in routes.
*/

export const SESSION_COOKIE = 'ldd_session'
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30

const encoder = new TextEncoder()

export interface AuthEnv {
  DASHBOARD_PASSWORD?: string
  SESSION_SECRET?: string
  DASHBOARD_USERS?: string
}

function authEnv(env?: AuthEnv): AuthEnv {
  return (
    env ?? {
      DASHBOARD_PASSWORD: process.env.DASHBOARD_PASSWORD,
      SESSION_SECRET: process.env.SESSION_SECRET,
      DASHBOARD_USERS: process.env.DASHBOARD_USERS,
    }
  )
}

export interface UserRecord {
  salt: string
  sha256: string
}

const USERNAME_RE = /^[a-z0-9_-]{1,32}$/

export function normalizeUsername(raw: unknown): string {
  return typeof raw === 'string' ? raw.trim().toLowerCase() : ''
}

/** Parses DASHBOARD_USERS. Bad JSON or bad records are ignored, never thrown. */
export function parseUsers(raw: string | undefined): Record<string, UserRecord> {
  if (!raw) return {}
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return {}
  }
  if (!data || typeof data !== 'object') return {}
  const out: Record<string, UserRecord> = {}
  for (const [name, rec] of Object.entries(data as Record<string, unknown>)) {
    const user = normalizeUsername(name)
    const r = rec as Partial<UserRecord> | null
    if (!USERNAME_RE.test(user) || !r || typeof r.salt !== 'string' || typeof r.sha256 !== 'string') continue
    out[user] = { salt: r.salt, sha256: r.sha256.toLowerCase() }
  }
  return out
}

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(value))
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

export async function hashUserPassword(salt: string, password: string): Promise<string> {
  return sha256Hex(`${salt}:${password}`)
}

export function isAuthConfigured(env?: AuthEnv): boolean {
  return Boolean(authEnv(env).DASHBOARD_PASSWORD)
}

function toBase64Url(bytes: ArrayBuffer): string {
  let bin = ''
  for (const b of new Uint8Array(bytes)) bin += String.fromCharCode(b)
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

async function hmac(keyMaterial: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(keyMaterial),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  return toBase64Url(await crypto.subtle.sign('HMAC', key, encoder.encode(message)))
}

function keyMaterial(env: AuthEnv): string {
  return `ldd-session|${env.SESSION_SECRET ?? ''}|${env.DASHBOARD_PASSWORD ?? ''}`
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

/** Compares HMACs of both values so the check does not leak the password length or prefix. */
export async function passwordMatches(candidate: string, env?: AuthEnv): Promise<boolean> {
  const e = authEnv(env)
  if (!e.DASHBOARD_PASSWORD) return false
  const [a, b] = await Promise.all([
    hmac(keyMaterial(e), `pw|${candidate}`),
    hmac(keyMaterial(e), `pw|${e.DASHBOARD_PASSWORD}`),
  ])
  return timingSafeEqual(a, b)
}

/** Returns the username when the personal login is right, otherwise null. */
export async function userPasswordMatches(username: unknown, password: string, env?: AuthEnv): Promise<string | null> {
  const e = authEnv(env)
  const user = normalizeUsername(username)
  const rec = parseUsers(e.DASHBOARD_USERS)[user]
  // Hash even for unknown users so timing does not reveal which usernames exist.
  const got = await hashUserPassword(rec?.salt ?? 'no-such-user', password)
  if (!rec || !password) return null
  return timingSafeEqual(got, rec.sha256) ? user : null
}

function userKeyMaterial(e: AuthEnv, user: string): string | null {
  const rec = parseUsers(e.DASHBOARD_USERS)[user]
  return rec ? `${keyMaterial(e)}|user|${user}|${rec.sha256}` : null
}

/** Without a user it is the shared-password session; with one it is that user's personal session. */
export async function createSessionToken(env?: AuthEnv, nowMs = Date.now(), user?: string): Promise<string> {
  const e = authEnv(env)
  if (!e.DASHBOARD_PASSWORD) throw new Error('DASHBOARD_PASSWORD is not set')
  const exp = Math.floor(nowMs / 1000) + SESSION_TTL_SECONDS
  if (user) {
    const km = userKeyMaterial(e, user)
    if (!km) throw new Error(`Unknown dashboard user: ${user}`)
    const payload = `v2.${exp}.${user}`
    return `${payload}.${await hmac(km, payload)}`
  }
  const payload = `v1.${exp}`
  return `${payload}.${await hmac(keyMaterial(e), payload)}`
}

export type Session = { user: string | null }

/** null when the token is missing, forged or expired. user is null for the shared password. */
export async function readSession(token: string | undefined, env?: AuthEnv, nowMs = Date.now()): Promise<Session | null> {
  const e = authEnv(env)
  if (!token || !e.DASHBOARD_PASSWORD) return null
  const parts = token.split('.')
  const exp = Number(parts[1])
  if (!Number.isFinite(exp) || exp * 1000 <= nowMs) return null
  if (parts.length === 3 && parts[0] === 'v1') {
    const expected = await hmac(keyMaterial(e), `${parts[0]}.${parts[1]}`)
    return timingSafeEqual(parts[2], expected) ? { user: null } : null
  }
  if (parts.length === 4 && parts[0] === 'v2') {
    const km = userKeyMaterial(e, parts[2])
    if (!km) return null
    const expected = await hmac(km, `${parts[0]}.${parts[1]}.${parts[2]}`)
    return timingSafeEqual(parts[3], expected) ? { user: parts[2] } : null
  }
  return null
}

export async function verifySessionToken(token: string | undefined, env?: AuthEnv, nowMs = Date.now()): Promise<boolean> {
  return (await readSession(token, env, nowMs)) !== null
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  }
}

/** Only same-site relative paths are allowed as a post-login redirect. */
export function safeNextPath(next: string | null | undefined): string {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return '/'
  return next
}
