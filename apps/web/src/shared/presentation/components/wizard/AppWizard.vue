<script setup lang="ts">
import { computed, useSlots } from 'vue'
import type { WizardStep } from './types'
import { wizardStepIndex } from './types'

const props = defineProps<{
  steps: WizardStep[]
  step: string
  ariaLabel?: string
}>()

const slots = useSlots()

const currentIndex = computed(() => wizardStepIndex(props.steps, props.step))

const hasStepSlot = computed(() => Boolean(slots[props.step]))

function stepState(index: number): 'complete' | 'current' | 'upcoming' {
  if (index < currentIndex.value) return 'complete'
  if (index === currentIndex.value) return 'current'
  return 'upcoming'
}
</script>

<template>
  <div class="space-y-6">
    <nav :aria-label="ariaLabel ?? 'Wizard steps'" class="flex items-center gap-2">
      <template v-for="(item, index) in steps" :key="item.id">
        <div
          class="flex items-center gap-2"
          :aria-current="stepState(index) === 'current' ? 'step' : undefined"
        >
          <span
            class="flex size-6 items-center justify-center rounded-full text-[0.65rem] font-semibold tracking-wide"
            :class="{
              'bg-foreground text-background': stepState(index) === 'current',
              'bg-foreground/15 text-foreground': stepState(index) === 'complete',
              'bg-muted text-muted-foreground': stepState(index) === 'upcoming',
            }"
          >
            {{ index + 1 }}
          </span>
          <span
            class="text-xs font-medium tracking-wide"
            :class="
              stepState(index) === 'current' ? 'text-foreground' : 'text-muted-foreground'
            "
          >
            {{ item.label }}
          </span>
        </div>
        <div
          v-if="index < steps.length - 1"
          class="h-px flex-1 bg-border"
          aria-hidden="true"
        />
      </template>
    </nav>

    <div>
      <slot v-if="hasStepSlot" :name="step" />
      <slot
        v-else
        :step="step"
        :index="currentIndex"
        :steps="steps"
      />
    </div>
  </div>
</template>
