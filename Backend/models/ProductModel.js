import mongoose from 'mongoose'
const productSchema = new mongoose.Schema({
    name: {
        type:String,
        required:true,
    },
    description: {
        type:String,
        required:true,
    },
    price: {
        type:Number,
        required:true,
    },
    image: {
        type:Array,
        required:true,
    },
    category: {
        type:String,
        required:true,
    },
    subCategory: {
        type:String,
        required:true,
    },
    sizes: {
        type:Array,
        required:true,
    },
    bestSeller: {
        type:Boolean,
    },
    stockQuantity: {
        type:Number,
        required:true,
        default:0,
        min:0,
        validate: Number.isInteger,
    },
    date: {
        type:Number,
        required:true,
    },
})

export const productModel = mongoose.models.Product || mongoose.model('Product',productSchema)
