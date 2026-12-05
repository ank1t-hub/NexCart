import {z} from 'zod'

const objectId = z.string().regex(/^[\da-f]{24}$/i,'A valid product ID is required')
const email = z.string().trim().email().max(254)
const password = z.string().min(8).max(128)

export const registerSchema = z.object({
    name:z.string().trim().min(1).max(100),
    email,
    password,
})

export const loginSchema = z.object({
    email,
    password:z.string().min(1).max(128),
})

export const adminLoginSchema = loginSchema

export const staffSchema = z.object({
    name:z.string().trim().min(1).max(100),
    email,
    password,
})

export const addProductSchema = z.object({
    name:z.string().trim().min(1).max(150),
    description:z.string().trim().min(1).max(5000),
    price:z.string().regex(/^\d+(\.\d{1,2})?$/).transform(Number).pipe(z.number().positive()),
    category:z.enum(['Men','Women','Kids']),
    subCategory:z.enum(['Topwear','Bottomwear','Winterwear']),
    sizes:z.string().refine((value) => {
        try {
            const parsed = JSON.parse(value)
            return Array.isArray(parsed) &&
                parsed.every((size) => ['S','M','L','XL','XXL'].includes(size))
        } catch {
            return false
        }
    },'Sizes must be a JSON array of supported sizes'),
    bestSeller:z.enum(['true','false']).optional().transform((value) => value === 'true'),
    stockQuantity:z.string().regex(/^\d+$/).transform(Number).pipe(z.number().int().min(0)),
})

export const removeProductSchema = z.object({
    id:objectId,
})

export const stockSchema = z.object({
    productId:objectId,
    stockQuantity:z.number().int().min(0).max(Number.MAX_SAFE_INTEGER),
})

export const cartItemSchema = z.object({
    itemId:objectId,
    size:z.string().trim().min(1).max(20),
})

export const cartUpdateSchema = cartItemSchema.extend({
    quantity:z.number().int().min(0).max(1000),
})

const addressSchema = z.object({
    firstName:z.string().trim().min(1).max(100),
    lastName:z.string().trim().min(1).max(100),
    email,
    street:z.string().trim().min(1).max(250),
    city:z.string().trim().min(1).max(100),
    state:z.string().trim().min(1).max(100),
    zipcode:z.string().trim().min(1).max(20),
    country:z.string().trim().min(1).max(100),
    phone:z.string().trim().min(1).max(30),
})

export const placeOrderSchema = z.object({
    address:addressSchema,
    items:z.array(z.object({
        productId:objectId,
        size:z.string().trim().min(1).max(20),
        quantity:z.number().int().positive().max(1000),
    })).min(1).max(100),
})

export const orderStatusSchema = z.object({
    orderId:z.string().regex(/^[\da-f]{24}$/i,'A valid order ID is required'),
    status:z.enum(['Order Placed','Packing','Shiped','Out for delivery','Delivered']),
})
