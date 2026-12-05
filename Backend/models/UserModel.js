import mongoose from 'mongoose'
const userSchema = new mongoose.Schema({
    name:{
        type:String,
        required:true
    },
    email:{
        type:String,
        required:true,
        unique:true
    },
    password:{
        type:String,
        required:true,
    },
    role:{
        type:String,
        enum:['customer','staff','admin'],
        default:'customer',
        required:true
    },
    cartData:{
        type:Object,
        default:{}
    },
},{minimize:false})

export const userModel = mongoose.model.User ||  mongoose.model('User',userSchema)
