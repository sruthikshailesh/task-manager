import type { TaskInput } from '../types/task'

/**
 * Pure validation for the task form, so the rules can be tested without React.
 * Messages are the exact strings the form has always shown.
 */

export type TaskInputErrors = {
  title?: string
  description?: string
}

export function validateTaskInput(
  input: Pick<TaskInput, 'title' | 'description'>,
): TaskInputErrors {
  const errors: TaskInputErrors = {}
  const title = input.title.trim()
  const description = input.description.trim()

  if (!title) {
    errors.title = 'Title is required.'
  } else if (title.length > 200) {
    errors.title = 'Title must be 200 characters or fewer.'
  }

  if (description.length > 2000) {
    errors.description = 'Description must be 2000 characters or fewer.'
  }

  return errors
}
