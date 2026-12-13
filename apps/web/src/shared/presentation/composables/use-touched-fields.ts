import { ref, type Ref } from 'vue'

export function useTouchedFields<TField extends string>(
  errors: Ref<Partial<Record<TField, string>>>,
) {
  const touched = ref<Partial<Record<TField, boolean>>>({}) as Ref<
    Partial<Record<TField, boolean>>
  >

  function markTouched(field: TField) {
    touched.value = { ...touched.value, [field]: true }
  }

  function fieldError(field: TField): string | undefined {
    if (!touched.value[field]) return undefined
    return errors.value[field]
  }

  return {
    touched,
    markTouched,
    fieldError,
  }
}
