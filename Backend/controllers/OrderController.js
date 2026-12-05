import OrderModel from '../models/OrderModel.js'
import validator from 'validator'
import {OrderInputError} from '../services/orderPricing.js'
import {createOrderWithInventory,transitionPaymentOrder} from '../services/orderOperations.js'
import {
    getPhonePeConfig,
    getPhonePeOrderStatus,
    initiatePhonePeCheckout,
    PhonePeGatewayError,
    verifyPhonePeWebhookAuthorization,
} from '../services/phonePeGateway.js'
import {randomUUID} from 'node:crypto'


// placing order using cod order 
const placeOrder = async (req,res)  => {
    try {
        const {items,address} = req.body
        const userId = req.auth.id

        if (!address || typeof address !== 'object' || Array.isArray(address)) {
            throw new OrderInputError('Please provide valid delivery information')
        }

        const requiredAddressFields = ['firstName','lastName','email','street','city','state','zipcode','country','phone']
        const normalizedAddress = {}
        for (const field of requiredAddressFields) {
            if (typeof address[field] !== 'string' || !address[field].trim()) {
                throw new OrderInputError(`Please provide your ${field}`)
            }
            normalizedAddress[field] = address[field].trim()
        }

        if (!validator.isEmail(normalizedAddress.email)) {
            throw new OrderInputError('Please provide a valid email address')
        }

        const order = await createOrderWithInventory({
            userId,
            requestedItems:items,
            address:normalizedAddress,
            paymentMethod:'COD',
        })
        res.json({success:true,message:"Order Placed"})

    } catch (error) {
        console.log(error);
        const statusCode = error instanceof OrderInputError ? 400 : 500
        res.status(statusCode).json({success:false,message:error.message})
    }
}




const placeOrderPhonePe = async (req,res) => {
    let merchantOrderId
    let orderCreated = false
    try {
        getPhonePeConfig()
        const {items,address} = req.body
        const userId = req.auth.id
        const normalizedAddress = Object.fromEntries(
            Object.entries(address).map(([field,value]) => [field,value.trim()])
        )
        merchantOrderId = `NX-${Date.now()}-${randomUUID()}`

        const order = await createOrderWithInventory({
            userId,
            requestedItems:items,
            address:normalizedAddress,
            paymentMethod:'PhonePe',
            merchantOrderId,
        })
        orderCreated = true
        const amount = Math.round(order.amount * 100)
        if (!Number.isSafeInteger(amount) || amount < 100) {
            await transitionPaymentOrder(merchantOrderId,'FAILED')
            return res.status(400).json({success:false,message:'PhonePe requires an order total of at least INR 1'})
        }

        const checkout = await initiatePhonePeCheckout({merchantOrderId,amount})
        if (
            checkout.state !== 'PENDING' ||
            typeof checkout.redirectUrl !== 'string'
        ) {
            console.error('PhonePe checkout response did not contain a valid redirect')
            await transitionPaymentOrder(merchantOrderId,'FAILED')
            return res.status(502).json({success:false,message:'PhonePe could not start checkout'})
        }
        let redirectUrl
        try {
            redirectUrl = new URL(checkout.redirectUrl)
        } catch {
            redirectUrl = null
        }
        if (
            redirectUrl?.protocol !== 'https:' ||
            (redirectUrl.hostname !== 'phonepe.com' && !redirectUrl.hostname.endsWith('.phonepe.com'))
        ) {
            console.error('PhonePe checkout response did not contain a valid redirect')
            await transitionPaymentOrder(merchantOrderId,'FAILED')
            return res.status(502).json({success:false,message:'PhonePe could not start checkout'})
        }

        return res.json({
            success:true,
            merchantOrderId,
            redirectUrl:redirectUrl.toString(),
        })
    } catch (error) {
        console.error('PhonePe checkout initiation failed:',error.message)
        if (orderCreated && error instanceof PhonePeGatewayError && error.statusCode >= 400 && error.statusCode < 500) {
            await transitionPaymentOrder(merchantOrderId,'FAILED')
        }
        const statusCode = error instanceof OrderInputError
            ? 400
            : error instanceof PhonePeGatewayError
                ? error.statusCode
                : 500
        return res.status(statusCode).json({
            success:false,
            message:error.message,
            ...(orderCreated && merchantOrderId ? {merchantOrderId} : {}),
        })
    }
}

const phonePePaymentStatus = async (req,res) => {
    try {
        const {merchantOrderId} = req.params
        const order = await OrderModel.findOne({
            merchantOrderId,
            userId:req.auth.id,
            paymentMethod:'PhonePe',
        })
        if (!order) {
            return res.status(404).json({success:false,message:'Payment order not found'})
        }

        if (order.paymentStatus === 'pending') {
            const providerStatus = await getPhonePeOrderStatus(merchantOrderId)
            if (
                providerStatus.merchantOrderId !== merchantOrderId ||
                providerStatus.amount !== Math.round(order.amount * 100)
            ) {
                return res.status(502).json({success:false,message:'PhonePe returned a mismatched order'})
            }
            const updatedOrder = await transitionPaymentOrder(
                merchantOrderId,
                providerStatus.state
            )
            return res.json({
                success:true,
                paymentStatus:updatedOrder.paymentStatus,
                orderStatus:updatedOrder.status,
            })
        }

        return res.json({
            success:true,
            paymentStatus:order.paymentStatus,
            orderStatus:order.status,
        })
    } catch (error) {
        console.error('PhonePe status check failed:',error.message)
        const statusCode = error instanceof PhonePeGatewayError ? error.statusCode : 500
        return res.status(statusCode).json({success:false,message:error.message})
    }
}

const phonePeWebhook = async (req,res) => {
    if (!verifyPhonePeWebhookAuthorization(req.get('Authorization'))) {
        return res.status(401).json({success:false,message:'Invalid PhonePe webhook authorization'})
    }

    try {
        const {event,payload} = req.body ?? {}
        const merchantOrderId = payload?.merchantOrderId
        if (
            typeof merchantOrderId !== 'string' ||
            !/^NX-\d+-[\da-f-]{36}$/i.test(merchantOrderId) ||
            typeof payload?.state !== 'string'
        ) {
            return res.status(400).json({success:false,message:'Invalid PhonePe webhook payload'})
        }

        const order = await OrderModel.findOne({
            merchantOrderId,
            paymentMethod:'PhonePe',
        })
        if (!order) {
            return res.status(404).json({success:false,message:'Payment order not found'})
        }

        if (payload.amount !== Math.round(order.amount * 100)) {
            return res.status(400).json({success:false,message:'PhonePe webhook amount does not match'})
        }
        if (process.env.PHONEPE_MERCHANT_ID && payload.merchantId !== process.env.PHONEPE_MERCHANT_ID) {
            return res.status(400).json({success:false,message:'PhonePe webhook merchant does not match'})
        }

        const expectedState = event === 'checkout.order.completed' && payload.state === 'COMPLETED'
            ? 'COMPLETED'
            : event === 'checkout.order.failed' &&
                ['FAILED','EXPIRED','CANCELLED'].includes(payload.state)
                ? payload.state
                : null
        if (expectedState) {
            await transitionPaymentOrder(merchantOrderId,expectedState)
        }
        return res.status(200).json({success:true})
    } catch (error) {
        console.error('PhonePe webhook processing failed:',error.message)
        return res.status(500).json({success:false,message:'PhonePe webhook processing failed'})
    }
}






//All orders Data for Admin pannel
const AllOrders= async (req,res)  => {
    try {
        const orders = await OrderModel.find({})
        res.json({success:true,orders})
    } catch (error) {
        console.log(error);
        res.json({success:false,message:error.message})
    }
}




//User Order data for frontend 
const UserOrders= async (req,res)  => {  //here we display Orders of particular user in its my Oders page 
    try {
        const orders = await OrderModel.find({userId:req.auth.id})
        res.json({success:true,orders})
    } catch (error) {
        console.log(error);
        res.json({success:false,message:error.message})
    }
}




//Update Order Status 
const UpdateStatus= async (req,res)  => {   //we use this function to change the order status of UserModel which is default as Order placed (And ony admin can Update the order status)
    try {
        const {orderId,status} = req.body
        const allowedStatuses = ['Order Placed','Packing','Shiped','Out for delivery','Delivered']
        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({success:false,message:'Invalid order status'})
        }

        const order = await OrderModel.findById(orderId)
        if (!order) {
            return res.status(404).json({success:false,message:'Order not found'})
        }
        if (order.paymentMethod === 'PhonePe' && !order.payment) {
            return res.status(409).json({success:false,message:'Cannot process an unpaid PhonePe order'})
        }

        order.status = status
        await order.save()
        res.json({success:true,message:'Status Updated'})
    } catch (error) {
        console.log(error);
        res.json({success:false,message:error.message})
    }
}



export {
    placeOrder,
    placeOrderPhonePe,
    phonePePaymentStatus,
    phonePeWebhook,
    AllOrders,
    UserOrders,
    UpdateStatus,
}