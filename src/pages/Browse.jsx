import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Search, SlidersHorizontal, X, Package } from 'lucide-react'
import { Button, Input, Select, Spinner } from '../components/ui'
import ItemCard from '../components/ItemCard'
import LoadError from '../components/LoadError'
import { listItems } from '../lib/api'
import { CATEGORIES, CATEGORY_EMOJI } from '../lib/constants'

const CATEGORY_OPTIONS = [
  { value: 'all', label: 'All Categories' },
  ...CATEGORIES.map((c) => ({ value: c, label: `${CATEGORY_EMOJI[c]} ${c[0].toUpperCase()}${c.slice(1)}` })),
]
const TYPE_OPTIONS = [
  { value: 'all', label: 'All Types' },
  { value: 'lost', label: '🔴 Lost Items' },
  { value: 'found', label: '🟢 Found Items' },
]
const STATUS_OPTIONS = [
  { value: 'all', label: 'All Statuses' },
  { value: 'open', label: '🟢 Open' },
  { value: 'claimed', label: '🟡 Claimed' },
  { value: 'returned', label: '🔵 Returned' },
]

export default function Browse() {
  const [params] = useSearchParams()
  const [filters, setFilters] = useState({
    search: '',
    type: params.get('type') || 'all',
    category: 'all',
    status: params.get('status') || 'all',
  })
  const [showFilters, setShowFilters] = useState(filters.type !== 'all' || filters.status !== 'all')
  const [items, setItems] = useState(null)
  const [failed, setFailed] = useState(false)

  const load = useCallback(() => {
    setFailed(false)
    setItems(null)
    listItems().then(setItems).catch(() => setFailed(true))
  }, [])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    setFilters((f) => ({ ...f, type: params.get('type') || 'all', status: params.get('status') || 'all' }))
  }, [params])

  const filtered = useMemo(() => {
    const q = filters.search.toLowerCase()
    return (items || []).filter(
      (i) =>
        (!q ||
          i.title?.toLowerCase().includes(q) ||
          i.description?.toLowerCase().includes(q) ||
          i.location?.toLowerCase().includes(q)) &&
        (filters.type === 'all' || i.type === filters.type) &&
        (filters.category === 'all' || i.category === filters.category) &&
        (filters.status === 'all' || i.status === filters.status),
    )
  }, [items, filters])

  const active = filters.type !== 'all' || filters.category !== 'all' || filters.status !== 'all'
  const set = (k) => (v) => setFilters((f) => ({ ...f, [k]: v }))

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      <div className="bg-white border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
            <h1 className="text-3xl font-bold text-slate-900 mb-2">Browse Items</h1>
            <p className="text-slate-600">Search through items collected by campus staff, students and security</p>
          </motion.div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8 space-y-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <Input
                placeholder="Search items..."
                value={filters.search}
                onChange={(e) => set('search')(e.target.value)}
                className="pl-12 h-12 rounded-xl"
              />
            </div>
            <Button
              variant="outline"
              onClick={() => setShowFilters((s) => !s)}
              className={`h-12 px-6 rounded-xl border-slate-200 ${showFilters ? 'bg-teal-50 border-teal-300 text-teal-700' : ''}`}
            >
              <SlidersHorizontal className="w-4 h-4 mr-2" />
              Filters
              {active && <span className="ml-2 w-2 h-2 rounded-full bg-teal-500" />}
            </Button>
          </div>
          {showFilters && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm"
            >
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">Type</label>
                  <Select value={filters.type} onChange={set('type')} options={TYPE_OPTIONS} className="h-11" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">Category</label>
                  <Select value={filters.category} onChange={set('category')} options={CATEGORY_OPTIONS} className="h-11" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">Status</label>
                  <Select value={filters.status} onChange={set('status')} options={STATUS_OPTIONS} className="h-11" />
                </div>
              </div>
              {active && (
                <div className="mt-4 pt-4 border-t border-slate-100">
                  <Button
                    variant="ghost"
                    onClick={() => setFilters((f) => ({ ...f, type: 'all', category: 'all', status: 'all' }))}
                  >
                    <X className="w-4 h-4 mr-2" />
                    Clear all filters
                  </Button>
                </div>
              )}
            </motion.div>
          )}
        </div>

        {!failed && items !== null && (
          <p className="text-sm text-slate-500 mb-6">
            Showing <span className="font-medium text-slate-900">{filtered.length}</span> items
          </p>
        )}

        {failed ? (
          <LoadError onRetry={load} />
        ) : items === null ? (
          <div className="flex items-center justify-center py-24">
            <Spinner />
          </div>
        ) : filtered.length > 0 ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filtered.map((item, i) => (
              <ItemCard key={item.id} item={item} index={i} />
            ))}
          </div>
        ) : (
          <div className="text-center py-24 bg-white rounded-2xl border border-slate-200">
            <Package className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <h3 className="text-xl font-medium text-slate-900 mb-2">No items found</h3>
            <p className="text-slate-500">Try adjusting your filters or search terms</p>
          </div>
        )}
      </div>
    </div>
  )
}
