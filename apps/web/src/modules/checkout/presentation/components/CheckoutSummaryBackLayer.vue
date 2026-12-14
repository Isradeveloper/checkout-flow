<script setup lang="ts">
import type { CardBrand } from '@checkout-flow/validation'
import { computed } from 'vue'
import { useStore } from 'vuex'
import type { Cart } from '@/modules/cart/domain/cart'
import type { CardDraft } from '../../domain/card'
import type { DeliveryDraft } from '../../domain/delivery'
import type { CheckoutTotals } from '@checkout-flow/catalog'
import CheckoutSummaryBagSection from './CheckoutSummaryBagSection.vue'
import CheckoutSummaryDeliveryCard from './CheckoutSummaryDeliveryCard.vue'
import CheckoutSummaryHeader from './CheckoutSummaryHeader.vue'
import CheckoutSummaryPaymentCard from './CheckoutSummaryPaymentCard.vue'
import CheckoutSummaryTotalsFooter from './CheckoutSummaryTotalsFooter.vue'

const store = useStore()

const cart = computed(() => store.state.cart.cart as Cart)
const totals = computed(() => store.getters['checkout/summaryTotals'] as CheckoutTotals)
const canPay = computed(() => store.getters['checkout/canContinue'] as boolean)
const isSubmittingOrder = computed(
  () => store.state.checkout.isSubmittingOrder as boolean,
)
const delivery = computed(() => store.state.checkout.draft.delivery as DeliveryDraft)
const card = computed(() => store.state.checkout.draft.card as CardDraft)
const cardLast4 = computed(() => store.state.checkout.cardLast4 as string | null)
const cardBrand = computed(() => store.state.checkout.cardBrand as CardBrand | null)

function closeBag() {
  store.dispatch('checkout/leaveSummary')
  store.dispatch('cart/close')
}

function editDelivery() {
  store.dispatch('checkout/editCheckout', 'delivery')
}

function editPayment() {
  store.dispatch('checkout/editCheckout', 'card')
}

function editBag() {
  store.dispatch('checkout/backToBag')
}

function requestPay() {
  store.dispatch('checkout/requestPay')
}
</script>

<template>
  <section class="mx-auto flex h-full max-w-7xl flex-col px-5 pb-8 pt-5 text-white sm:px-10">
    <CheckoutSummaryHeader @close="closeBag" />

    <div class="min-h-0 flex-1 space-y-8 overflow-y-auto pr-1">
      <div class="grid gap-5 lg:grid-cols-2">
        <CheckoutSummaryDeliveryCard :delivery="delivery" @change="editDelivery" />
        <CheckoutSummaryPaymentCard
          :card="card"
          :card-last4="cardLast4"
          :card-brand="cardBrand"
          @change="editPayment"
        />
      </div>

      <CheckoutSummaryBagSection :items="cart.items" @change="editBag" />
    </div>

    <CheckoutSummaryTotalsFooter
      :totals="totals"
      :can-pay="canPay"
      :pay-disabled="cart.items.length === 0 || !canPay"
      :is-submitting="isSubmittingOrder"
      @pay="requestPay"
    />
  </section>
</template>
