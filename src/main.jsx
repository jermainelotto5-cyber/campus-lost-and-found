import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Toaster } from 'sonner'
import './index.css'
import { AuthProvider } from './lib/auth'
import Layout from './components/Layout'
import Home from './pages/Home'
import Browse from './pages/Browse'
import ItemDetails from './pages/ItemDetails'
import Contact from './pages/Contact'
import MyItems from './pages/MyItems'
import AdminDashboard from './pages/AdminDashboard'
import ReportItem from './pages/ReportItem'
import Login from './pages/Login'
import NotFound from './pages/NotFound'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<Navigate to="/Home" replace />} />
            <Route path="/Home" element={<Home />} />
            <Route path="/Browse" element={<Browse />} />
            <Route path="/ItemDetails" element={<ItemDetails />} />
            <Route path="/Contact" element={<Contact />} />
            <Route path="/MyItems" element={<MyItems />} />
            <Route path="/AdminDashboard" element={<AdminDashboard />} />
            <Route path="/ReportItem" element={<ReportItem />} />
            <Route path="/Login" element={<Login />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </BrowserRouter>
      <Toaster position="bottom-right" richColors />
    </AuthProvider>
  </React.StrictMode>,
)
