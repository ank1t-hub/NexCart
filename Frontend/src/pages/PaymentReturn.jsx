import { useCallback, useContext, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import axios from 'axios'
import { ShopContext } from '../context/ShopContext'
import { Title } from '../components'

function PaymentReturn() {
  const [searchParams] = useSearchParams()
  const merchantOrderId = searchParams.get('merchantOrderId') || ''
  const {backendUrl,token,refreshCart,refreshProducts} = useContext(ShopContext)
  const isValidOrderId = /^NX-\d+-[\da-f-]{36}$/i.test(merchantOrderId)
  const [paymentStatus,setPaymentStatus] = useState(
    isValidOrderId && token ? 'checking' : 'error'
  )
  const [error,setError] = useState(
    !isValidOrderId
      ? 'The payment reference is invalid.'
      : !token
        ? 'Sign in with the account used to start this payment.'
        : ''
  )
  const [checking,setChecking] = useState(false)

  const requestStatus = useCallback(() => {
    return axios.get(
      `${backendUrl}/api/order/phonepe/${encodeURIComponent(merchantOrderId)}/status`,
      {headers:{token}}
    )
  },[backendUrl,merchantOrderId,token])

  const checkStatus = useCallback(async () => {
    if (!token || !isValidOrderId) return
    try {
      const response = await requestStatus()
      setError('')
      if (!response.data.success) {
        setPaymentStatus('error')
        setError(response.data.message || 'Unable to verify payment status')
        return
      }

      setPaymentStatus(response.data.paymentStatus)
      if (response.data.paymentStatus === 'paid') {
        await Promise.all([refreshCart(token),refreshProducts()])
      }
    } catch (requestError) {
      setPaymentStatus('error')
      setError(requestError.response?.data?.message || requestError.message)
    }
  },[isValidOrderId,refreshCart,refreshProducts,requestStatus,token])

  const onCheckStatus = async () => {
    setChecking(true)
    await checkStatus()
    setChecking(false)
  }

  useEffect(() => {
    if (!isValidOrderId || !token) return

    let active = true
    const loadStatus = async () => {
      try {
        const response = await requestStatus()
        if (!active) return
        setError('')
        if (!response.data.success) {
          setPaymentStatus('error')
          setError(response.data.message || 'Unable to verify payment status')
          return
        }

        setPaymentStatus(response.data.paymentStatus)
        if (response.data.paymentStatus === 'paid') {
          await Promise.all([refreshCart(token),refreshProducts()])
        }
      } catch (requestError) {
        if (!active) return
        setPaymentStatus('error')
        setError(requestError.response?.data?.message || requestError.message)
      }
    }

    loadStatus()
    return () => {
      active = false
    }
  },[isValidOrderId,refreshCart,refreshProducts,requestStatus,token])

  const content = {
    checking:{
      title:'Checking your payment',
      description:'We are verifying the payment directly with PhonePe.',
    },
    pending:{
      title:'Payment is still processing',
      description:'PhonePe has not confirmed the final status yet. You can check again shortly.',
    },
    paid:{
      title:'Payment confirmed',
      description:'PhonePe confirmed your payment and your order has been placed.',
    },
    failed:{
      title:'Payment was not completed',
      description:'The payment failed and reserved stock has been released. You can return to checkout and try again.',
    },
    expired:{
      title:'Payment session expired',
      description:'The payment session expired and reserved stock has been released. You can start checkout again.',
    },
    cancelled:{
      title:'Payment was cancelled',
      description:'The payment was cancelled and reserved stock has been released. You can return to checkout.',
    },
  }[paymentStatus] || {
    title:'Unable to verify payment',
    description:error || 'Sign in with the account used to start this payment, then check its status again.',
  }

  return (
    <main className='min-h-[55vh] pt-16 text-center'>
      <Title text1='PAYMENT' text2='STATUS' />
      <h1 className='mt-8 text-2xl font-medium'>{content.title}</h1>
      <p className='mx-auto mt-3 max-w-xl text-gray-600'>{error || content.description}</p>
      {merchantOrderId && <p className='mt-3 text-sm text-gray-500'>Reference: {merchantOrderId}</p>}

      {paymentStatus === 'pending' && (
        <button
          type='button'
          className='mt-7 border px-6 py-3 disabled:opacity-50'
          disabled={checking}
          onClick={onCheckStatus}
        >
          {checking ? 'CHECKING...' : 'CHECK PAYMENT STATUS'}
        </button>
      )}

      <div className='mt-7 flex justify-center gap-4'>
        {paymentStatus === 'paid' ? (
          <Link className='bg-black px-6 py-3 text-white' to='/orders'>VIEW ORDERS</Link>
        ) : (
          <Link className='border px-6 py-3' to={paymentStatus === 'pending' ? '/orders' : '/place-order'}>
            {paymentStatus === 'pending' ? 'VIEW ORDERS' : 'RETURN TO CHECKOUT'}
          </Link>
        )}
      </div>
    </main>
  )
}

export default PaymentReturn
