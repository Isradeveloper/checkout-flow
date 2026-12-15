<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import { computed, useId } from 'vue'
import { CheckIcon, ChevronsUpDownIcon } from '@lucide/vue'
import { cn } from 'cn'
import { Button } from '@/shared/presentation/components/ui/button'
import {
  Combobox,
  ComboboxAnchor,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxInput,
  ComboboxItem,
  ComboboxItemIndicator,
  ComboboxList,
  ComboboxTrigger,
  ComboboxViewport,
} from '@/shared/presentation/components/ui/combobox'
import { Label } from '@/shared/presentation/components/ui/label'

export type FormSelectOption = {
  value: string
  label: string
}

const props = withDefaults(
  defineProps<{
    label: string
    modelValue: string
    options: readonly FormSelectOption[]
    id?: string
    error?: string
    required?: boolean
    optional?: boolean
    placeholder?: string
    searchPlaceholder?: string
    disabled?: boolean
    class?: HTMLAttributes['class']
  }>(),
  {
    required: false,
    optional: false,
    disabled: false,
    placeholder: 'Select…',
    searchPlaceholder: 'Search…',
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: string]
  blur: []
}>()

const generatedId = useId()
const fieldId = computed(() => props.id ?? generatedId)
const errorId = computed(() => `${fieldId.value}-error`)
const hasError = computed(() => Boolean(props.error))

const selectedOption = computed<FormSelectOption | undefined>({
  get() {
    if (!props.modelValue) return undefined
    return props.options.find((option) => option.value === props.modelValue)
  },
  set(option) {
    emit('update:modelValue', option?.value ?? '')
  },
})

const displayLabel = computed(
  () => selectedOption.value?.label ?? props.placeholder,
)

function onOpenChange(open: boolean) {
  if (!open) emit('blur')
}
</script>

<template>
  <div :class="cn('space-y-1.5', props.class)">
    <Label :for="fieldId">
      {{ label }}
      <span v-if="required" class="text-foreground">*</span>
      <span v-else-if="optional" class="font-normal text-muted-foreground">optional</span>
    </Label>

    <Combobox
      v-model="selectedOption"
      by="value"
      :disabled="disabled"
      @update:open="onOpenChange"
    >
      <ComboboxAnchor as-child>
        <ComboboxTrigger as-child>
          <Button
            :id="fieldId"
            type="button"
            variant="outline"
            role="combobox"
            :disabled="disabled"
            :aria-invalid="hasError"
            :aria-describedby="hasError ? errorId : undefined"
            :class="cn(
              'border-input bg-transparent h-8 w-full min-w-0 justify-between px-2.5 font-normal shadow-none',
              'hover:bg-transparent focus:bg-transparent focus-visible:bg-transparent active:bg-transparent',
              'aria-expanded:bg-transparent dark:bg-transparent dark:hover:bg-transparent dark:aria-expanded:bg-transparent',
              !selectedOption && 'text-muted-foreground',
              hasError && 'aria-invalid:border-destructive aria-invalid:ring-destructive/20',
            )"
          >
            <span class="truncate">{{ displayLabel }}</span>
            <ChevronsUpDownIcon class="size-4 shrink-0 opacity-50" />
          </Button>
        </ComboboxTrigger>
      </ComboboxAnchor>

      <ComboboxList align="start" class="w-(--reka-combobox-trigger-width)">
        <ComboboxInput :placeholder="searchPlaceholder" />
        <ComboboxEmpty>No results found.</ComboboxEmpty>
        <ComboboxViewport>
          <ComboboxGroup>
            <ComboboxItem
              v-for="option in options"
              :key="option.value"
              :value="option"
              :text-value="option.label"
            >
              <span class="truncate">{{ option.label }}</span>
              <ComboboxItemIndicator>
                <CheckIcon class="size-4" />
              </ComboboxItemIndicator>
            </ComboboxItem>
          </ComboboxGroup>
        </ComboboxViewport>
      </ComboboxList>
    </Combobox>

    <p v-if="error" :id="errorId" class="text-xs text-destructive" role="alert">
      {{ error }}
    </p>
  </div>
</template>
