import React from 'react'
import {Navbar,Sidebar,Login} from "./components"
import {Routes,Route} from "react-router-dom"
import {Add,List,Orders} from "./pages"
import { useState } from 'react'
import {ToastContainer} from "react-toastify"
import "react-toastify/dist/ReactToastify.css"
import { useEffect } from 'react'

export const backendUrl = import.meta.env.VITE_BACKEND_URL //here we store our backend address
export const currency = '₹'

const App = () => {
  const [token,setToken] = useState(localStorage.getItem('token') || '')
  const [role,setRole] = useState(localStorage.getItem('role') || '')

  const updateSession = (newToken,newRole='') => {
    setToken(newToken)
    setRole(newRole)
  }

  useEffect(() => {
    if (token && role) {
      localStorage.setItem('token',token)
      localStorage.setItem('role',role)
    } else {
      localStorage.removeItem('token')
      localStorage.removeItem('role')
    }
  },[token,role])

  return (
    <div className='bg-gray-50 min-h-screen'>
      <ToastContainer/>
      {!token || !role ? <Login setToken={updateSession}/> :
      <>
        <Navbar setToken={updateSession}/>
        <hr />
        <div className='flex w-full'>
          <Sidebar role={role}/>
          <div className='w-[70%] mx-auto ml-[max(5vw,25px)] my-8 text-gray-600 text-base'>
              <Routes>
                  {role === 'admin' && <Route path='/add' element={<Add token={token}/>}/>}
                  <Route path='/list' element={<List token={token} role={role}/>}/>
                  <Route path='/orders' element={<Orders token={token}/>}/>
              </Routes>
          </div>
        </div>
      </>      
      }

    </div>
  )
}

export default App
