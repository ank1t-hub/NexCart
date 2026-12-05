//add products to user cart 
import {userModel} from '../models/UserModel.js'
const addToCart = async (req,res) => {
 try {
    const {itemId,size}  = req.body
    const userId = req.auth.id
    const userData = await userModel.findById(userId)
    let cartData = await userData.cartData;
    
    if (cartData[itemId]) {
        if (cartData[itemId][size]) {
            cartData[itemId][size] += 1
        }
        else{
            cartData[itemId][size] = 1
        }
    }
    else{
        cartData[itemId] = {}
        cartData[itemId][size] = 1
    }

    await userModel.findByIdAndUpdate(userId,{cartData})
    res.json({success:true,message:"Added To Cart"})
 } catch (error) {
    console.log(error);
    res.json({success:false,message:error.message})
 }
}

//update to user cart 
const updateCart = async (req,res) => {
    try {
        const {itemId,size,quantity} = req.body
        const userId = req.auth.id
        const userData = await userModel.findById(userId)
        let cartData = await userData.cartData;

        if (!cartData[itemId]) {
            cartData[itemId] = {};
        }

        cartData[itemId][size] = quantity
        await userModel.findByIdAndUpdate(userId,{cartData})
        res.json({success:true,message:"Cart Updated"})
    } catch (error) {
        console.log(error);
        res.json({success:false,message:error.message})
    }
}


//get user cart data
const getUserCart = async (req,res) => {
    try {
        const userId = req.auth.id

        const userData = await userModel.findById(userId)
        let cartData = await userData.cartData;

        res.json({success:true,cartData})
    } catch (error) {
        console.log(error);
        res.json({success:false,message:error.message})       
    }
}

export {addToCart,updateCart,getUserCart}