import { ref } from 'vue'
import { describe, expect, it } from 'vitest'
import { useTouchedFields } from './use-touched-fields'

describe('useTouchedFields', () => {
  it('hides errors until the field is touched', () => {
    const errors = ref<Partial<Record<string, string>>>({ name: 'Required' })
    const { fieldError } = useTouchedFields(errors)
    expect(fieldError('name')).toBeUndefined()
  })

  it('shows the error after markTouched', () => {
    const errors = ref<Partial<Record<string, string>>>({ name: 'Required' })
    const { touched, markTouched, fieldError } = useTouchedFields(errors)
    markTouched('name')
    expect(touched.value.name).toBe(true)
    expect(fieldError('name')).toBe('Required')
  })

  it('returns undefined for untouched fields even with other errors', () => {
    const errors = ref<Partial<Record<string, string>>>({ email: 'Invalid' })
    const { markTouched, fieldError } = useTouchedFields(errors)
    markTouched('name')
    expect(fieldError('email')).toBeUndefined()
    expect(fieldError('name')).toBeUndefined()
  })

  it('reacts to later error changes once touched', () => {
    const errors = ref<Partial<Record<string, string>>>({})
    const { markTouched, fieldError } = useTouchedFields(errors)
    markTouched('name')
    errors.value = { name: 'Required' }
    expect(fieldError('name')).toBe('Required')
  })
})
