<script setup lang="ts">
import { computed } from 'vue'
import type { WizardStep } from './types'
import { isFirstWizardStep, isLastWizardStep } from './types'
import { Button } from '@/shared/presentation/components/ui/button'

const props = withDefaults(
  defineProps<{
    steps: WizardStep[]
    step: string
    canAdvance?: boolean
    canFinish?: boolean
    /** Disables the Close/Back button (e.g. while an async action is running). */
    cancelDisabled?: boolean
    nextLabel?: string
    backLabel?: string
    finishLabel?: string
    cancelLabel?: string
  }>(),
  {
    canAdvance: true,
    canFinish: true,
    cancelDisabled: false,
    nextLabel: 'Next',
    backLabel: 'Back',
    finishLabel: 'Finish',
    cancelLabel: 'Cancel',
  },
)

const emit = defineEmits<{
  next: []
  back: []
  finish: []
  cancel: []
}>()

const isFirst = computed(() => isFirstWizardStep(props.steps, props.step))
const isLast = computed(() => isLastWizardStep(props.steps, props.step))
</script>

<template>
  <div class="flex w-full items-center justify-between gap-3">
    <Button
      v-if="isFirst"
      type="button"
      variant="outline"
      :disabled="cancelDisabled"
      @click="emit('cancel')"
    >
      {{ cancelLabel }}
    </Button>
    <Button
      v-else
      type="button"
      variant="outline"
      :disabled="cancelDisabled"
      @click="emit('back')"
    >
      {{ backLabel }}
    </Button>

    <Button
      v-if="!isLast"
      type="button"
      :disabled="!canAdvance"
      @click="emit('next')"
    >
      {{ nextLabel }}
    </Button>
    <Button
      v-else
      type="button"
      :disabled="!canFinish"
      @click="emit('finish')"
    >
      {{ finishLabel }}
    </Button>
  </div>
</template>
