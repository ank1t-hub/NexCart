//this miidelware is used when adding ,updating in cart or placing orders 

import authorizeRoles from './RoleAuth.js'

const authUser = authorizeRoles(['customer'])

export default authUser