#!/usr/bin/env node
/**
 * Row Level Security check for the `tasks` table.
 *
 *   node --env-file=.env scripts/rls-test.mjs
 *
 * Creates two throwaway users, proves they cannot see or touch each other's
 * tasks, and proves a signed-out client cannot read or write anything.
 *
 * Notes:
 * - These users are NOT deleted (the anon key cannot delete auth users), so
 *   `rls-a-<timestamp>@<domain>` / `rls-b-<timestamp>@<domain>` stay in
 *   Authentication -> Users. Remove them there if you like.
 * - Hosted Supabase refuses example/test domains and domains without MX
 *   records (`email_address_invalid`). The default domain is a real one; set
 *   RLS_TEST_EMAIL_DOMAIN to use your own.
 * - Email confirmation must be OFF in the Supabase project, otherwise sign-up
 *   returns no session and this script cannot run.
 * - Passwords, session tokens and keys are never printed.
 */

import { createClient } from '@supabase/supabase-js'

const url = process.env.VITE_SUPABASE_URL
const anonKey = process.env.VITE_SUPABASE_ANON_KEY

if (!url || !anonKey) {
  console.error(
    'Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY.\n' +
      'Fill in web/.env and run: node --env-file=.env scripts/rls-test.mjs',
  )
  process.exit(1)
}

const PASSWORD = 'rls-test-Password-123!'
const DOMAIN = process.env.RLS_TEST_EMAIL_DOMAIN ?? 'gmail.com'
const stamp = Date.now()
const emailA = `rls-a-${stamp}@${DOMAIN}`
const emailB = `rls-b-${stamp}@${DOMAIN}`

/** A fresh client that keeps nothing in memory between runs. */
function makeClient() {
  return createClient(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  })
}

/** Signs up a test user and returns a signed-in client plus its user id. */
async function createTestUser(email) {
  const client = makeClient()

  const { data: signUpData, error: signUpError } = await client.auth.signUp({
    email,
    password: PASSWORD,
  })
  if (signUpError) {
    throw new Error(`Could not create ${email}: ${signUpError.message}`)
  }

  let userId = signUpData.user?.id ?? null

  if (!signUpData.session) {
    const { data: signInData, error: signInError } =
      await client.auth.signInWithPassword({ email, password: PASSWORD })
    if (signInError) {
      throw new Error(
        `Could not sign in ${email}: ${signInError.message}\n` +
          'Is email confirmation turned off in Supabase Authentication -> Providers -> Email?',
      )
    }
    userId = signInData.user?.id ?? userId
  }

  if (!userId) throw new Error(`No user id returned for ${email}.`)
  return { client, userId }
}

const results = []

function record(name, ok, detail) {
  results.push({ name, ok, detail })
}

/** Runs one check, turning a thrown error into a FAIL instead of a crash. */
async function check(name, fn) {
  try {
    const detail = await fn()
    record(name, true, detail ?? '')
  } catch (err) {
    record(name, false, err instanceof Error ? err.message : String(err))
  }
}

function assert(condition, message) {
  if (!condition) throw new Error(message)
}

let userA
let userB

try {
  userA = await createTestUser(emailA)
  userB = await createTestUser(emailB)
} catch (err) {
  console.error(
    `\nCould not set up the test users, so no checks were run.\n\n  ${
      err instanceof Error ? err.message : String(err)
    }\n\n` +
      'The script needs two signed-in clients. Turn off "Confirm email" in\n' +
      'Supabase Authentication -> Sign In / Providers -> Email, then run it again.\n',
  )
  process.exit(1)
}

const anon = makeClient()

const title = `RLS check ${stamp}`
let taskAId = null

await check('User A can create a task they own', async () => {
  const { data, error } = await userA.client
    .from('tasks')
    .insert({ user_id: userA.userId, title, description: 'created by rls-test' })
    .select()
    .single()

  assert(!error, `insert failed: ${error?.message}`)
  assert(data?.user_id === userA.userId, 'created row belongs to the wrong user')
  taskAId = data.id
  return 'insert returned the new row'
})

await check('User A can read their own task', async () => {
  assert(taskAId, 'no task was created in the previous check')
  const { data, error } = await userA.client.from('tasks').select('id').eq('id', taskAId)
  assert(!error, `select failed: ${error?.message}`)
  assert(data?.length === 1, `expected 1 row, got ${data?.length ?? 0}`)
  return '1 row visible'
})

await check("User B cannot see User A's task", async () => {
  const { data, error } = await userB.client.from('tasks').select('id, user_id')
  assert(!error, `select failed: ${error?.message}`)
  const leaked = (data ?? []).some((row) => row.id === taskAId)
  assert(!leaked, "B's query returned A's task")
  assert(
    (data ?? []).every((row) => row.user_id === userB.userId),
    "B's query returned a row owned by someone else",
  )
  return `${data?.length ?? 0} row(s), none belonging to A`
})

await check("User B cannot update User A's task", async () => {
  const { data, error } = await userB.client
    .from('tasks')
    .update({ title: 'hijacked' })
    .eq('id', taskAId)
    .select()

  assert(!error, `update failed outright: ${error?.message}`)
  assert((data ?? []).length === 0, `B updated ${data.length} row(s) of A's`)

  const { data: after, error: afterError } = await userA.client
    .from('tasks')
    .select('title')
    .eq('id', taskAId)
    .single()

  assert(!afterError, `read-back failed: ${afterError?.message}`)
  assert(after?.title === title, 'the title changed, so the update was not blocked')
  return '0 rows affected, title unchanged'
})

await check("User B cannot delete User A's task", async () => {
  const { data, error } = await userB.client
    .from('tasks')
    .delete()
    .eq('id', taskAId)
    .select()

  assert(!error, `delete failed outright: ${error?.message}`)
  assert((data ?? []).length === 0, `B deleted ${data.length} row(s) of A's`)

  const { data: still, error: stillError } = await userA.client
    .from('tasks')
    .select('id')
    .eq('id', taskAId)

  assert(!stillError, `read-back failed: ${stillError?.message}`)
  assert(still?.length === 1, 'the task is gone, so the delete was not blocked')
  return '0 rows affected, task still present'
})

await check('A signed-out client cannot read or write tasks', async () => {
  const { data, error } = await anon.from('tasks').select('id')
  assert(!error, `anonymous select failed: ${error?.message}`)
  assert((data ?? []).length === 0, `anonymous client read ${data.length} row(s)`)

  const { error: insertError } = await anon
    .from('tasks')
    .insert({ user_id: userA.userId, title: 'anonymous insert' })
    .select()

  assert(insertError, 'an anonymous insert was accepted')
  return 'select returned 0 rows, insert rejected'
})

// Clean up the rows this run created. Delete is safe to repeat: RLS hides any
// row that does not belong to the caller.
async function cleanUp() {
  for (const user of [userA, userB]) {
    try {
      await user.client.from('tasks').delete().eq('user_id', user.userId)
    } catch {
      // Best effort: a leftover row is harmless and still private.
    }
    try {
      await user.client.auth.signOut()
    } catch {
      // Nothing to do.
    }
  }
}

await cleanUp()

const failed = results.filter((result) => !result.ok)
const width = Math.max(...results.map((result) => result.name.length), 10)

console.log('\nRLS checks\n')
for (const result of results) {
  const label = result.ok ? 'PASS' : 'FAIL'
  console.log(`  [${label}] ${result.name.padEnd(width)}  ${result.detail}`)
}

console.log(
  `\n${results.length - failed.length} passed, ${failed.length} failed, ${results.length} total.`,
)
console.log(
  '\nTest accounts created (still present in Authentication -> Users):\n' +
    `  ${emailA}\n  ${emailB}\n` +
    'They cannot be removed with the anon key; delete them in the dashboard if you like.\n',
)

process.exit(failed.length === 0 ? 0 : 1)
