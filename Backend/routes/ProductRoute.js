import express from "express"

import { addProduct,listProduct,removeProduct,singleProduct,updateStock,searchProducts } from "../controllers/ProductController.js"
import upload from "../middleware/MulterMiddleware.js";
import adminAuth, {adminOnly} from "../middleware/AdminAuthMidleware.js"
import { validateBody } from "../middleware/RequestValidation.js"
import { addProductSchema,removeProductSchema,stockSchema } from "../schemas/RequestSchemas.js"

const productRouter = express.Router();

productRouter.post('/add',adminOnly,upload.fields([{name:'image1',maxCount:1},{name:'image2',maxCount:1},{name:'image3',maxCount:1},{name:'image4',maxCount:1}]),validateBody(addProductSchema),addProduct)
productRouter.get('/search',searchProducts)
productRouter.get('/list',listProduct)
productRouter.post('/remove',adminOnly,validateBody(removeProductSchema),removeProduct)
productRouter.post('/stock',adminAuth,validateBody(stockSchema),updateStock)
productRouter.post('/single',singleProduct)

export default productRouter