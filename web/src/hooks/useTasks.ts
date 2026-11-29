import { useCallback, useEffect, useRef, useState } from 'react'
import { useAuth } from './useAuth'
import { createTask, deleteTask, fetchTasks, subscribeToTasks, updateTask } from '../lib/tasks'
import { isSessionError, mapSupabaseError } from '../lib/errors'
import type { Task, TaskInput, TaskStatus } from '../types/task'

export type RealtimeStatusValue =
  | 'SUBSCRIBED'
  | 'CHANNEL_ERROR'
  | 'TIMED_OUT'
  | 'CLOSED'
  | 'CONNECTING'

/** Replaces a task by id, or prepends it when it is not in the list yet. */
function mergeTask(previous: Task[], incoming: Task): Task[] {
  const index = previous.findIndex((task) => task.id === incoming.id)
  if (index === -1) return [incoming, ...previous]

  const next = previous.slice()
  next[index] = incoming
  return next
}

export function useTasks() {
  const { user, signOut } = useAuth()
  const userId = user?.id ?? null
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  // The user the last status belongs to, so a new user starts from CONNECTING
  // without the effect having to write state when it mounts.
  const [realtime, setRealtime] = useState<{
    userId: string | null
    status: RealtimeStatusValue
  }>({ userId: null, status: 'CONNECTING' })

  // Guards against an older fetch overwriting a newer one (or a signed-out reset).
  const requestId = useRef(0)

  // Kept in a ref so the callbacks below stay stable when the session changes.
  const signOutRef = useRef(signOut)
  useEffect(() => {
    signOutRef.current = signOut
  }, [signOut])

  /**
   * One place that turns any task failure into friendly text, ending the
   * session when the failure means the token is gone.
   */
  const toFailure = useCallback((err: unknown): Error => {
    const message = err instanceof Error ? err.message : ''
    if (isSessionError(message)) void signOutRef.current()
    return new Error(mapSupabaseError(message))
  }, [])

  const refetch = useCallback(async () => {
    const currentRequest = requestId.current + 1
    requestId.current = currentRequest

    if (!userId) {
      setTasks([])
      setError(null)
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)

    try {
      const rows = await fetchTasks()
      if (requestId.current !== currentRequest) return
      setTasks(rows)
    } catch (err) {
      if (requestId.current !== currentRequest) return
      setError(toFailure(err).message)
    } finally {
      if (requestId.current === currentRequest) setLoading(false)
    }
  }, [userId, toFailure])

  // Loading the list when the signed-in user changes is intentional: this effect
  // synchronises React state with an external system (Supabase), so the state
  // updates inside it are expected and the pattern is kept as-is.
  useEffect(() => {
    void refetch()
  }, [refetch])

  // One channel per signed-in user. Changing user (or logging out) tears down the
  // subscription, so no events leak across accounts.
  useEffect(() => {
    if (!userId) return

    const unsubscribe = subscribeToTasks(userId, {
      onInsert: (task) => {
        setTasks((previous) => mergeTask(previous, task))
      },
      onUpdate: (task) => {
        setTasks((previous) => mergeTask(previous, task))
      },
      onDelete: (id) => {
        setTasks((previous) => previous.filter((task) => task.id !== id))
      },
      onStatus: (status) => {
        setRealtime({ userId, status })
      },
    })

    return unsubscribe
  }, [userId])

  const addTask = useCallback(
    async (input: TaskInput): Promise<Task> => {
      if (!userId) throw new Error('You must be signed in to create a task.')

      let created: Task
      try {
        created = await createTask(userId, input)
      } catch (err) {
        throw toFailure(err)
      }

      setTasks((previous) => [created, ...previous])
      return created
    },
    [userId, toFailure],
  )

  const editTask = useCallback(
    async (id: string, input: TaskInput): Promise<Task> => {
      let updated: Task
      try {
        updated = await updateTask(id, input)
      } catch (err) {
        throw toFailure(err)
      }

      setTasks((previous) => previous.map((task) => (task.id === id ? updated : task)))
      return updated
    },
    [toFailure],
  )

  const removeTask = useCallback(
    async (id: string): Promise<void> => {
      try {
        await deleteTask(id)
      } catch (err) {
        throw toFailure(err)
      }

      setTasks((previous) => previous.filter((task) => task.id !== id))
    },
    [toFailure],
  )

  const changeStatus = useCallback(
    async (id: string, status: TaskStatus): Promise<void> => {
      let updated: Task
      try {
        updated = await updateTask(id, { status })
      } catch (err) {
        throw toFailure(err)
      }

      setTasks((previous) => previous.map((task) => (task.id === id ? updated : task)))
    },
    [toFailure],
  )

  return {
    tasks,
    loading,
    error,
    // Signed out, or a status left over from a previous account: start from scratch.
    realtimeStatus:
      userId && realtime.userId === userId ? realtime.status : 'CONNECTING',
    addTask,
    editTask,
    removeTask,
    changeStatus,
    refetch,
  }
}
