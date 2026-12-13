<script setup lang="ts">
import { computed, useId } from 'vue'

const props = withDefaults(
  defineProps<{
    title: string
    titleId?: string
    showRequiredHint?: boolean
  }>(),
  {
    showRequiredHint: true,
  },
)

const generatedId = useId()
const headingId = computed(() => props.titleId ?? generatedId)
</script>

<template>
  <section class="space-y-4" :aria-labelledby="headingId">
    <div class="flex items-baseline justify-between gap-3">
      <p
        :id="headingId"
        class="text-[0.7rem] font-semibold tracking-[0.18em] text-muted-foreground uppercase"
      >
        {{ title }}
      </p>
      <p v-if="showRequiredHint" class="text-xs text-muted-foreground">
        Required fields marked <span class="text-foreground">*</span>
      </p>
    </div>

    <div class="space-y-3">
      <slot />
    </div>
  </section>
</template>
