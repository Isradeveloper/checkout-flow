import { PRODUCT_PLACEHOLDER_IMAGE } from '@/modules/products/domain/product'

export function onProductImageError(event: Event) {
  const image = event.target as HTMLImageElement
  if (image.dataset.fallbackApplied === 'true') return

  image.dataset.fallbackApplied = 'true'
  image.src = PRODUCT_PLACEHOLDER_IMAGE
}
