import express from 'express'
import cors from 'cors'
import multer from 'multer'
import 'dotenv/config'
import connectDb from './config/Mongodb.js'
import connectCloudinary from './config/Cloudinary.js'
import userRouter from './routes/UserRoute.js'
import productRouter from './routes/ProductRoute.js'
import cartRouter from './routes/CartRoute.js'
import OrderRouter from './routes/OrderRoute.js'


//App config
const app = express()
const port = process.env.PORT || 4000

void connectDb().catch((error) => {
  console.error('MongoDB startup failed:', error.message)
})

void connectCloudinary().catch((error) => {
  console.error('Cloudinary startup failed:', error.message)
})

const allowedOrigins = new Set(
  (process.env.CORS_ORIGINS || 'http://localhost:5173,http://localhost:5174')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)
)

//middlewares
app.use(express.json({limit:'1mb'}))
app.use(cors({
  origin(origin,callback) {
    if (!origin || allowedOrigins.has(origin)) {
      return callback(null,true)
    }
    return callback(new Error('CORS_ORIGIN_DENIED'))
  },
}))


//api endpoints
app.use('/api/user',userRouter)
app.use('/api/product',productRouter)
app.use('/api/cart',cartRouter)
app.use('/api/order',OrderRouter)

app.get('/',(req,res) => {
    res.send("API Working")
})

app.use((error,req,res,next) => {
    if (res.headersSent) {
        return next(error)
    }
    const errorMessage = error instanceof Error ? error.message : String(error)
    console.error('Request rejected:',errorMessage)

    if (error instanceof multer.MulterError) {
        const tooLarge = error.code === 'LIMIT_FILE_SIZE'
        return res.status(tooLarge ? 413 : 400).json({
            success:false,
            message:tooLarge ? 'Uploaded images must be 5 MB or smaller' : 'Invalid upload request',
        })
    }
    if (errorMessage === 'CORS_ORIGIN_DENIED') {
        return res.status(403).json({success:false,message:'Origin is not allowed by CORS policy'})
    }
    if (error.status === 413) {
        return res.status(413).json({success:false,message:'Request payload is too large'})
    }
    if (error.status === 400) {
        return res.status(400).json({success:false,message:'Invalid request payload'})
    }
    if (errorMessage.startsWith('Only matching JPEG')) {
        return res.status(400).json({success:false,message:errorMessage})
    }
    return res.status(500).json({success:false,message:'Internal server error'})
})

//To start the express server locally only
if (!process.env.VERCEL) {
  app.listen(port, () => console.log('server started on port :' + port))
}

export default app;
