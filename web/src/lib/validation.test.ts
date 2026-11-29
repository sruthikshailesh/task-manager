import { describe, expect, it } from 'vitest'
import { validateTaskInput } from './validation'

describe('validateTaskInput', () => {
  it('rejects an empty title after trimming', () => {
    expect(validateTaskInput({ title: '   ', description: '' }).title).toBe(
      'Title is required.',
    )
  })

  it('rejects a title longer than 200 characters', () => {
    const result = validateTaskInput({ title: 'a'.repeat(201), description: '' })
    expect(result.title).toBe('Title must be 200 characters or fewer.')
  })

  it('accepts a title of exactly 200 characters', () => {
    const result = validateTaskInput({ title: 'a'.repeat(200), description: '' })
    expect(result.title).toBeUndefined()
  })

  it('rejects a description longer than 2000 characters', () => {
    const result = validateTaskInput({ title: 'Valid', description: 'a'.repeat(2001) })
    expect(result.description).toBe('Description must be 2000 characters or fewer.')
  })

  it('passes a valid task', () => {
    expect(validateTaskInput({ title: 'Write report', description: 'Q4 numbers' })).toEqual({})
  })
})
