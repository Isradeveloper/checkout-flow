export const PRODUCT_PLACEHOLDER_IMAGE = '/placeholder.svg'

export class ProductImage {
  constructor(
    readonly id: number,
    readonly uid: string,
    readonly url: string,
  ) {}
}

export class Product {
  constructor(
    readonly id: number,
    readonly uid: string,
    readonly sku: string,
    readonly name: string,
    readonly description: string,
    readonly price: number,
    readonly stock: number,
    readonly images: ProductImage[],
  ) {}

  get imageUrls(): string[] {
    const urls = this.images
      .map((image) => image.url.trim())
      .filter((url) => url.length > 0)

    return urls.length > 0 ? urls : [PRODUCT_PLACEHOLDER_IMAGE]
  }

  get primaryImageUrl(): string {
    return this.imageUrls[0] ?? PRODUCT_PLACEHOLDER_IMAGE
  }

  get isAvailable(): boolean {
    return this.stock > 0
  }

  canFulfillQuantity(quantity: number): boolean {
    return quantity >= 1 && quantity <= this.stock
  }
}
