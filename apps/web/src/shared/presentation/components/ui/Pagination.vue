<script setup lang="ts">
import { defineProps, defineEmits, computed } from 'vue'

interface Props {
  currentPage: number
  totalPages: number
  totalItems: number
  pageSize: number
}

const props = defineProps<Props>()

const emit = defineEmits<{
  (e: 'change-page', page: number): void
}>()

const visiblePages = computed(() => {
  const total = props.totalPages
  if (total <= 5) {
    return Array.from({ length: total }, (_, i) => i + 1)
  }

  const current = props.currentPage
  const pages: (number | string)[] = []

  if (current <= 3) {
    pages.push(1, 2, 3, 4, '...', total)
  } else if (current >= total - 2) {
    pages.push(1, '...', total - 3, total - 2, total - 1, total)
  } else {
    pages.push(1, '...', current - 1, current, current + 1, '...', total)
  }

  return pages
})

function changePage(page: number | string) {
  if (typeof page === 'number' && page !== props.currentPage) {
    emit('change-page', page)
  }
}
</script>

<template>
  <div class="flex items-center justify-center gap-1 py-4">
    <button
      v-for="(page, index) in visiblePages"
      :key="index"
      type="button"
      class="inline-flex h-8 w-8 items-center justify-center rounded-md text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 disabled:opacity-50"
      :class="[
        page === '...' ? 'cursor-default' : 'hover:bg-slate-100',
        page === currentPage ? 'bg-primary text-primary-foreground' : 'text-slate-600'
      ]"
      :disabled="page === '...' || page === currentPage"
      @click="changePage(page)"
    >
      {{ page }}
    </button>
  </div>
</template>
