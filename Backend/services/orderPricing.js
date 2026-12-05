export class OrderInputError extends Error {
    constructor(message) {
        super(message)
        this.name = 'OrderInputError'
    }
}

export const buildOrderItems = (requestedItems, products) => {
    if (!Array.isArray(requestedItems) || requestedItems.length === 0) {
        throw new OrderInputError('Your cart is empty')
    }

    return requestedItems.map((requestedItem) => {
        const { productId, size, quantity } = requestedItem ?? {}
        const product = products.get(String(productId))

        if (!product) {
            throw new OrderInputError('A product in your cart is no longer available')
        }

        if (!Number.isFinite(product.price) || product.price < 0) {
            throw new OrderInputError(`The price for ${product.name} is invalid`)
        }

        if (typeof size !== 'string' || !product.sizes.includes(size)) {
            throw new OrderInputError(`The selected size is not available for ${product.name}`)
        }

        if (!Number.isSafeInteger(quantity) || quantity <= 0) {
            throw new OrderInputError('Each item must have a valid quantity')
        }

        if (!Number.isSafeInteger(product.stockQuantity) || product.stockQuantity < quantity) {
            throw new OrderInputError(`Insufficient stock for ${product.name}`)
        }

        return {
            productId: String(product._id),
            name: product.name,
            price: product.price,
            image: product.image,
            size,
            quantity,
        }
    })
}
