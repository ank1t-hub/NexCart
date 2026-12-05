import assert from 'node:assert/strict'
import test from 'node:test'
import jwt from 'jsonwebtoken'
import authorizeRoles from '../middleware/RoleAuth.js'

process.env.JWT_SECRET = 'role-auth-test-secret'
process.env.ADMIN_EMAIL = 'admin@example.test'
process.env.ADMIN_PASSWORD = 'admin-test-password'

const invoke = (middleware,token,body={userId:'client-controlled-id'}) => {
    const response = {
        statusCode:200,
        payload:null,
        status(code) {
            this.statusCode = code
            return this
        },
        json(payload) {
            this.payload = payload
            return this
        },
    }
    let nextCalled = false
    const request = {headers:{token},body}
    middleware(request,response,() => {
        nextCalled = true
    })
    return {request,response,nextCalled}
}

test('customer authorization replaces any client-supplied user ID with the token subject', () => {
    const token = jwt.sign({
        id:'507f1f77bcf86cd799439011',
        role:'customer',
    },process.env.JWT_SECRET)

    const {request,nextCalled} = invoke(authorizeRoles(['customer']),token)
    assert.equal(nextCalled,true)
    assert.equal(request.body.userId,'507f1f77bcf86cd799439011')
})

test('customer and staff tokens cannot access admin-only routes', () => {
    const customerToken = jwt.sign({role:'customer'},process.env.JWT_SECRET)
    const staffToken = jwt.sign({role:'staff'},process.env.JWT_SECRET)

    const customerAttempt = invoke(authorizeRoles(['admin']),customerToken)
    const staffAttempt = invoke(authorizeRoles(['admin']),staffToken)
    assert.equal(customerAttempt.response.statusCode,403)
    assert.equal(staffAttempt.response.statusCode,403)
    assert.equal(customerAttempt.nextCalled,false)
    assert.equal(staffAttempt.nextCalled,false)
})

test('staff tokens can access staff routes but do not require admin privileges', () => {
    const staffToken = jwt.sign({role:'staff'},process.env.JWT_SECRET)

    const staffRoute = invoke(authorizeRoles(['staff','admin']),staffToken)
    const adminRoute = invoke(authorizeRoles(['admin']),staffToken)
    assert.equal(staffRoute.nextCalled,true)
    assert.equal(adminRoute.response.statusCode,403)
})

test('missing or invalid tokens receive an authentication error', () => {
    const middleware = authorizeRoles(['customer'])
    const missing = invoke(middleware,undefined)
    const invalid = invoke(middleware,'not-a-token')

    assert.equal(missing.response.statusCode,401)
    assert.equal(invalid.response.statusCode,401)
})

test('legacy configured admin tokens remain usable while new tokens use role claims', () => {
    const legacyToken = jwt.sign(
        process.env.ADMIN_EMAIL + process.env.ADMIN_PASSWORD,
        process.env.JWT_SECRET
    )
    const legacyAttempt = invoke(authorizeRoles(['admin']),legacyToken)
    const staffAttempt = invoke(authorizeRoles(['staff','admin']),jwt.sign(
        {role:'staff'},
        process.env.JWT_SECRET
    ))

    assert.equal(legacyAttempt.nextCalled,true)
    assert.equal(legacyAttempt.request.auth.role,'admin')
    assert.equal(staffAttempt.nextCalled,true)
})
