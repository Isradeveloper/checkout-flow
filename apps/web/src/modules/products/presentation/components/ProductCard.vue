<script setup lang="ts">
import { ref } from 'vue'
import type { Product } from '../../domain/product'
import QuantityStepper from '@/shared/presentation/components/QuantityStepper.vue'
import { Button } from '@/shared/presentation/components/ui/button'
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
    class="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card text-card-foreground transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-foreground/5"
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
        class="absolute left-4 top-4 rounded-full bg-card/90 px-3 py-1.5 text-[10px] font-semibold tracking-[0.16em] text-muted-foreground backdrop-blur"
      >
        {{ product.sku }}
      </span>
      <span
        v-if="!product.isAvailable"
        class="absolute right-4 top-4 rounded-full bg-foreground/85 px-3 py-1.5 text-[10px] font-semibold tracking-wide text-background"
      >
        SOLD OUT
      </span>
    </div>

    <div class="flex flex-1 flex-col p-5 sm:p-6">
      <div class="flex items-start justify-between gap-3">
        <div class="min-w-0">
          <h2 class="line-clamp-2 text-lg font-semibold tracking-tight">{{ product.name }}</h2>
          <p class="mt-1 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
            {{ product.description }}
          </p>
        </div>
        <p class="shrink-0 text-sm font-semibold text-foreground">{{ formatCOP(product.price) }}</p>
      </div>

      <div class="mt-auto border-t border-border pt-4">
        <div class="flex items-end justify-between gap-3">
          <div
            class="flex items-center gap-2 pb-2 text-xs"
            :class="product.isAvailable ? 'text-muted-foreground' : 'text-destructive'"
          >
            <span
              class="size-2 rounded-full"
              :class="product.isAvailable ? 'bg-primary' : 'bg-destructive'"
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
          <Button
            class="min-h-11 w-full"
            :disabled="!product.isAvailable"
            @click="emit('addToCart', { product: props.product, quantity })"
          >
            {{ product.isAvailable ? 'Add to bag' : 'Sold out' }}
          </Button>
          <Button variant="outline" class="min-h-11 w-full" as-child>
            <RouterLink :to="{ name: 'product-detail', params: { uid: product.uid } }">
              View details
            </RouterLink>
          </Button>
        </div>
      </div>
    </div>
  </article>
</template>
