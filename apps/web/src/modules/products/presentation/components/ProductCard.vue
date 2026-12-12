<script setup lang="ts">
import { ref } from 'vue'
import type { Product } from '../../domain/product'
import QuantityStepper from '@/shared/presentation/components/QuantityStepper.vue'
import { formatCOP } from '@/shared/utils/currency'
import { onProductImageError } from '@/shared/utils/image'

const props = defineProps<{
  product: Product
  tone?: string
}>()

const emit = defineEmits<{
  addToCart: [{ product: Product; quantity: number }]
}>()

const quantity = ref(1)
</script>

<template>
  <article
    class="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-900/5"
  >
    <div class="relative aspect-[4/3] shrink-0 overflow-hidden" :class="tone ?? 'bg-[#e8e5df]'">
      <img
        :src="product.primaryImageUrl"
        :alt="product.name"
        class="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]"
        loading="lazy"
        @error="onProductImageError"
      />
      <span
        class="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1.5 text-[10px] font-semibold tracking-[0.16em] text-slate-600 backdrop-blur"
      >
        {{ product.sku }}
      </span>
      <span
        v-if="!product.isAvailable"
        class="absolute right-4 top-4 rounded-full bg-slate-900/85 px-3 py-1.5 text-[10px] font-semibold tracking-wide text-white"
      >
        SOLD OUT
      </span>
    </div>

    <div class="flex flex-1 flex-col p-5 sm:p-6">
      <div class="flex items-start justify-between gap-3">
        <div class="min-w-0">
          <h2 class="line-clamp-2 text-lg font-semibold tracking-tight">{{ product.name }}</h2>
          <p class="mt-1 line-clamp-2 text-sm leading-relaxed text-slate-500">
            {{ product.description }}
          </p>
        </div>
        <p class="shrink-0 text-sm font-semibold text-slate-900">{{ formatCOP(product.price) }}</p>
      </div>

      <div class="mt-auto border-t border-slate-100 pt-4">
        <div class="flex items-end justify-between gap-3">
          <div
            class="flex items-center gap-2 pb-2 text-xs"
            :class="product.isAvailable ? 'text-slate-500' : 'text-rose-600'"
          >
            <span
              class="size-2 rounded-full"
              :class="product.isAvailable ? 'bg-emerald-500' : 'bg-rose-500'"
            />
            <span>{{ product.isAvailable ? `${product.stock} in stock` : 'Out of stock' }}</span>
          </div>

          <QuantityStepper
            v-model="quantity"
            :max="product.stock"
            :disabled="!product.isAvailable"
            :product-name="product.name"
          />
        </div>

        <div class="mt-4 flex flex-col gap-2">
          <button
            type="button"
            :disabled="!product.isAvailable"
            class="flex min-h-11 w-full items-center justify-center rounded-xl bg-indigo-600 px-3 text-sm font-semibold text-white transition hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            @click="emit('addToCart', { product: props.product, quantity })"
          >
            {{ product.isAvailable ? 'Add to bag' : 'Sold out' }}
          </button>
          <RouterLink
            :to="{ name: 'product-detail', params: { uid: product.uid } }"
            class="flex min-h-11 w-full items-center justify-center rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
          >
            View details
          </RouterLink>
        </div>
      </div>
    </div>
  </article>
</template>
