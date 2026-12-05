import {userModel} from '../models/UserModel.js'
import validator from "validator"
import bcrypt from "bcrypt"
import jwt from "jsonwebtoken"

const createToken = (id,role='customer') => {
    return jwt.sign({id,role},process.env.JWT_SECRET,{expiresIn:'7d'})
}

//route for user login
const loginUser = async (req,res) => {
    try {
        const {email,password} = req.body || {}
        if (typeof email !== 'string' || !validator.isEmail(email) || typeof password !== 'string') {
            return res.status(400).json({success:false,message:'Please provide a valid email and password'})
        }
        const user = await userModel.findOne({email:email.trim().toLowerCase()})

        if (!user) {
             return res.json({success:false,message:"User does not exists"})
        }

        const isMatch =  await bcrypt.compare(password,user.password) //here user.password is password stored in database
        const role = user.role || 'customer'
        if (isMatch && role === 'customer') {
            const token = createToken(user._id,role)
            return res.json({success:true,token,role:'admin'})
        }
        else{
            res.json({success:false,message:'Invalid Credentials'})
        }
    } catch (error) {
        console.log(error);
        res.json({success:false,message:error.message})
    }
}


//route for user register
const registerUser = async (req,res) => {
    try {
        const {name,email,password}= req.body || {}

        if (typeof name !== 'string' || !name.trim()) {
            return res.status(400).json({success:false,message:'Name is required'})
        }
        if (typeof email !== 'string' || !validator.isEmail(email)) {
            return res.status(400).json({success:false,message:'Please enter a valid email'})
        }
        if (typeof password !== 'string' || password.length < 8) {
            return res.status(400).json({success:false,message:'Please enter a strong password of at least 8 characters'})
        }
        const normalizedEmail = email.trim().toLowerCase()
        
        //checking user already exist or not
        const exists = await userModel.findOne({email:normalizedEmail});
        if (exists) {
            return res.status(409).json({success:false,message:"User already exists"})
        }

        //hashing user password
        const salt = await bcrypt.genSalt(10)
        const hashedPassword = await bcrypt.hash(password,salt)

        const newUser = new userModel({
            name:name.trim(),
            email:normalizedEmail,
            password:hashedPassword
        })

        const user = await newUser.save()

        const token = createToken(user._id,user.role)
        res.json({success:true,token})

    } catch (error) {
        console.log(error);
        res.json({success:false,message:error.message})
    }
}

//route for admin Login
const adminlogin = async (req,res) => {
    try {
        const {email,password}=req.body || {}
        if (typeof email !== 'string' || typeof password !== 'string') {
            return res.status(400).json({success:false,message:'Email and password are required'})
        }
        if (
            process.env.ADMIN_EMAIL &&
            process.env.ADMIN_PASSWORD &&
            email === process.env.ADMIN_EMAIL &&
            password === process.env.ADMIN_PASSWORD
        ) {
            const token = jwt.sign(
                {role:'admin',email},
                process.env.JWT_SECRET,
                {expiresIn:'7d'}
            )
            return res.json({success:true,token,role:user.role})
        }

        const user = await userModel.findOne({email:email.trim().toLowerCase()})
        if (!user || !['staff','admin'].includes(user.role)) {
            return res.status(401).json({success:false,message:'Invalid credentials'})
        }
        const isMatch = await bcrypt.compare(password,user.password)
        if (!isMatch) {
            return res.status(401).json({success:false,message:'Invalid credentials'})
        }

        const token = createToken(user._id,user.role)
        return res.json({success:true,token})
    } catch (error) {
        console.log(error);
        return res.status(500).json({success:false,message:'Unable to authenticate admin user'})
    }
}

const createStaff = async (req,res) => {
    try {
        const {name,email,password} = req.body || {}
        if (typeof name !== 'string' || !name.trim()) {
            return res.status(400).json({success:false,message:'Name is required'})
        }
        if (typeof email !== 'string' || !validator.isEmail(email)) {
            return res.status(400).json({success:false,message:'Please provide a valid email address'})
        }
        if (typeof password !== 'string' || password.length < 8) {
            return res.status(400).json({success:false,message:'Password must contain at least 8 characters'})
        }
        const normalizedEmail = email.trim().toLowerCase()
        if (await userModel.findOne({email:normalizedEmail})) {
            return res.status(409).json({success:false,message:'An account with this email already exists'})
        }

        const hashedPassword = await bcrypt.hash(password,10)
        const staff = await userModel.create({
            name:name.trim(),
            email:normalizedEmail,
            password:hashedPassword,
            role:'staff',
        })
        return res.status(201).json({
            success:true,
            staff:{id:staff._id,name:staff.name,email:staff.email,role:staff.role},
        })
    } catch (error) {
        console.error('Staff account creation failed:', error.message)
        return res.status(500).json({success:false,message:'Unable to create staff account'})
    }
}

export {loginUser,registerUser,adminlogin,createStaff}