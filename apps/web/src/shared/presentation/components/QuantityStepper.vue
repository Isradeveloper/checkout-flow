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
    <span class="text-xs font-semibold tracking-wide text-slate-700" aria-hidden="true">
      {{ label }}
    </span>

    <div
      class="flex items-center rounded-xl border border-slate-300 bg-white"
      role="group"
      :aria-label="`${label} for ${productName}`"
    >
      <button
        type="button"
        class="grid size-11 place-items-center text-xl font-medium text-slate-700 transition hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:text-slate-300"
        :disabled="disabled || quantity <= min"
        :aria-label="`Decrease quantity of ${productName}`"
        @click="decrease"
      >
        <span aria-hidden="true">−</span>
      </button>

      <output
        class="grid min-h-11 min-w-12 place-items-center text-center text-lg font-semibold tabular-nums text-slate-950"
        aria-live="polite"
        :aria-label="`Current quantity of ${productName}: ${quantity}`"
      >
        {{ quantity }}
      </output>

      <button
        type="button"
        class="grid size-11 place-items-center text-xl font-medium text-slate-700 transition hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:text-slate-300"
        :disabled="disabled || quantity >= max"
        :aria-label="`Increase quantity of ${productName}`"
        @click="increase"
      >
        <span aria-hidden="true">+</span>
      </button>
    </div>
  </div>
</template>
