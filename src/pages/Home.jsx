import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Package, Search, MapPin, CheckCircle, MessageSquare, Building2, ArrowRight } from 'lucide-react'
import { Button } from '../components/ui'
import ItemCard from '../components/ItemCard'
import LoadError from '../components/LoadError'
import { listItems } from '../lib/api'

function StatCard({ icon: Icon, label, value, color, delay, to }) {
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay, duration: 0.5 }}>
      <Link to={to}>
        <div className="bg-white rounded-2xl p-4 sm:p-6 border border-slate-100 shadow-sm hover:shadow-lg cursor-pointer hover:scale-105 transition-all">
          <div className="flex items-center gap-3 sm:gap-4">
            <div className={`w-12 h-12 sm:w-14 sm:h-14 rounded-xl flex items-center justify-center flex-shrink-0 ${color}`}>
              <Icon className="w-6 h-6 sm:w-7 sm:h-7" />
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-bold text-slate-900">{value}</p>
              <p className="text-sm text-slate-500">{label}</p>
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  )
}

const STEPS = [
  {
    icon: Search,
    title: 'Browse',
    description: 'Search through items collected by campus staff, students and security',
    color: 'bg-teal-100 text-teal-600',
  },
  {
    icon: MessageSquare,
    title: 'Claim',
    description: 'Submit a claim online with proof of ownership details',
    color: 'bg-emerald-100 text-emerald-600',
  },
  {
    icon: Building2,
    title: 'Collect',
    description: 'Visit the Lost & Found Office to verify and collect your item',
    color: 'bg-cyan-100 text-cyan-600',
  },
]

export default function Home() {
  const [items, setItems] = useState([])
  const [failed, setFailed] = useState(false)

  const load = useCallback(() => {
    setFailed(false)
    listItems().then(setItems).catch(() => setFailed(true))
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const stats = {
    total: items.length,
    lost: items.filter((i) => i.type === 'lost').length,
    found: items.filter((i) => i.type === 'found').length,
    returned: items.filter((i) => i.status === 'returned').length,
  }
  const recent = items.filter((i) => i.status === 'open').slice(0, 6)

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-slate-700 via-slate-800 to-slate-900" />
        <div className="absolute inset-0 opacity-30">
          <div className="absolute top-20 left-20 w-72 h-72 bg-white/20 rounded-full blur-3xl" />
          <div className="absolute bottom-20 right-20 w-96 h-96 bg-slate-500/20 rounded-full blur-3xl" />
        </div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 lg:py-32">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }} className="text-center">
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white mb-6 leading-tight">
              Lost Something?
              <br />
              <span className="text-slate-200">Check Our Office Collection</span>
            </h1>
            <p className="text-lg sm:text-xl text-slate-100 max-w-2xl mx-auto mb-10">
              Browse items collected by campus security, student and staff. Find your item online, then visit the Lost
              &amp; Found Office to claim it.
            </p>
          </motion.div>
        </div>
      </section>

      <section className="relative -mt-16 z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard icon={Package} label="Total Items" value={stats.total} color="bg-slate-100 text-slate-600" delay={0} to="/Browse" />
          <StatCard icon={Search} label="Lost Items" value={stats.lost} color="bg-rose-100 text-rose-600" delay={0.1} to="/Browse?type=lost" />
          <StatCard icon={MapPin} label="Found Items" value={stats.found} color="bg-emerald-100 text-emerald-600" delay={0.2} to="/Browse?type=found" />
          <StatCard icon={CheckCircle} label="Returned" value={stats.returned} color="bg-blue-100 text-blue-600" delay={0.3} to="/Browse?status=returned" />
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <motion.div initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 mb-4">How It Works</h2>
          <p className="text-lg text-slate-600 max-w-2xl mx-auto">A simple three-step process to reunite you with your belongings</p>
        </motion.div>
        <div className="grid md:grid-cols-3 gap-8">
          {STEPS.map((s, i) => (
            <motion.div
              key={s.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="bg-white rounded-2xl p-8 border border-slate-100 shadow-sm hover:shadow-xl transition-shadow text-center"
            >
              <div className={`w-16 h-16 rounded-2xl flex items-center justify-center ${s.color} mx-auto mb-6`}>
                <s.icon className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-semibold text-slate-900 mb-3">{s.title}</h3>
              <p className="text-slate-600">{s.description}</p>
            </motion.div>
          ))}
        </div>
      </section>

      <section className="bg-slate-50 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-12">
            <div>
              <h2 className="text-3xl font-bold text-slate-900 mb-2">Recent Items</h2>
              <p className="text-slate-600">Latest lost and found reports from campus</p>
            </div>
            <Link to="/Browse">
              <Button variant="outline" className="rounded-xl">
                View All <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
          </div>
          {failed ? (
            <LoadError onRetry={load} />
          ) : recent.length > 0 ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {recent.map((item, i) => (
                <ItemCard key={item.id} item={item} index={i} />
              ))}
            </div>
          ) : (
            <div className="text-center py-16 bg-white rounded-2xl border border-slate-200">
              <Package className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <h3 className="text-xl font-medium text-slate-900 mb-2">No items currently</h3>
              <p className="text-slate-500 mb-6">Check back later or contact the Lost &amp; Found Office</p>
              <Link to="/Contact">
                <Button className="bg-teal-600 hover:bg-teal-700 rounded-xl">
                  <MapPin className="w-4 h-4 mr-2" /> Office Info
                </Button>
              </Link>
            </div>
          )}
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          className="bg-gradient-to-br from-slate-700 to-slate-900 rounded-3xl p-8 sm:p-12 lg:p-16 text-center relative overflow-hidden"
        >
          <div className="absolute inset-0 opacity-30">
            <div className="absolute top-0 left-1/4 w-64 h-64 bg-white/20 rounded-full blur-3xl" />
            <div className="absolute bottom-0 right-1/4 w-64 h-64 bg-slate-500/20 rounded-full blur-3xl" />
          </div>
          <div className="relative">
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">Lost &amp; Found Office</h2>
            <p className="text-lg text-slate-200 max-w-2xl mx-auto mb-8">
              Located in the faculty of innovation, Room 105. Open Monday-Friday, 9 AM - 5 PM. Bring your student ID
              when claiming items.
            </p>
            <Link to="/Contact">
              <Button size="lg" className="h-14 px-10 bg-white !text-slate-700 hover:bg-slate-100 rounded-xl text-lg font-medium">
                Get Directions <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </Link>
          </div>
        </motion.div>
      </section>
    </div>
  )
}
