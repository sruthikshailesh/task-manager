import { supabase } from './supabaseClient'
import { mapSupabaseError } from './errors'
import type { Task, TaskInput, TaskRealtimeHandlers } from '../types/task'

/**
 * The only module that talks to Supabase about tasks.
 * RLS limits every query to the signed-in user, so no user_id filter is needed
 * for reads. Only plain error messages move up to the UI, never raw error objects.
 */

const TABLE = 'tasks'

/** Normalises user input before it reaches the database. */
function toRow(input: TaskInput) {
  return {
    title: input.title.trim(),
    description: input.description.trim(),
    status: input.status,
    priority: input.priority,
    due_date: input.due_date === '' ? null : input.due_date,
  }
}

/** Builds an update payload from whichever fields were provided. */
function toPartialRow(updates: Partial<TaskInput>) {
  const row: Record<string, string | null> = {}

  if (updates.title !== undefined) row.title = updates.title.trim()
  if (updates.description !== undefined) row.description = updates.description.trim()
  if (updates.status !== undefined) row.status = updates.status
  if (updates.priority !== undefined) row.priority = updates.priority
  if (updates.due_date !== undefined) {
    row.due_date = updates.due_date === '' ? null : updates.due_date
  }

  return row
}

export async function fetchTasks(): Promise<Task[]> {
  const { data, error } = await supabase
    .from(TABLE)
    .select('*')
    .order('created_at', { ascending: false })

  if (error) throw new Error(mapSupabaseError(error.message))

  return (data ?? []) as Task[]
}

export async function createTask(userId: string, input: TaskInput): Promise<Task> {
  const { data, error } = await supabase
    .from(TABLE)
    .insert({ ...toRow(input), user_id: userId })
    .select()
    .single()

  if (error) throw new Error(mapSupabaseError(error.message))

  return data as Task
}

export async function updateTask(id: string, updates: Partial<TaskInput>): Promise<Task> {
  const { data, error } = await supabase
    .from(TABLE)
    .update(toPartialRow(updates))
    .eq('id', id)
    .select()
    .single()

  if (error) throw new Error(mapSupabaseError(error.message))

  return data as Task
}

export async function deleteTask(id: string): Promise<void> {
  const { error } = await supabase.from(TABLE).delete().eq('id', id)

  if (error) throw new Error(mapSupabaseError(error.message))
}

/**
 * Streams this user's task changes over Supabase Realtime.
 *
 * RLS is the security boundary (each user only receives their own rows); the
 * user_id filter below just reduces traffic. Returns a cleanup function that
 * removes the channel, so logging out closes the socket subscription.
 */
export function subscribeToTasks(
  userId: string,
  handlers: TaskRealtimeHandlers,
): () => void {
  const channel = supabase
    .channel(`tasks-${userId}`)
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: TABLE, filter: `user_id=eq.${userId}` },
      (payload) => {
        handlers.onInsert(payload.new as unknown as Task)
      },
    )
    .on(
      'postgres_changes',
      { event: 'UPDATE', schema: 'public', table: TABLE, filter: `user_id=eq.${userId}` },
      (payload) => {
        handlers.onUpdate(payload.new as unknown as Task)
      },
    )
    .on(
      'postgres_changes',
      { event: 'DELETE', schema: 'public', table: TABLE, filter: `user_id=eq.${userId}` },
      (payload) => {
        // Realtime only sends the primary key in `old` by default.
        const deletedId = (payload.old as { id?: string } | null)?.id
        if (deletedId) handlers.onDelete(deletedId)
      },
    )
    .subscribe((status) => {
      if (
        status === 'SUBSCRIBED' ||
        status === 'CHANNEL_ERROR' ||
        status === 'TIMED_OUT' ||
        status === 'CLOSED'
      ) {
        handlers.onStatus?.(status)
      }
    })

  return () => {
    void supabase.removeChannel(channel)
  }
}
