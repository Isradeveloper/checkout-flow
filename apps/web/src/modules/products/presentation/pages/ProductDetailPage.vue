<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useStore } from 'vuex'
import type { Product } from '../../domain/product'
import ProductImageCarousel from '../components/ProductImageCarousel.vue'
import QuantityStepper from '@/shared/presentation/components/QuantityStepper.vue'
import { Button } from '@/shared/presentation/components/ui/button'
import { formatCOP } from '@/shared/utils/currency'

const route = useRoute()
const store = useStore()
const quantity = ref(1)

const product = computed(() => store.state.products.current as Product | null)
const loading = computed(() => store.state.products.loading as boolean)
const error = computed(() => store.state.products.error as string | null)
const uid = computed(() => String(route.params.uid))

function loadProduct() {
  void store.dispatch('products/loadByUid', uid.value)
  quantity.value = 1
}

onMounted(loadProduct)
watch(uid, loadProduct)

function onAddToCart() {
  if (!product.value) return
  store.dispatch('cart/addProduct', { product: product.value, quantity: quantity.value })
}
</script>

<template>
  <main class="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-14">
    <RouterLink
      to="/#shop"
      class="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-slate-900"
    >
      <span aria-hidden="true">←</span>
      Back to shop
    </RouterLink>

    <div v-if="loading" class="mt-10 grid gap-8 lg:grid-cols-2">
      <div class="aspect-[4/3] animate-pulse rounded-2xl bg-slate-200" />
      <div class="space-y-4">
        <div class="h-8 w-2/3 animate-pulse rounded bg-slate-200" />
        <div class="h-24 animate-pulse rounded bg-slate-200" />
        <div class="h-11 w-40 animate-pulse rounded bg-slate-200" />
      </div>
    </div>

    <div
      v-else-if="error"
      class="mt-10 rounded-2xl border border-rose-200 bg-rose-50 px-6 py-8 text-sm text-rose-700"
      role="alert"
    >
      <p class="font-semibold">We couldn't load this product.</p>
      <p class="mt-1">{{ error }}</p>
      <button
        type="button"
        class="mt-4 rounded-xl bg-rose-700 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-800"
        @click="loadProduct()"
      >
        Try again
      </button>
    </div>

    <div v-else-if="product" class="mt-10 grid items-start gap-8 lg:grid-cols-2 lg:gap-12">
      <ProductImageCarousel :images="product.imageUrls" :alt="product.name" />

      <div>
        <p
          class="inline-block bg-primary px-2 py-0.5 text-[10px] font-semibold tracking-[0.2em] text-primary-foreground"
        >
          {{ product.sku }}
        </p>
        <h1 class="mt-3 text-3xl font-medium tracking-[-0.04em] sm:text-4xl">{{ product.name }}</h1>
        <p class="mt-4 text-lg font-semibold text-foreground">{{ formatCOP(product.price) }}</p>
        <p class="mt-5 text-sm leading-relaxed text-muted-foreground sm:text-base">
          {{ product.description }}
        </p>

        <div
          class="mt-8 flex items-center gap-2 text-sm"
          :class="product.isAvailable ? 'text-muted-foreground' : 'text-destructive'"
        >
          <span
            class="size-2 rounded-full"
            :class="product.isAvailable ? 'bg-primary' : 'bg-destructive'"
          />
          <span>{{ product.isAvailable ? `${product.stock} in stock` : 'Out of stock' }}</span>
        </div>

        <div class="mt-8 flex flex-col gap-4 sm:flex-row sm:items-end">
          <QuantityStepper
            v-model="quantity"
            :max="product.stock"
            :disabled="!product.isAvailable"
            :product-name="product.name"
          />

          <Button
            class="min-h-11 flex-1 sm:max-w-xs"
            :disabled="!product.isAvailable"
            @click="onAddToCart"
          >
            {{ product.isAvailable ? 'Add to bag' : 'Sold out' }}
          </Button>
        </div>
      </div>
    </div>
  </main>
</template>
