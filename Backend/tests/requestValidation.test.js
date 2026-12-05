import assert from 'node:assert/strict'
import test from 'node:test'
import {validateBody} from '../middleware/RequestValidation.js'
import {orderStatusSchema,placeOrderSchema,registerSchema} from '../schemas/RequestSchemas.js'

const invoke = (schema,body) => {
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
    const request = {body}
    validateBody(schema)(request,response,() => {
        nextCalled = true
    })
    return {request,response,nextCalled}
}

test('body validation trims and normalizes user registration input', () => {
    const {request,nextCalled} = invoke(registerSchema,{
        name:'  Ankit  ',
        email:'  ankit@example.com ',
        password:'correct-horse',
        role:'admin',
    })

    assert.equal(nextCalled,true)
    assert.deepEqual(request.body,{
        name:'Ankit',
        email:'ankit@example.com',
        password:'correct-horse',
    })
})

test('body validation rejects malformed orders before controller execution', () => {
    const {response,nextCalled} = invoke(placeOrderSchema,{
        address:{},
        items:[{productId:'bad-id',size:'',quantity:0}],
    })

    assert.equal(nextCalled,false)
    assert.equal(response.statusCode,400)
    assert.equal(response.payload.success,false)
    assert.ok(response.payload.errors.length > 0)
})

test('order schema strips client-supplied prices and user identity', () => {
    const {request,nextCalled} = invoke(placeOrderSchema,{
        userId:'client-controlled',
        address:{
            firstName:'Ankit',
            lastName:'Singh',
            email:'ankit@example.com',
            street:'1 Main Street',
            city:'Delhi',
            state:'Delhi',
            zipcode:'110001',
            country:'India',
            phone:'9999999999',
        },
        items:[{
            productId:'507f1f77bcf86cd799439011',
            size:'M',
            quantity:2,
            price:0.01,
        }],
    })

    assert.equal(nextCalled,true)
    assert.equal('userId' in request.body,false)
    assert.equal('price' in request.body.items[0],false)
})

test('order status validation rejects unrecognized state changes', () => {
    const {response,nextCalled} = invoke(orderStatusSchema,{
        orderId:'507f1f77bcf86cd799439011',
        status:'Payment Pending',
    })

    assert.equal(nextCalled,false)
    assert.equal(response.statusCode,400)
})
