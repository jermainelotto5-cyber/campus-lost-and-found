import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Package, Plus, MapPin, Calendar, Eye, Clock, CheckCircle, PackageCheck, XCircle } from 'lucide-react'
import { Badge, Button, Card, PageLoader, Spinner, Tabs } from '../components/ui'
import { useAuth } from '../lib/auth'
import { listClaims, listItems } from '../lib/api'
import { CATEGORY_EMOJI } from '../lib/constants'
import { formatDate } from '../lib/format'

const STATUS = {
  open: { color: 'bg-emerald-100 text-emerald-700', icon: Clock },
  claimed: { color: 'bg-amber-100 text-amber-700', icon: CheckCircle },
  returned: { color: 'bg-blue-100 text-blue-700', icon: PackageCheck },
  expired: { color: 'bg-slate-100 text-slate-500', icon: XCircle },
}
const CLAIM_COLOR = {
  pending: 'bg-amber-100 text-amber-700',
  approved: 'bg-green-100 text-green-700',
  rejected: 'bg-red-100 text-red-700',
}

export default function MyItems() {
  const { user, admin, loading } = useAuth()
  const [tab, setTab] = useState('all')
  const [items, setItems] = useState(null)
  const [claims, setClaims] = useState([])

  useEffect(() => {
    if (!user) return
    listItems(admin).then(setItems).catch(() => setItems([]))
    listClaims({ userId: user.id }).then(setClaims).catch(() => {})
  }, [user, admin])

  if (loading) return <PageLoader />
  if (!user) return <Navigate to="/Login?next=/MyItems" replace />

  const itemById = (id) => items?.find((i) => i.id === id)
  const shown = (items || []).filter((i) => tab === 'all' || i.type === tab)

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      <div className="bg-white border-b border-slate-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
              <h1 className="text-3xl font-bold text-slate-900 mb-2">My Items</h1>
              <p className="text-slate-600">All lost and found items on campus</p>
            </motion.div>
            {admin && (
              <Link to="/ReportItem">
                <Button className="bg-teal-600 hover:bg-teal-700 rounded-xl">
                  <Plus className="w-4 h-4 mr-2" />
                  Report New Item
                </Button>
              </Link>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Tabs
          className="mb-8 rounded-xl"
          value={tab}
          onChange={setTab}
          tabs={[
            { value: 'all', label: 'All Items' },
            { value: 'lost', label: 'Lost' },
            { value: 'found', label: 'Found' },
            { value: 'claims', label: `My Claims (${claims.length})` },
          ]}
        />

        {items === null ? (
          <div className="flex items-center justify-center py-24">
            <Spinner />
          </div>
        ) : tab === 'claims' ? (
          claims.length === 0 ? (
            <Empty title="No claims yet" text="When you claim an item, you can follow its status here" />
          ) : (
            <div className="space-y-4">
              {claims.map((c) => {
                const item = itemById(c.item_id)
                return (
                  <Card key={c.id} className="p-5">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <Badge className={CLAIM_COLOR[c.status]}>{c.status}</Badge>
                      <span className="text-xs text-slate-500">{formatDate(c.created_at, 'MMM d, yyyy h:mm a')}</span>
                    </div>
                    <h3 className="text-lg font-semibold text-slate-900 mb-1">Claim for: {item?.title || 'Removed item'}</h3>
                    <p className="text-sm text-slate-600 mb-3 line-clamp-2">{c.message}</p>
                    {c.status === 'approved' && (
                      <p className="text-sm text-green-700 mb-3">Approved — visit the Lost &amp; Found Office with your student ID to collect it.</p>
                    )}
                    {item && (
                      <Link to={`/ItemDetails?id=${item.id}`}>
                        <Button variant="outline" size="sm" className="rounded-lg">
                          <Eye className="w-4 h-4 mr-2" />
                          View Item
                        </Button>
                      </Link>
                    )}
                  </Card>
                )
              })}
            </div>
          )
        ) : shown.length > 0 ? (
          <div className="space-y-4">
            {shown.map((item, i) => {
              const Icon = STATUS[item.status]?.icon || Clock
              return (
                <motion.div key={item.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 10) * 0.05 }}>
                  <Card className="overflow-hidden hover:shadow-lg transition-shadow">
                    <div className="flex flex-col md:flex-row">
                      <div className="w-full md:w-48 h-48 md:h-auto bg-slate-100 flex-shrink-0">
                        {item.image_url ? (
                          <img src={item.image_url} alt={item.title} loading="lazy" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <span className="text-5xl">{CATEGORY_EMOJI[item.category] || '📦'}</span>
                          </div>
                        )}
                      </div>
                      <div className="flex-1 p-6">
                        <div className="flex flex-wrap gap-2 mb-2">
                          <Badge className={item.type === 'lost' ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'}>{item.type}</Badge>
                          <Badge className={STATUS[item.status]?.color}>
                            <Icon className="w-3 h-3 mr-1" />
                            {item.status}
                          </Badge>
                        </div>
                        <h3 className="text-xl font-semibold text-slate-900 mb-2">{item.title}</h3>
                        <p className="text-slate-600 mb-4 line-clamp-2">{item.description || 'No description provided'}</p>
                        <div className="flex flex-wrap gap-4 text-sm text-slate-500 mb-4">
                          <div className="flex items-center gap-1"><MapPin className="w-4 h-4" />{item.location}</div>
                          <div className="flex items-center gap-1"><Calendar className="w-4 h-4" />{formatDate(item.date) || 'Unknown date'}</div>
                        </div>
                        <Link to={`/ItemDetails?id=${item.id}`}>
                          <Button variant="outline" size="sm" className="rounded-lg">
                            <Eye className="w-4 h-4 mr-2" />
                            View Details
                          </Button>
                        </Link>
                      </div>
                    </div>
                  </Card>
                </motion.div>
              )
            })}
          </div>
        ) : (
          <Empty title="No items yet" text="Check back later for lost and found items" />
        )}
      </div>
    </div>
  )
}

function Empty({ title, text }) {
  return (
    <div className="text-center py-24 bg-white rounded-2xl border border-slate-200">
      <Package className="w-16 h-16 text-slate-300 mx-auto mb-4" />
      <h3 className="text-xl font-medium text-slate-900 mb-2">{title}</h3>
      <p className="text-slate-500">{text}</p>
    </div>
  )
}
