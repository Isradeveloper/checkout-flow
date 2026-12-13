import { createStore } from 'vuex'
import { cartModule } from '@/modules/cart/store'
import { checkoutModule } from '@/modules/checkout/store'
import { productsModule } from '@/modules/products/store'

export const store = createStore({
  modules: {
    products: productsModule,
    cart: cartModule,
    checkout: checkoutModule,
  },
})

export default store
