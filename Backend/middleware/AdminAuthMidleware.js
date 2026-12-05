//this is the first file for authentication here we write code for authentication of admin so we can use this middleware to controller function like add product and remove product so that only user can use that functions 
import authorizeRoles from './RoleAuth.js'

const adminAuth = authorizeRoles(['staff','admin'])
export const adminOnly = authorizeRoles(['admin'])

export default adminAuth