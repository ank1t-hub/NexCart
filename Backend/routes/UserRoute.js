//this is file for UserController

import express from "express"
import { loginUser,registerUser,adminlogin,createStaff } from "../controllers/UserControler.js"
import { adminOnly } from "../middleware/AdminAuthMidleware.js"
import { validateBody } from "../middleware/RequestValidation.js"
import { adminLoginSchema,loginSchema,registerSchema,staffSchema } from "../schemas/RequestSchemas.js"
import { authRateLimit } from "../middleware/RateLimits.js"

const userRouter = express.Router();

userRouter.post('/register',authRateLimit,validateBody(registerSchema),registerUser)
userRouter.post('/login',authRateLimit,validateBody(loginSchema),loginUser)
userRouter.post('/admin',authRateLimit,validateBody(adminLoginSchema),adminlogin)
userRouter.post('/staff',adminOnly,validateBody(staffSchema),createStaff)

export default userRouter