<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useStore } from 'vuex'
import type { Product } from '../../domain/product'
import ProductCard from '../components/ProductCard.vue'
import Pagination from '@/shared/presentation/components/ui/Pagination.vue'

const store = useStore()
const products = computed(() => store.state.products.items as Product[])
const loading = computed(() => store.state.products.loading as boolean)
const error = computed(() => store.state.products.error as string | null)
const totalProducts = computed(() => store.state.products.total as number)
const currentPage = computed(() => store.state.products.currentPage as number)
const pageSize = computed(() => store.state.products.pageSize as number)

const tones = ['bg-[#e8e3dc]', 'bg-[#e5e8e2]', 'bg-[#e8e5df]', 'bg-[#e5e8e8]']

onMounted(() => {
  void store.dispatch('products/loadAll')
})

function onPageChange(page: number) {
  void store.dispatch('products/loadAll', page)
  document.querySelector('#shop')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function onAddToCart({ product, quantity }: { product: Product; quantity: number }) {
  store.dispatch('cart/addProduct', { product, quantity })
}
</script>

<template>
  <main>
    <section class="mx-auto max-w-7xl px-5 pb-12 pt-9 sm:px-8 sm:pb-16 sm:pt-14">
      <div class="relative overflow-hidden rounded-[1.75rem] bg-[#e8e5df]">
        <img
          src="https://images.unsplash.com/photo-1490312278390-ab64016e0aa9?auto=format&fit=crop&w=2000&q=85"
          alt="A warm, minimal living space with carefully chosen everyday objects"
          class="absolute inset-0 h-full w-full object-cover"
          fetchpriority="high"
        />
        <div
          class="absolute inset-0 bg-gradient-to-r from-slate-950/70 via-slate-950/25 to-transparent"
        />
        <div
          class="relative flex min-h-[360px] flex-col justify-end px-7 py-9 sm:min-h-[430px] sm:px-12 sm:py-12 lg:min-h-[500px] lg:px-16"
        >
          <p class="mb-4 text-[11px] font-semibold tracking-[0.22em] text-white/75">
            OBJECTS FOR THE EVERYDAY
          </p>
          <h1
            class="max-w-xl text-balance text-4xl font-medium leading-[1.08] tracking-[-0.045em] text-white sm:text-5xl lg:text-6xl"
          >
            A little more intention in the everyday.
          </h1>
          <p class="mt-5 max-w-md text-sm leading-relaxed text-white/80 sm:text-base">
            Well-made essentials for a slower, more considered way of living.
          </p>
          <a
            href="#shop"
            class="mt-7 inline-flex min-h-12 w-fit items-center gap-3 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
          >
            Explore the collection
            <span aria-hidden="true">↓</span>
          </a>
        </div>
      </div>
    </section>

    <section id="shop" class="mx-auto max-w-7xl scroll-mt-24 px-5 pb-20 sm:px-8">
      <div class="flex flex-col justify-between gap-5 border-b border-slate-200 pb-6 sm:flex-row sm:items-end">
        <div>
          <p class="inline-block bg-primary px-2 py-0.5 text-[10px] font-semibold tracking-[0.2em] text-primary-foreground">
            THE FORMA EDIT
          </p>
          <h2 class="mt-2 text-3xl font-medium tracking-[-0.04em] sm:text-4xl">
            Keep what feels right.
          </h2>
          <p class="mt-2 text-sm text-slate-500">
            Small-batch essentials. Made to be used, and used again.
          </p>
        </div>
        <p v-if="!loading && !error" class="text-xs font-medium text-slate-400">
          {{ totalProducts }}
          {{ totalProducts === 1 ? 'object' : 'objects' }}
        </p>
      </div>

      <div v-if="loading" class="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        <div
          v-for="index in 4"
          :key="index"
          class="h-80 animate-pulse rounded-2xl border border-slate-200 bg-white"
        />
      </div>

      <div
        v-else-if="error"
        class="mt-10 rounded-2xl border border-rose-200 bg-rose-50 px-6 py-8 text-sm text-rose-700"
        role="alert"
      >
        <p class="font-semibold">We couldn't load the catalog.</p>
        <p class="mt-1">{{ error }}</p>
        <button
          type="button"
          class="mt-4 rounded-xl bg-rose-700 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-800"
          @click="store.dispatch('products/loadAll')"
        >
          Try again
        </button>
      </div>

      <div
        v-else-if="products.length === 0"
        class="mt-10 rounded-2xl border border-slate-200 bg-white px-6 py-10 text-center text-sm text-slate-500"
      >
        No products available right now.
      </div>

      <div v-else>
        <div class="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          <ProductCard
            v-for="(product, index) in products"
            :key="product.uid"
            :product="product"
            :tone="tones[index % tones.length]"
            @add-to-cart="onAddToCart"
          />
        </div>

        <Pagination
          v-if="true"
          :current-page="currentPage"
          :total-pages="Math.ceil(totalProducts / pageSize)"
          :total-items="totalProducts"
          :page-size="pageSize"
          @change-page="onPageChange"
        />
      </div>
    </section>
  </main>
</template>
