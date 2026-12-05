import OrderModel from '../models/OrderModel.js'
import {productModel} from '../models/ProductModel.js'
import {userModel} from '../models/UserModel.js'
import {buildOrderItems,OrderInputError} from './orderPricing.js'

const DELIVERY_CHARGE = 10

export const createOrderWithInventory = async ({
    userId,
    requestedItems,
    address,
    paymentMethod,
    merchantOrderId,
}) => {
    const productIds = [...new Set(requestedItems.map((item) => item.productId))]
    const session = await productModel.db.startSession()

    try {
        return await session.withTransaction(async () => {
            const catalogProducts = await productModel.find({_id:{$in:productIds}}).session(session)
            const productsById = new Map(
                catalogProducts.map((product) => [String(product._id),product])
            )
            const items = buildOrderItems(requestedItems,productsById)
            const subtotal = items.reduce((total,item) => total + item.price * item.quantity,0)
            const amount = subtotal + DELIVERY_CHARGE
            if (
                !Number.isFinite(subtotal) ||
                !Number.isFinite(amount) ||
                amount > Number.MAX_SAFE_INTEGER
            ) {
                throw new OrderInputError('The order total is invalid')
            }

            for (const item of items) {
                const product = await productModel.findOneAndUpdate(
                    {_id:item.productId,stockQuantity:{$gte:item.quantity}},
                    {$inc:{stockQuantity:-item.quantity}},
                    {new:true,session}
                )
                if (!product) {
                    throw new OrderInputError(`Insufficient stock for ${item.name}`)
                }
            }

            const order = new OrderModel({
                userId,
                items,
                address,
                amount,
                paymentMethod,
                payment:false,
                paymentStatus:'pending',
                status:paymentMethod === 'COD' ? 'Order Placed' : 'Payment Pending',
                ...(merchantOrderId ? {merchantOrderId} : {}),
                date:Date.now(),
            })
            await order.save({session})

            if (paymentMethod === 'COD') {
                await userModel.findByIdAndUpdate(userId,{cartData:{}},{session})
            }
            return order
        })
    } finally {
        await session.endSession()
    }
}

export const transitionPaymentOrder = async (merchantOrderId,state) => {
    const session = await productModel.db.startSession()
    try {
        return await session.withTransaction(async () => {
            const order = await OrderModel.findOne({merchantOrderId}).session(session)
            if (!order) {
                return null
            }

            if (order.paymentStatus !== 'pending') {
                return order
            }

            if (state === 'COMPLETED') {
                order.payment = true
                order.paymentStatus = 'paid'
                order.status = 'Order Placed'
                await order.save({session})

                const user = await userModel.findById(order.userId).session(session)
                if (user) {
                    for (const item of order.items) {
                        const productCart = user.cartData?.[item.productId]
                        const currentQuantity = productCart?.[item.size]
                        if (typeof currentQuantity === 'number') {
                            if (currentQuantity <= item.quantity) {
                                delete productCart[item.size]
                            } else {
                                productCart[item.size] -= item.quantity
                            }
                            if (Object.keys(productCart).length === 0) {
                                delete user.cartData[item.productId]
                            }
                        }
                    }
                    user.markModified('cartData')
                    await user.save({session})
                }
                return order
            }

            if (!['FAILED','EXPIRED','CANCELLED'].includes(state)) {
                return order
            }

            order.payment = false
            order.paymentStatus = state.toLowerCase()
            order.status = state === 'CANCELLED' ? 'Payment Cancelled' : 'Payment Failed'
            order.stockRestored = true
            await order.save({session})
            for (const item of order.items) {
                await productModel.updateOne(
                    {_id:item.productId},
                    {$inc:{stockQuantity:item.quantity}},
                    {session}
                )
            }
            return order
        })
    } finally {
        await session.endSession()
    }
}
