<script setup lang="ts">
const quantity = defineModel<number>({ required: true })

const props = withDefaults(
  defineProps<{
    min?: number
    max?: number
    disabled?: boolean
    label?: string
    productName: string
  }>(),
  {
    min: 1,
    max: Number.POSITIVE_INFINITY,
    disabled: false,
    label: 'Quantity',
  },
)

function decrease() {
  quantity.value = Math.max(props.min, quantity.value - 1)
}

function increase() {
  quantity.value = Math.min(props.max, quantity.value + 1)
}
</script>

<template>
  <div class="inline-flex flex-col gap-1.5">
    <span class="text-xs font-semibold tracking-wide text-foreground" aria-hidden="true">
      {{ label }}
    </span>

    <div
      class="flex items-center rounded-xl border border-border bg-card"
      role="group"
      :aria-label="`${label} for ${productName}`"
    >
      <button
        type="button"
        class="grid size-11 place-items-center text-xl font-medium text-foreground transition hover:text-foreground/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:text-muted-foreground/40"
        :disabled="disabled || quantity <= min"
        :aria-label="`Decrease quantity of ${productName}`"
        @click="decrease"
      >
        <span aria-hidden="true">−</span>
      </button>

      <output
        class="grid min-h-11 min-w-12 place-items-center text-center text-lg font-semibold tabular-nums text-foreground"
        aria-live="polite"
        :aria-label="`Current quantity of ${productName}: ${quantity}`"
      >
        {{ quantity }}
      </output>

      <button
        type="button"
        class="grid size-11 place-items-center text-xl font-medium text-foreground transition hover:text-foreground/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:text-muted-foreground/40"
        :disabled="disabled || quantity >= max"
        :aria-label="`Increase quantity of ${productName}`"
        @click="increase"
      >
        <span aria-hidden="true">+</span>
      </button>
    </div>
  </div>
</template>
