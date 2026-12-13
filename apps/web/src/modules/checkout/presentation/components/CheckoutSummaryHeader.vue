<script setup lang="ts">
defineEmits<{
  close: []
}>()
</script>

<template>
  <div class="mb-8 flex items-end justify-between gap-4">
    <div>
      <p class="text-xs font-semibold tracking-[0.2em] text-white/70">ORDER SUMMARY</p>
      <h2 class="mt-2 text-3xl font-semibold tracking-[-0.03em] text-white sm:text-4xl">
        Review and pay
      </h2>
    </div>
    <button
      type="button"
      class="rounded-full border border-white/35 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/10"
      aria-label="Close summary"
      @click="$emit('close')"
    >
      Close
    </button>
  </div>
</template>
