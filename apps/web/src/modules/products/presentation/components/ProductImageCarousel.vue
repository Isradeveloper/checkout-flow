<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { onProductImageError } from '@/shared/utils/image'

const props = defineProps<{
  images: string[]
  alt: string
}>()

const activeIndex = ref(0)

const currentImage = computed(() => props.images[activeIndex.value] ?? props.images[0])
const canNavigate = computed(() => props.images.length > 1)

watch(
  () => props.images,
  () => {
    activeIndex.value = 0
  },
)

function goTo(index: number) {
  if (index < 0 || index >= props.images.length) return
  activeIndex.value = index
}

function previous() {
  goTo((activeIndex.value - 1 + props.images.length) % props.images.length)
}

function next() {
  goTo((activeIndex.value + 1) % props.images.length)
}
</script>

<template>
  <div class="relative overflow-hidden rounded-2xl border border-slate-200 bg-[#e8e5df]">
    <img
      :src="currentImage"
      :alt="`${alt} — image ${activeIndex + 1}`"
      class="aspect-[4/3] w-full object-cover"
      @error="onProductImageError"
    />

    <template v-if="canNavigate">
      <button
        type="button"
        class="absolute left-3 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-lg font-semibold text-slate-800 shadow-sm transition hover:bg-white"
        aria-label="Previous image"
        @click="previous"
      >
        <span aria-hidden="true">‹</span>
      </button>
      <button
        type="button"
        class="absolute right-3 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-lg font-semibold text-slate-800 shadow-sm transition hover:bg-white"
        aria-label="Next image"
        @click="next"
      >
        <span aria-hidden="true">›</span>
      </button>

      <div class="absolute inset-x-0 bottom-3 flex items-center justify-center gap-2">
        <button
          v-for="(image, index) in images"
          :key="`${image}-${index}`"
          type="button"
          class="size-2.5 rounded-full transition"
          :class="index === activeIndex ? 'bg-white' : 'bg-white/45 hover:bg-white/70'"
          :aria-label="`Show image ${index + 1}`"
          :aria-current="index === activeIndex ? 'true' : undefined"
          @click="goTo(index)"
        />
      </div>
    </template>
  </div>
</template>
