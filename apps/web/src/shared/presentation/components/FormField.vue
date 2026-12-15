<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import { computed, useId, useSlots } from 'vue'
import { cn } from 'cn'
import { Input } from '@/shared/presentation/components/ui/input'
import { Label } from '@/shared/presentation/components/ui/label'

const props = withDefaults(
  defineProps<{
    label: string
    modelValue: string
    id?: string
    error?: string
    required?: boolean
    optional?: boolean
    type?: string
    inputmode?: string
    placeholder?: string
    autocomplete?: string
    maxlength?: number
    disabled?: boolean
    class?: HTMLAttributes['class']
  }>(),
  {
    type: 'text',
    required: false,
    optional: false,
    disabled: false,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: string]
  blur: []
}>()

const slots = useSlots()
const generatedId = useId()
const fieldId = computed(() => props.id ?? generatedId)
const errorId = computed(() => `${fieldId.value}-error`)
const hasError = computed(() => Boolean(props.error))
const hasTrailing = computed(() => Boolean(slots.trailing))

function onUpdate(value: string | number) {
  emit('update:modelValue', String(value))
}
</script>

<template>
  <div :class="cn('space-y-1.5', props.class)">
    <Label :for="fieldId">
      {{ label }}
      <span v-if="required" class="text-foreground">*</span>
      <span v-else-if="optional" class="font-normal text-muted-foreground">optional</span>
    </Label>

    <div class="relative">
      <Input
        :id="fieldId"
        :model-value="modelValue"
        :type="type"
        :inputmode="inputmode"
        :placeholder="placeholder"
        :autocomplete="autocomplete"
        :maxlength="maxlength"
        :disabled="disabled"
        :aria-invalid="hasError"
        :aria-describedby="hasError ? errorId : undefined"
        :class="hasTrailing ? 'pr-12' : undefined"
        @update:model-value="onUpdate"
        @blur="emit('blur')"
      />
      <div
        v-if="hasTrailing"
        class="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-2.5"
        aria-hidden="true"
      >
        <slot name="trailing" />
      </div>
    </div>

    <p v-if="error" :id="errorId" class="text-xs text-destructive" role="alert">
      {{ error }}
    </p>
  </div>
</template>
