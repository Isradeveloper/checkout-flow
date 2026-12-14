export class CartItem {
  constructor(
    readonly productUid: string,
    readonly sku: string,
    readonly name: string,
    readonly unitPrice: number,
    readonly imageUrl: string,
    readonly quantity: number,
    readonly maxQuantity: number = Number.POSITIVE_INFINITY,
  ) {}

  withQuantity(quantity: number): CartItem {
    return new CartItem(
      this.productUid,
      this.sku,
      this.name,
      this.unitPrice,
      this.imageUrl,
      quantity,
      this.maxQuantity,
    )
  }

  withUnitPrice(unitPrice: number): CartItem {
    return new CartItem(
      this.productUid,
      this.sku,
      this.name,
      unitPrice,
      this.imageUrl,
      this.quantity,
      this.maxQuantity,
    )
  }
}

export type CatalogSnapshotItem = {
  productUid: string
  unitPrice: number
  stock: number
}

export class Cart {
  constructor(readonly items: CartItem[] = []) {}

  get totalQuantity(): number {
    return this.items.reduce((sum, item) => sum + item.quantity, 0)
  }

  get totalAmount(): number {
    return this.items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0)
  }

  addItem(item: CartItem, maxStock: number): Cart {
    const existing = this.items.find((current) => current.productUid === item.productUid)

    if (!existing) {
      const quantity = Math.min(item.quantity, maxStock)
      if (quantity < 1) return this
      return new Cart([...this.items, item.withQuantity(quantity)])
    }

    const nextQuantity = Math.min(existing.quantity + item.quantity, maxStock)
    return new Cart(
      this.items.map((current) =>
        current.productUid === item.productUid
          ? new CartItem(
              current.productUid,
              current.sku,
              current.name,
              current.unitPrice,
              current.imageUrl,
              nextQuantity,
              maxStock,
            )
          : current,
      ),
    )
  }

  updateItemQuantity(productUid: string, quantity: number, maxStock: number): Cart {
    const existing = this.items.find((item) => item.productUid === productUid)
    if (!existing) return this

    if (quantity < 1) {
      return this.removeItem(productUid)
    }

    const safeMax = Math.max(0, maxStock)
    const nextQuantity = Math.min(quantity, safeMax)
    if (nextQuantity < 1) {
      return this.removeItem(productUid)
    }

    return new Cart(
      this.items.map((item) =>
        item.productUid === productUid
          ? new CartItem(
              item.productUid,
              item.sku,
              item.name,
              item.unitPrice,
              item.imageUrl,
              nextQuantity,
              safeMax,
            )
          : item,
      ),
    )
  }

  syncStockLimits(
    stockByUid: ReadonlyMap<string, number>,
    priceByUid: ReadonlyMap<string, number> = new Map(),
  ): Cart {
    let changed = false
    const items: CartItem[] = []

    for (const item of this.items) {
      const stock = stockByUid.get(item.productUid)
      const currentPrice = priceByUid.get(item.productUid)
      const nextUnitPrice = currentPrice ?? item.unitPrice

      if (stock === undefined) {
        if (nextUnitPrice !== item.unitPrice) {
          changed = true
          items.push(item.withUnitPrice(nextUnitPrice))
        } else {
          items.push(item)
        }
        continue
      }

      const nextQuantity = Math.min(item.quantity, Math.max(0, stock))
      if (
        nextQuantity === item.quantity &&
        item.maxQuantity === stock &&
        nextUnitPrice === item.unitPrice
      ) {
        items.push(item)
        continue
      }

      changed = true
      if (nextQuantity < 1) continue

      items.push(
        new CartItem(
          item.productUid,
          item.sku,
          item.name,
          nextUnitPrice,
          item.imageUrl,
          nextQuantity,
          stock,
        ),
      )
    }

    return changed ? new Cart(items) : this
  }

  syncPrices(priceByUid: ReadonlyMap<string, number>): Cart {
    return this.syncStockLimits(new Map(), priceByUid)
  }

  removeItem(productUid: string): Cart {
    return new Cart(this.items.filter((item) => item.productUid !== productUid))
  }

  clear(): Cart {
    return this.items.length === 0 ? this : new Cart()
  }
}
