import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Home, Search, MapPin, Package, User, Shield, LogOut, ChevronRight, Menu, X } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { Button } from './ui'

const NAV = [
  { name: 'Home', to: '/Home', icon: Home },
  { name: 'Browse Items', to: '/Browse', icon: Search },
  { name: 'Office Info', to: '/Contact', icon: MapPin },
]

function Logo({ small }) {
  return (
    <div
      className={`${small ? 'w-8 h-8 rounded-lg' : 'w-9 h-9 rounded-xl'} bg-gradient-to-br from-slate-700 to-slate-900 flex items-center justify-center`}
    >
      <Package className={`${small ? 'w-4 h-4' : 'w-5 h-5'} text-white`} />
    </div>
  )
}

function UserMenu({ user, admin }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const navigate = useNavigate()
  const name = user.user_metadata?.full_name

  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false)
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  const logout = async () => {
    await supabase.auth.signOut()
    setOpen(false)
    navigate('/Home')
  }

  const item = 'flex items-center w-full rounded-sm px-2 py-1.5 text-sm hover:bg-slate-100 cursor-pointer'
  return (
    <div className="relative" ref={ref}>
      <Button variant="outline" className="rounded-xl border-slate-200" onClick={() => setOpen((o) => !o)}>
        <User className="w-4 h-4 sm:mr-2" />
        <span className="hidden sm:inline max-w-[180px] truncate">{name || user.email}</span>
      </Button>
      {open && (
        <div className="absolute right-0 mt-2 w-56 rounded-md border border-slate-200 bg-white p-1 shadow-md z-50">
          <div className="px-2 py-1.5">
            {name && <p className="text-sm font-medium text-slate-900">{name}</p>}
            <p className="text-xs text-slate-500 truncate">{user.email}</p>
          </div>
          <div className="-mx-1 my-1 h-px bg-slate-100" />
          <Link to="/MyItems" className={item} onClick={() => setOpen(false)}>
            <Package className="w-4 h-4 mr-2" />
            My Items
            <ChevronRight className="w-4 h-4 ml-auto text-slate-400" />
          </Link>
          {admin && (
            <Link to="/AdminDashboard" className={item} onClick={() => setOpen(false)}>
              <Shield className="w-4 h-4 mr-2" />
              Admin Dashboard
              <ChevronRight className="w-4 h-4 ml-auto text-slate-400" />
            </Link>
          )}
          <div className="-mx-1 my-1 h-px bg-slate-100" />
          <button onClick={logout} className={`${item} text-red-600`}>
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </button>
        </div>
      )}
    </div>
  )
}

export default function Layout() {
  const { user, admin } = useAuth()
  const [mobileOpen, setMobileOpen] = useState(false)
  const { pathname, search } = useLocation()

  // Braces matter: newer browsers make scrollTo return a Promise, and React would
  // try to call that as the effect's cleanup and crash the page.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname, search])

  const navClass = ({ isActive }) =>
    `inline-flex items-center h-10 px-4 rounded-xl text-sm font-medium transition-colors ${
      isActive ? 'bg-teal-50 text-teal-700' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
    }`

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-xl border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <Link to="/Home" className="flex items-center gap-2">
              <Logo />
              <span className="text-xl font-bold text-slate-900 hidden sm:block">CampusFind</span>
            </Link>
            <div className="hidden md:flex items-center gap-1">
              {NAV.map((n) => (
                <NavLink key={n.to} to={n.to} className={navClass}>
                  <n.icon className="w-4 h-4 mr-2" />
                  {n.name}
                </NavLink>
              ))}
            </div>
            <div className="flex items-center gap-3">
              {user ? (
                <UserMenu user={user} admin={admin} />
              ) : (
                <Link to="/Login">
                  <Button className="bg-teal-600 hover:bg-teal-700 rounded-xl">Sign In</Button>
                </Link>
              )}
              <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setMobileOpen((o) => !o)}>
                {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </Button>
            </div>
          </div>
        </div>
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="md:hidden border-t border-slate-100 bg-white overflow-hidden"
            >
              <div className="px-4 py-3 space-y-1">
                {NAV.map((n) => (
                  <NavLink
                    key={n.to}
                    to={n.to}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) => `${navClass({ isActive })} w-full`}
                  >
                    <n.icon className="w-4 h-4 mr-2" />
                    {n.name}
                  </NavLink>
                ))}
                {user && (
                  <NavLink to="/MyItems" onClick={() => setMobileOpen(false)} className={(s) => `${navClass(s)} w-full`}>
                    <Package className="w-4 h-4 mr-2" />
                    My Items
                  </NavLink>
                )}
                {admin && (
                  <NavLink to="/AdminDashboard" onClick={() => setMobileOpen(false)} className={(s) => `${navClass(s)} w-full`}>
                    <Shield className="w-4 h-4 mr-2" />
                    Admin Dashboard
                  </NavLink>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      <main className="pt-16 flex-1">
        <Outlet />
      </main>

      <footer className="bg-white border-t border-slate-100 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-2">
              <Logo small />
              <span className="font-semibold text-slate-900">CampusFind</span>
            </div>
            <p className="text-sm text-slate-500 text-center">
              © {new Date().getFullYear()} CampusFind. Helping reunite items with their owners.
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}
