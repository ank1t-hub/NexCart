import mongoose from 'mongoose'

const orderSchema = new mongoose.Schema({
    userId:{
        type:String,
        required:true
    },
    items:{
        type:[{
            productId:{
                type:String,
                required:true
            },
            name:{
                type:String,
                required:true
            },
            price:{
                type:Number,
                required:true
            },
            image:{
                type:Array,
                required:true
            },
            size:{
                type:String,
                required:true
            },
            quantity:{
                type:Number,
                required:true,
                min:1
            }
        }],
        required:true
    },
    amount:{
        type:Number,
        required:true
    },
    address:{
        type:Object,
        required:true
    },
    status:{
        type:String,
        required:true,
        default:'Order Placed'
    },
    paymentMethod:{
        type:String,
        required:true
    },
    payment:{
        type:Boolean,
        required:true,
        default:false
    },
    paymentStatus:{
        type:String,
        enum:['pending','paid','failed','expired','cancelled'],
        default:'pending',
        required:true
    },
    merchantOrderId:{
        type:String,
        unique:true,
        sparse:true,
        maxlength:63
    },
    stockRestored:{
        type:Boolean,
        default:false
    },
    date:{
        type:Number,
        required:true,
    },
})



const OrderModel = mongoose.models.order || mongoose.model('order',orderSchema)

export default OrderModel