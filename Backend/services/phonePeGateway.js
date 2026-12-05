import {createHash,timingSafeEqual} from 'node:crypto'

const SANDBOX_API = 'https://api-preprod.phonepe.com/apis/pg-sandbox'
const PRODUCTION_API = 'https://api.phonepe.com/apis/pg'
const PRODUCTION_IDENTITY = 'https://api.phonepe.com/apis/identity-manager'

let cachedToken
let tokenExpiresAt = 0
let pendingTokenRequest

export class PhonePeGatewayError extends Error {
    constructor(message,statusCode=502) {
        super(message)
        this.name = 'PhonePeGatewayError'
        this.statusCode = statusCode
    }
}

export const getPhonePeConfig = () => {
    const mode = process.env.PHONEPE_ENV || 'sandbox'
    if (!['sandbox','production'].includes(mode)) {
        throw new PhonePeGatewayError('PhonePe environment must be sandbox or production',500)
    }

    const requiredValues = [
        'PHONEPE_CLIENT_ID',
        'PHONEPE_CLIENT_SECRET',
        'PHONEPE_CLIENT_VERSION',
        'PHONEPE_FRONTEND_URL',
        'PHONEPE_WEBHOOK_USERNAME',
        'PHONEPE_WEBHOOK_PASSWORD',
    ]
    const missingValues = requiredValues.filter((key) => !process.env[key]?.trim())
    if (missingValues.length > 0) {
        throw new PhonePeGatewayError(
            `PhonePe is not configured. Set: ${missingValues.join(', ')}`,
            503
        )
    }

    let frontendUrl
    try {
        frontendUrl = new URL(process.env.PHONEPE_FRONTEND_URL)
    } catch {
        throw new PhonePeGatewayError('PHONEPE_FRONTEND_URL must be a valid absolute URL',500)
    }

    if (mode === 'production' && frontendUrl.protocol !== 'https:') {
        throw new PhonePeGatewayError('PhonePe production checkout requires an HTTPS frontend URL',500)
    }

    return {
        mode,
        apiBase:mode === 'production' ? PRODUCTION_API : SANDBOX_API,
        identityBase:mode === 'production' ? PRODUCTION_IDENTITY : SANDBOX_API,
        frontendUrl:frontendUrl.origin,
        clientId:process.env.PHONEPE_CLIENT_ID,
        clientSecret:process.env.PHONEPE_CLIENT_SECRET,
        clientVersion:process.env.PHONEPE_CLIENT_VERSION,
        merchantId:process.env.PHONEPE_MERCHANT_ID,
    }
}

const parseResponse = async (response) => {
    let payload
    try {
        payload = await response.json()
    } catch {
        throw new PhonePeGatewayError('PhonePe returned an invalid response')
    }
    if (!response.ok) {
        throw new PhonePeGatewayError(
            `PhonePe request failed (${response.status}): ${payload.message || payload.code || 'provider error'}`,
            response.status >= 400 && response.status < 500 ? response.status : 502
        )
    }
    return payload
}

const requestAccessToken = async (config) => {
    const url = new URL(`${config.identityBase}/v1/oauth/token`)
    const body = new URLSearchParams({
        client_id:config.clientId,
        client_version:config.clientVersion,
        client_secret:config.clientSecret,
        grant_type:'client_credentials',
    })

    let response
    try {
        response = await fetch(url,{
            method:'POST',
            headers:{'Content-Type':'application/x-www-form-urlencoded'},
            body,
            signal:AbortSignal.timeout(10000),
        })
    } catch (error) {
        console.error('PhonePe authorization request failed:',error.message)
        throw new PhonePeGatewayError('Could not connect to PhonePe authorization')
    }

    const payload = await parseResponse(response)
    if (typeof payload.access_token !== 'string' || !Number.isFinite(payload.expires_at)) {
        throw new PhonePeGatewayError('PhonePe authorization response is incomplete')
    }

    cachedToken = payload.access_token
    tokenExpiresAt = payload.expires_at * 1000
    return cachedToken
}

const getAccessToken = async (config) => {
    if (cachedToken && tokenExpiresAt - Date.now() > 60000) {
        return cachedToken
    }
    if (!pendingTokenRequest) {
        pendingTokenRequest = requestAccessToken(config).finally(() => {
            pendingTokenRequest = undefined
        })
    }
    return pendingTokenRequest
}

const phonePeRequest = async (path,options={}) => {
    const config = getPhonePeConfig()
    const accessToken = await getAccessToken(config)
    const headers = {
        Authorization:`O-Bearer ${accessToken}`,
        'Content-Type':'application/json',
        ...options.headers,
    }
    if (config.merchantId) {
        headers['X-MERCHANT-ID'] = config.merchantId
    }

    let response
    try {
        response = await fetch(new URL(`${config.apiBase}${path}`),{
            ...options,
            headers,
            signal:AbortSignal.timeout(10000),
        })
    } catch (error) {
        console.error('PhonePe API request failed:',error.message)
        throw new PhonePeGatewayError('Could not connect to PhonePe Payment Gateway')
    }
    return parseResponse(response)
}

export const initiatePhonePeCheckout = async ({merchantOrderId,amount}) => {
    const config = getPhonePeConfig()
    const redirectUrl = new URL('/payment-return',config.frontendUrl)
    redirectUrl.searchParams.set('merchantOrderId',merchantOrderId)

    return phonePeRequest('/checkout/v2/pay',{
        method:'POST',
        body:JSON.stringify({
            merchantOrderId,
            amount,
            expireAfter:1200,
            paymentFlow:{
                type:'PG_CHECKOUT',
                merchantUrls:{redirectUrl:redirectUrl.toString()},
            },
        }),
    })
}

export const getPhonePeOrderStatus = async (merchantOrderId) => (
    phonePeRequest(
        `/checkout/v2/order/${encodeURIComponent(merchantOrderId)}/status?details=false`,
        {method:'GET'}
    )
)

export const verifyPhonePeWebhookAuthorization = (authorization) => {
    const username = process.env.PHONEPE_WEBHOOK_USERNAME
    const password = process.env.PHONEPE_WEBHOOK_PASSWORD
    if (!username || !password || typeof authorization !== 'string') {
        return false
    }

    const expected = createHash('sha256')
        .update(`${username}:${password}`)
        .digest()
    const providedValue = authorization.replace(/^(sha256[\s=]*)/i,'').trim()
    if (!/^[\da-f]{64}$/i.test(providedValue)) {
        return false
    }

    const provided = Buffer.from(providedValue,'hex')
    return provided.length === expected.length && timingSafeEqual(provided,expected)
}

export const resetPhonePeTokenCache = () => {
    cachedToken = undefined
    tokenExpiresAt = 0
    pendingTokenRequest = undefined
}
