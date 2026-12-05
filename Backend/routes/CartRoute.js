import express from 'express'
import { addToCart,updateCart,getUserCart } from '../controllers/CartController.js'
import authUser from '../middleware/Auth.js'
import { validateBody } from '../middleware/RequestValidation.js'
import { cartItemSchema,cartUpdateSchema } from '../schemas/RequestSchemas.js'
import { writeRateLimit } from '../middleware/RateLimits.js'




const cartRouter = express.Router()

cartRouter.post('/get',authUser,getUserCart)
cartRouter.post('/add',authUser,writeRateLimit,validateBody(cartItemSchema),addToCart)
cartRouter.post('/update',authUser,writeRateLimit,validateBody(cartUpdateSchema),updateCart)


export default cartRouter