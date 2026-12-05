import React, { useContext, useEffect, useState } from 'react'
import axios from 'axios'
import { toast } from 'react-toastify'
import { ShopContext } from '../context/ShopContext'
import { assets } from '../assets/frontend_assets/assets'
import { Title,ProductItems } from '../components'

const pageSize = 12

function Collection() {
  const {backendUrl,search,showSearch} = useContext(ShopContext)
  const [showFilter,setShowFilter] = useState(false)
  const [filterProducts,setFilterProducts] = useState([])
  const [category,setCategory] = useState([])
  const [subCategory,setSubCategory] = useState([])
  const [sortType,setSortType] = useState('newest')
  const [minPrice,setMinPrice] = useState('')
  const [maxPrice,setMaxPrice] = useState('')
  const [page,setPage] = useState(1)
  const [totalPages,setTotalPages] = useState(0)
  const [loading,setLoading] = useState(true)

  const toggleOption = (setOptions,value) => {
    setPage(1)
    setOptions((current) => (
      current.includes(value)
        ? current.filter((option) => option !== value)
        : [...current,value]
    ))
  }

  useEffect(() => {
    const controller = new AbortController()
    const timeout = setTimeout(async () => {
      const params = new URLSearchParams({
        page:String(page),
        limit:String(pageSize),
        sort:sortType,
      })
      if (showSearch && search.trim()) params.set('q',search.trim())
      if (category.length) params.set('category',category.join(','))
      if (subCategory.length) params.set('subCategory',subCategory.join(','))
      if (minPrice) params.set('minPrice',minPrice)
      if (maxPrice) params.set('maxPrice',maxPrice)

      setLoading(true)
      try {
        const response = await axios.get(
          `${backendUrl}/api/product/search?${params.toString()}`,
          {signal:controller.signal}
        )
        if (response.data.success) {
          setFilterProducts(response.data.products)
          setTotalPages(response.data.pagination.totalPages)
        } else {
          toast.error(response.data.message)
          setFilterProducts([])
          setTotalPages(0)
        }
      } catch (error) {
        if (!axios.isCancel(error)) {
          toast.error(error.response?.data?.message || error.message)
          setFilterProducts([])
          setTotalPages(0)
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    },300)

    return () => {
      clearTimeout(timeout)
      controller.abort()
    }
  },[backendUrl,search,showSearch,category,subCategory,minPrice,maxPrice,sortType,page])

  const updatePrice = (setter,value) => {
    setter(value)
    setPage(1)
  }

  return (
    <div className='flex flex-col sm:flex-row gap-1 sm:gap-10 pt-10 mb-10 border-t border-gray-400'>
      <div className='min-w-60'>
        <button
          type='button'
          onClick={() => setShowFilter(!showFilter)}
          className='my-2 text-xl flex items-center cursor-pointer gap-2'
        >
          FILTERS
          <img className={`h-3 sm:hidden ${showFilter ? 'rotate-90' : 'rotate-0'}`} src={assets.dropdown_icon} alt='' />
        </button>
        <div className={`border border-gray-300 pl-5 py-3 my-5 ${showFilter ? '' : 'hidden'} sm:block`}>
          <p className='mb-3 text-sm font-medium'>CATEGORIES</p>
          <div className='flex flex-col gap-2 text-sm font-light text-gray-700'>
            {['Men','Women','Kids'].map((option) => (
              <label className='flex gap-2' key={option}>
                <input
                  className='w-3'
                  type='checkbox'
                  value={option}
                  checked={category.includes(option)}
                  onChange={() => toggleOption(setCategory,option)}
                />
                {option}
              </label>
            ))}
          </div>
        </div>
        <div className={`border border-gray-300 pl-5 py-3 mt-6 ${showFilter ? '' : 'hidden'} sm:block`}>
          <p className='mb-3 text-sm font-medium'>TYPE</p>
          <div className='flex flex-col gap-2 text-sm font-light text-gray-700'>
            {['Topwear','Bottomwear','Winterwear'].map((option) => (
              <label className='flex gap-2' key={option}>
                <input
                  className='w-3'
                  type='checkbox'
                  value={option}
                  checked={subCategory.includes(option)}
                  onChange={() => toggleOption(setSubCategory,option)}
                />
                {option}
              </label>
            ))}
          </div>
        </div>
        <div className={`border border-gray-300 pl-5 py-3 mt-6 ${showFilter ? '' : 'hidden'} sm:block`}>
          <p className='mb-3 text-sm font-medium'>PRICE RANGE</p>
          <div className='flex gap-2 pr-4'>
            <input
              aria-label='Minimum price'
              className='w-1/2 border px-2 py-1'
              type='number'
              min='0'
              step='0.01'
              placeholder='Min'
              value={minPrice}
              onChange={(event) => updatePrice(setMinPrice,event.target.value)}
            />
            <input
              aria-label='Maximum price'
              className='w-1/2 border px-2 py-1'
              type='number'
              min='0'
              step='0.01'
              placeholder='Max'
              value={maxPrice}
              onChange={(event) => updatePrice(setMaxPrice,event.target.value)}
            />
          </div>
        </div>
      </div>
      <div className='flex-1'>
        <div className='flex justify-between items-center text-base sm:text-2xl mb-4'>
          <Title text1='ALL' text2='COLLECTIONS' />
          <select
            aria-label='Sort products'
            value={sortType}
            onChange={(event) => {
              setSortType(event.target.value)
              setPage(1)
            }}
            className='border-2 border-gray-300 text-sm sm:text-lg px-2'
          >
            <option value='newest'>Sort by: Newest</option>
            <option value='price_asc'>Sort by: Low to High</option>
            <option value='price_desc'>Sort by: High to Low</option>
          </select>
        </div>
        {loading ? (
          <p role='status' className='py-8 text-center text-gray-500'>Loading products...</p>
        ) : filterProducts.length ? (
          <>
            <div className='grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 gap-y-6'>
              {filterProducts.map((item) => (
                <ProductItems key={item._id} name={item.name} id={item._id} price={item.price} image={item.image} />
              ))}
            </div>
            {totalPages > 1 && (
              <nav className='flex justify-center items-center gap-4 mt-8' aria-label='Product pages'>
                <button
                  type='button'
                  className='border px-3 py-1 disabled:opacity-40'
                  disabled={page <= 1}
                  onClick={() => setPage((current) => current - 1)}
                >
                  Previous
                </button>
                <span>Page {page} of {totalPages}</span>
                <button
                  type='button'
                  className='border px-3 py-1 disabled:opacity-40'
                  disabled={page >= totalPages}
                  onClick={() => setPage((current) => current + 1)}
                >
                  Next
                </button>
              </nav>
            )}
          </>
        ) : (
          <p className='py-8 text-center text-gray-500'>No products match these filters.</p>
        )}
      </div>
    </div>
  )
}

export default Collection
