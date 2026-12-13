<script setup lang="ts">
defineProps<{
  title: string
}>()

defineEmits<{
  change: []
}>()
</script>

<template>
  <article class="rounded-2xl border border-white/15 bg-white/10 p-5 sm:p-6">
    <div class="flex items-start justify-between gap-4">
      <p class="text-xs font-semibold tracking-[0.18em] text-white/70">{{ title }}</p>
      <button
        type="button"
        class="shrink-0 text-sm font-semibold text-white underline-offset-4 transition hover:underline"
        @click="$emit('change')"
      >
        Change
      </button>
    </div>
    <div class="mt-5">
      <slot />
    </div>
  </article>
</template>
