import { createStore } from 'vuex'
import { cartModule } from '@/modules/cart/store'
import { productsModule } from '@/modules/products/store'

export const store = createStore({
  modules: {
    products: productsModule,
    cart: cartModule,
  },
})

export default store
