import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import test from 'node:test'
import {
    getPhonePeConfig,
    getPhonePeOrderStatus,
    initiatePhonePeCheckout,
    resetPhonePeTokenCache,
    verifyPhonePeWebhookAuthorization,
} from '../services/phonePeGateway.js'

const originalEnv = {
    PHONEPE_ENV:process.env.PHONEPE_ENV,
    PHONEPE_CLIENT_ID:process.env.PHONEPE_CLIENT_ID,
    PHONEPE_CLIENT_SECRET:process.env.PHONEPE_CLIENT_SECRET,
    PHONEPE_CLIENT_VERSION:process.env.PHONEPE_CLIENT_VERSION,
    PHONEPE_FRONTEND_URL:process.env.PHONEPE_FRONTEND_URL,
    PHONEPE_WEBHOOK_USERNAME:process.env.PHONEPE_WEBHOOK_USERNAME,
    PHONEPE_WEBHOOK_PASSWORD:process.env.PHONEPE_WEBHOOK_PASSWORD,
}

test.beforeEach(() => {
    process.env.PHONEPE_ENV = 'sandbox'
    process.env.PHONEPE_CLIENT_ID = 'sandbox-client'
    process.env.PHONEPE_CLIENT_SECRET = 'sandbox-secret'
    process.env.PHONEPE_CLIENT_VERSION = '1'
    process.env.PHONEPE_FRONTEND_URL = 'http://localhost:5173'
    process.env.PHONEPE_WEBHOOK_USERNAME = 'webhook-user'
    process.env.PHONEPE_WEBHOOK_PASSWORD = 'webhook-password'
    resetPhonePeTokenCache()
})

test.after(() => {
    for (const [key,value] of Object.entries(originalEnv)) {
        if (value === undefined) {
            delete process.env[key]
        } else {
            process.env[key] = value
        }
    }
    resetPhonePeTokenCache()
})

test('selects the documented PhonePe sandbox endpoints', () => {
    const config = getPhonePeConfig()
    assert.equal(config.apiBase,'https://api-preprod.phonepe.com/apis/pg-sandbox')
    assert.equal(config.identityBase,'https://api-preprod.phonepe.com/apis/pg-sandbox')
    assert.equal(config.frontendUrl,'http://localhost:5173')
})

test('rejects production checkout without an HTTPS return origin', () => {
    process.env.PHONEPE_ENV = 'production'
    assert.throws(() => getPhonePeConfig(),/requires an HTTPS frontend URL/)
})

test('verifies configured PhonePe SHA webhook authorization in constant time', () => {
    const expected = createHash('sha256')
        .update('webhook-user:webhook-password')
        .digest('hex')

    assert.equal(verifyPhonePeWebhookAuthorization(expected),true)
    assert.equal(verifyPhonePeWebhookAuthorization(`SHA256=${expected}`),true)
    assert.equal(verifyPhonePeWebhookAuthorization('0'.repeat(64)),false)
    assert.equal(verifyPhonePeWebhookAuthorization(undefined),false)
})

test('creates a hosted checkout using OAuth and the documented sandbox API paths', async () => {
    const originalFetch = globalThis.fetch
    const requests = []
    globalThis.fetch = async (url,options) => {
        requests.push({url:String(url),options})
        if (String(url).endsWith('/v1/oauth/token')) {
            return Response.json({
                access_token:'sandbox-access',
                expires_at:Math.floor(Date.now() / 1000) + 3600,
            })
        }
        return Response.json({
            state:'PENDING',
            redirectUrl:'https://mercury-uat.phonepe.com/transact/test',
        })
    }

    try {
        const result = await initiatePhonePeCheckout({
            merchantOrderId:'NX-1764931200000-507f1f77bcf86cd799439011',
            amount:1250,
        })
        assert.equal(result.state,'PENDING')
        assert.equal(
            requests[0].url,
            'https://api-preprod.phonepe.com/apis/pg-sandbox/v1/oauth/token'
        )
        assert.equal(
            requests[1].url,
            'https://api-preprod.phonepe.com/apis/pg-sandbox/checkout/v2/pay'
        )
        assert.equal(requests[1].options.headers.Authorization,'O-Bearer sandbox-access')
        const body = JSON.parse(requests[1].options.body)
        assert.equal(body.amount,1250)
        assert.equal(body.paymentFlow.type,'PG_CHECKOUT')
        assert.equal(
            new URL(body.paymentFlow.merchantUrls.redirectUrl).origin,
            'http://localhost:5173'
        )
    } finally {
        globalThis.fetch = originalFetch
        resetPhonePeTokenCache()
    }
})

test('queries payment status using the merchant order ID', async () => {
    const originalFetch = globalThis.fetch
    const requests = []
    globalThis.fetch = async (url,options) => {
        requests.push({url:String(url),options})
        if (String(url).endsWith('/v1/oauth/token')) {
            return Response.json({
                access_token:'sandbox-access',
                expires_at:Math.floor(Date.now() / 1000) + 3600,
            })
        }
        return Response.json({
            merchantOrderId:'NX-1764931200000-507f1f77bcf86cd799439011',
            state:'COMPLETED',
            amount:1250,
        })
    }

    try {
        const result = await getPhonePeOrderStatus(
            'NX-1764931200000-507f1f77bcf86cd799439011'
        )
        assert.equal(result.state,'COMPLETED')
        assert.equal(
            requests[1].url,
            'https://api-preprod.phonepe.com/apis/pg-sandbox/checkout/v2/order/NX-1764931200000-507f1f77bcf86cd799439011/status?details=false'
        )
    } finally {
        globalThis.fetch = originalFetch
        resetPhonePeTokenCache()
    }
})
