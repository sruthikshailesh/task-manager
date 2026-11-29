/**
 * Turns Supabase/database error text into something safe to show a person.
 * Raw error objects (status codes, request details) never reach the UI.
 */

export const SESSION_ENDED_MESSAGE = 'Your session has ended. Please log in again.'

const SESSION_PATTERNS: RegExp[] = [
  /jwt expired/i,
  /invalid jwt/i,
  /jwt.*malformed/i,
  /token has expired/i,
  /not authenticated/i,
  /auth session missing/i,
  /invalid refresh token/i,
  /refresh token not found/i,
  /session_not_found/i,
  /pgrst301/i,
  /\b401\b/,
]

const FRIENDLY_MESSAGES: Array<[RegExp, string]> = [
  [
    /failed to fetch|networkerror|network request failed|load failed|fetch failed/i,
    'Could not reach the server. Check your connection and try again.',
  ],
  [/duplicate key|23505/i, 'That item already exists.'],
  [/row-level security|permission denied|42501/i, 'You do not have permission to do that.'],
  [/timed out|timeout/i, 'The request timed out. Please try again.'],
]

/** True when the failure means the session is gone, so the user must sign in again. */
export function isSessionError(message: string): boolean {
  if (!message) return false
  if (message === SESSION_ENDED_MESSAGE) return true
  return SESSION_PATTERNS.some((pattern) => pattern.test(message))
}

/** Friendly text for known failures; the original message otherwise. */
export function mapSupabaseError(message: string): string {
  const text = message?.trim() ?? ''
  if (!text) return 'Something went wrong. Please try again.'
  if (isSessionError(text)) return SESSION_ENDED_MESSAGE

  for (const [pattern, friendly] of FRIENDLY_MESSAGES) {
    if (pattern.test(text)) return friendly
  }

  return text
}
