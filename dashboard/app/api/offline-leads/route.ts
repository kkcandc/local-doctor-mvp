import { NextResponse, type NextRequest } from 'next/server'
import { readSession, SESSION_COOKIE, userPasswordMatches } from '@/lib/auth'
import { isValidDate } from '@/lib/dates'
import { deleteEntry, readOfflineLeads, upsertEntry, validateEntry } from '@/lib/offline'
import { StorageUnavailableError } from '@/lib/storage'

export const dynamic = 'force-dynamic'

type Writer = { ok: false } | { ok: true; user: string | null }

/**
 * Who may write, in order:
 * 1. A personal login (x-entry-user + x-entry-password, checked against DASHBOARD_USERS).
 * 2. The shared offline entry password, when OFFLINE_ENTRY_PASSWORD is set.
 * 3. A signed-in personal session cookie.
 * 4. Any dashboard session, only when OFFLINE_ENTRY_PASSWORD is not set.
 * The public site can never be edited without one of these.
 */
async function writeAllowed(request: NextRequest): Promise<Writer> {
  const username = (request.headers.get('x-entry-user') ?? '').trim()
  const password = request.headers.get('x-entry-password') ?? ''
  if (username) {
    const user = await userPasswordMatches(username, password)
    return user ? { ok: true, user } : { ok: false }
  }
  const required = process.env.OFFLINE_ENTRY_PASSWORD
  if (required && password) return password === required ? { ok: true, user: null } : { ok: false }
  const session = await readSession(request.cookies.get(SESSION_COOKIE)?.value)
  if (session?.user) return { ok: true, user: session.user }
  if (!required && session) return { ok: true, user: null }
  return { ok: false }
}

function today(): string {
  // UTC+14, so "today" is accepted from any time zone.
  return new Date(Date.now() + 14 * 3600_000).toISOString().slice(0, 10)
}

function storageError(err: unknown) {
  const status = err instanceof StorageUnavailableError ? 503 : 500
  return NextResponse.json({ error: err instanceof Error ? err.message : 'Could not save' }, { status })
}

export async function GET() {
  return NextResponse.json(await readOfflineLeads())
}

export async function POST(request: NextRequest) {
  const writer = await writeAllowed(request)
  if (!writer.ok) return NextResponse.json({ error: 'Username or password is incorrect.' }, { status: 403 })
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null
  if (!body) return NextResponse.json({ error: 'Invalid request.' }, { status: 400 })
  const result = validateEntry(
    { date: body.date, phoneLeads: body.phoneLeads, bookedPatients: body.bookedPatients, note: body.note },
    today(),
  )
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 })
  try {
    return NextResponse.json(await upsertEntry({ ...result.entry, ...(writer.user ? { enteredBy: writer.user } : {}) }))
  } catch (err) {
    return storageError(err)
  }
}

export async function DELETE(request: NextRequest) {
  if (!(await writeAllowed(request)).ok) return NextResponse.json({ error: 'Username or password is incorrect.' }, { status: 403 })
  const date = request.nextUrl.searchParams.get('date') ?? ''
  if (!isValidDate(date)) return NextResponse.json({ error: 'Date must be YYYY-MM-DD.' }, { status: 400 })
  try {
    return NextResponse.json(await deleteEntry(date))
  } catch (err) {
    return storageError(err)
  }
}
