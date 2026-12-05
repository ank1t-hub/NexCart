import jwt from 'jsonwebtoken'

const authorizeRoles = (allowedRoles) => (req,res,next) => {
    const token = req.headers.token
    if (!token) {
        return res.status(401).json({success:false,message:'Authentication required'})
    }

    let claims
    try {
        const decoded = jwt.verify(token,process.env.JWT_SECRET)
        if (
            typeof decoded === 'string' &&
            allowedRoles.includes('admin') &&
            process.env.ADMIN_EMAIL &&
            process.env.ADMIN_PASSWORD &&
            decoded === process.env.ADMIN_EMAIL + process.env.ADMIN_PASSWORD
        ) {
            claims = {role:'admin',email:process.env.ADMIN_EMAIL}
        } else {
            claims = decoded
        }
    } catch {
        return res.status(401).json({success:false,message:'Invalid or expired authentication token'})
    }

    if (!claims || typeof claims !== 'object' || !allowedRoles.includes(claims.role)) {
        return res.status(403).json({success:false,message:'You do not have permission to perform this action'})
    }

    req.auth = claims
    req.body = req.body || {}
    if (claims.id) {
        req.body.userId = claims.id
    }
    return next()
}

export default authorizeRoles
