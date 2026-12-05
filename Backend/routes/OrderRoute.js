import express from 'express'


import { placeOrder,placeOrderPhonePe,phonePePaymentStatus,phonePeWebhook,AllOrders,UserOrders,UpdateStatus}  from '../controllers/OrderController.js'
import adminAuth from '../middleware/AdminAuthMidleware.js'
import authUser from '../middleware/Auth.js'
import { validateBody } from '../middleware/RequestValidation.js'
import { orderStatusSchema,placeOrderSchema } from '../schemas/RequestSchemas.js'
import { writeRateLimit } from '../middleware/RateLimits.js'

const OrderRouter = express.Router()


//admin features
OrderRouter.post('/list',adminAuth,AllOrders)
OrderRouter.post('/status',adminAuth,validateBody(orderStatusSchema),UpdateStatus)


//Payment features 
OrderRouter.post('/place',authUser,writeRateLimit,validateBody(placeOrderSchema),placeOrder)
OrderRouter.post('/phonepe',authUser,writeRateLimit,validateBody(placeOrderSchema),placeOrderPhonePe)
OrderRouter.get('/phonepe/:merchantOrderId/status',authUser,phonePePaymentStatus)
OrderRouter.post('/phonepe/webhook',phonePeWebhook)




//user Features
OrderRouter.post('/userorders',authUser,UserOrders)


// orderRouter.post('/verifyStripe',authUser,verifyStripe)



export default OrderRouter