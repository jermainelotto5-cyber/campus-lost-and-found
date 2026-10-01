import { useCallback, useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { toast } from 'sonner'
import { Shield, Search, MapPin, Calendar, User, Pencil, Eye, Trash2, CheckCircle, XCircle, Inbox } from 'lucide-react'
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, ConfirmDialog, Dialog, Input, PageLoader, Select, Spinner, Tabs } from '../components/ui'
import ItemForm from '../components/ItemForm'
import AccessDenied from '../components/AccessDenied'
import { useAuth } from '../lib/auth'
import { createItem, deleteItem, listClaims, listItems, updateClaim, updateItem } from '../lib/api'
import { CATEGORY_EMOJI, EMPTY_ITEM, STATUS_BADGE_SOLID } from '../lib/constants'
import { formatDate } from '../lib/format'

const STATUS_OPTIONS = ['open', 'claimed', 'returned', 'expired'].map((s) => ({ value: s, label: s[0].toUpperCase() + s.slice(1) }))
const VIS_ON = 'h-7 px-2 text-xs bg-amber-50 text-amber-700 border-amber-300 hover:bg-amber-100'
const VIS_OFF = 'h-7 px-2 text-xs bg-slate-50 text-slate-600 border-slate-300 hover:bg-slate-100'
const openItem = (id) => window.open(`/ItemDetails?id=${id}`, '_blank')

export default function AdminDashboard() {
  const { user, admin, loading } = useAuth()
  const [items, setItems] = useState(null)
  const [claims, setClaims] = useState([])
  const [tab, setTab] = useState('items')
  const [search, setSearch] = useState('')
  const [newItem, setNewItem] = useState(EMPTY_ITEM)
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState(null)
  const [saving, setSaving] = useState(false)
  const [toDelete, setToDelete] = useState(null)

  const refresh = useCallback(async () => {
    try {
      const [i, c] = await Promise.all([listItems(true), listClaims()])
      setItems(i)
      setClaims(c)
    } catch (err) {
      toast.error(err.message)
      setItems([])
    }
  }, [])

  useEffect(() => {
    if (admin) refresh()
  }, [admin, refresh])

  if (loading) return <PageLoader />
  if (!user || !admin) return <AccessDenied />
  if (items === null) return <PageLoader />

  const patchItem = async (id, patch, msg = 'Item updated successfully') => {
    setItems((list) => list.map((i) => (i.id === id ? { ...i, ...patch } : i)))
    try {
      await updateItem(id, patch)
      toast.success(msg)
    } catch (err) {
      toast.error(err.message)
      refresh()
    }
  }

  const setClaimStatus = async (claim, status) => {
    try {
      await updateClaim(claim.id, { status })
      if (status === 'approved') await updateItem(claim.item_id, { status: 'claimed' })
      toast.success('Claim updated successfully')
      refresh()
    } catch (err) {
      toast.error(err.message)
    }
  }

  const add = async () => {
    setAdding(true)
    try {
      await createItem(newItem, user)
      setNewItem(EMPTY_ITEM)
      setTab('items')
      toast.success('Item added successfully')
      refresh()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setAdding(false)
    }
  }

  const saveEdit = async () => {
    setSaving(true)
    try {
      await updateItem(editing.id, editing)
      setEditing(null)
      toast.success('Item updated successfully')
      refresh()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setSaving(false)
    }
  }

  const remove = async (id) => {
    try {
      await deleteItem(id)
      toast.success('Item deleted successfully')
      refresh()
    } catch (err) {
      toast.error(err.message)
    }
  }

  const stats = {
    total: items.length,
    open: items.filter((i) => i.status === 'open').length,
    pending: claims.filter((c) => c.status === 'pending').length,
    returned: items.filter((i) => i.status === 'returned').length,
  }
  const q = search.toLowerCase()
  const shown = items.filter(
    (i) =>
      !q ||
      i.title?.toLowerCase().includes(q) ||
      i.location?.toLowerCase().includes(q) ||
      i.category?.toLowerCase().includes(q) ||
      i.description?.toLowerCase().includes(q),
  )
  const itemById = (id) => items.find((i) => i.id === id)

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      <div className="bg-white border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-teal-600 to-emerald-600 flex items-center justify-center">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-slate-900">Admin Dashboard</h1>
              <p className="text-slate-600">Manage lost &amp; found items and claims</p>
            </div>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              ['Total Items', stats.total, 'text-slate-900'],
              ['Open Items', stats.open, 'text-emerald-600'],
              ['Pending Claims', stats.pending, 'text-amber-600'],
              ['Returned', stats.returned, 'text-blue-600'],
            ].map(([label, n, color]) => (
              <Card key={label} className="border-0">
                <CardContent className="p-4 pt-4">
                  <p className="text-sm text-slate-500">{label}</p>
                  <p className={`text-2xl font-bold ${color}`}>{n}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Tabs
          className="mb-6"
          value={tab}
          onChange={setTab}
          tabs={[
            { value: 'items', label: 'Items Management' },
            { value: 'claims', label: `Claims Review (${stats.pending})` },
            { value: 'add', label: '+ Add Item' },
          ]}
        />

        {tab === 'items' && (
          <>
            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input placeholder="Search items by title, location, category..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
            </div>
            <div className="space-y-4">
              {shown.map((item, idx) => (
                <motion.div key={item.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(idx, 10) * 0.05 }}>
                  <Card className="overflow-hidden hover:shadow-md transition-shadow">
                    <div className="flex flex-col md:flex-row">
                      <div className="w-full md:w-32 h-32 md:h-auto bg-slate-100 flex-shrink-0 cursor-pointer" onClick={() => openItem(item.id)}>
                        {item.image_url ? (
                          <img src={item.image_url} alt={item.title} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <span className="text-3xl">{CATEGORY_EMOJI[item.category]}</span>
                          </div>
                        )}
                      </div>
                      <div className="flex-1 p-4 min-w-0">
                        <div className="flex flex-wrap items-start justify-between gap-4 mb-3">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2 mb-2">
                              <Badge className={item.type === 'lost' ? 'bg-rose-500 text-white' : 'bg-emerald-500 text-white'}>{item.type}</Badge>
                              <Badge className={STATUS_BADGE_SOLID[item.status]}>{item.status}</Badge>
                              <span className="text-xs text-slate-500">{CATEGORY_EMOJI[item.category]} {item.category}</span>
                            </div>
                            <h3 className="text-lg font-semibold text-slate-900 cursor-pointer hover:text-teal-600 transition-colors" onClick={() => openItem(item.id)}>
                              {item.title}
                            </h3>
                          </div>
                          <div className="flex flex-col gap-2 items-start md:items-end">
                            <div className="flex gap-1">
                              <Button size="sm" variant="outline"
                                className={item.type === 'lost' ? 'bg-rose-500 hover:bg-rose-600 text-white h-7 px-2 text-xs border-rose-500' : 'h-7 px-2 text-xs text-rose-600 border-rose-200 hover:bg-rose-50'}
                                onClick={() => patchItem(item.id, { type: 'lost' })}>Lost</Button>
                              <Button size="sm" variant="outline"
                                className={item.type === 'found' ? 'bg-emerald-500 hover:bg-emerald-600 text-white h-7 px-2 text-xs border-emerald-500' : 'h-7 px-2 text-xs text-emerald-600 border-emerald-200 hover:bg-emerald-50'}
                                onClick={() => patchItem(item.id, { type: 'found' })}>Found</Button>
                              <Button size="sm" variant="outline"
                                className={item.status === 'returned' ? 'bg-blue-500 hover:bg-blue-600 text-white h-7 px-2 text-xs border-blue-500' : 'h-7 px-2 text-xs text-blue-600 border-blue-200 hover:bg-blue-50'}
                                onClick={() => patchItem(item.id, { status: 'returned' })}>Returned</Button>
                            </div>
                            <div className="flex gap-1 flex-wrap md:justify-end">
                              <Button size="sm" variant="outline" title="Toggle visibility of Lost/Found By info"
                                className={item.contact_visibility === 'public' ? VIS_ON : VIS_OFF}
                                onClick={() => patchItem(item.id, { contact_visibility: item.contact_visibility === 'public' ? 'admin_only' : 'public' })}>
                                {item.contact_visibility === 'public' ? '🌐' : '🔒'} {item.type === 'lost' ? 'Lost By' : 'Found By'}
                              </Button>
                              {item.status === 'returned' && (
                                <Button size="sm" variant="outline" title="Toggle visibility of Returned To info"
                                  className={item.returned_visibility === 'public' ? VIS_ON : VIS_OFF}
                                  onClick={() => patchItem(item.id, { returned_visibility: item.returned_visibility === 'public' ? 'admin_only' : 'public' })}>
                                  {item.returned_visibility === 'public' ? '🌐' : '🔒'} Returned To
                                </Button>
                              )}
                            </div>
                            <Select className="w-32 h-9" value={item.status} onChange={(s) => patchItem(item.id, { status: s })} options={STATUS_OPTIONS} />
                          </div>
                        </div>
                        <p className="text-sm text-slate-600 mb-3 line-clamp-2">{item.description}</p>
                        <div className="flex flex-wrap gap-4 text-xs text-slate-500 mb-3">
                          <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{item.location}</span>
                          <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />{formatDate(item.date) || 'Unknown'}</span>
                          {item.created_by && <span className="flex items-center gap-1"><User className="w-3 h-3" />{item.created_by}</span>}
                        </div>
                        <div className="flex gap-2">
                          <Button variant="outline" size="sm" onClick={() => setEditing({ ...EMPTY_ITEM, ...nullsToEmpty(item) })}>
                            <Pencil className="w-3 h-3 mr-1" />Edit
                          </Button>
                          <Button variant="outline" size="sm" onClick={() => openItem(item.id)}>
                            <Eye className="w-3 h-3 mr-1" />View
                          </Button>
                          <Button variant="outline" size="sm" className="text-red-600 hover:bg-red-50" onClick={() => setToDelete(item)}>
                            <Trash2 className="w-3 h-3 mr-1" />Delete
                          </Button>
                        </div>
                      </div>
                    </div>
                  </Card>
                </motion.div>
              ))}
              {shown.length === 0 && <p className="text-center text-slate-500 py-12">No items found</p>}
            </div>
          </>
        )}

        {tab === 'claims' &&
          (claims.length === 0 ? (
            <Card>
              <CardContent className="p-12 pt-12 text-center">
                <Inbox className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <p className="text-slate-500">No claims yet</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {claims.map((c, idx) => {
                const item = itemById(c.item_id)
                return (
                  <motion.div key={c.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(idx, 10) * 0.05 }}>
                    <Card className={c.status === 'pending' ? 'border-amber-200 bg-amber-50' : ''}>
                      <CardContent className="p-6 pt-6">
                        <div className="flex flex-col lg:flex-row gap-6">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <Badge className={c.status === 'pending' ? 'bg-amber-500 text-white' : c.status === 'approved' ? 'bg-green-500 text-white' : 'bg-red-500 text-white'}>
                                {c.status}
                              </Badge>
                              <span className="text-xs text-slate-500">{formatDate(c.created_at, 'MMM d, yyyy h:mm a')}</span>
                            </div>
                            <h3 className="text-lg font-semibold text-slate-900 mb-4">Claim for: {item?.title || 'Unknown Item'}</h3>
                            <div className="space-y-3 mb-4">
                              <div>
                                <p className="text-sm font-medium text-slate-700 mb-1">Claimant</p>
                                <p className="text-sm text-slate-600 break-all">{c.claimant_email}</p>
                                {c.claimant_phone && <p className="text-sm text-slate-600">{c.claimant_phone}</p>}
                              </div>
                              <div>
                                <p className="text-sm font-medium text-slate-700 mb-1">Message</p>
                                <p className="text-sm text-slate-600 whitespace-pre-wrap">{c.message}</p>
                              </div>
                              {c.proof_description && (
                                <div>
                                  <p className="text-sm font-medium text-slate-700 mb-1">Proof of Ownership</p>
                                  <p className="text-sm text-slate-600 italic whitespace-pre-wrap">{c.proof_description}</p>
                                </div>
                              )}
                            </div>
                            {c.status === 'pending' && (
                              <div className="flex gap-2">
                                <Button size="sm" className="bg-green-600 hover:bg-green-700" onClick={() => setClaimStatus(c, 'approved')}>
                                  <CheckCircle className="w-4 h-4 mr-2" />Approve
                                </Button>
                                <Button size="sm" variant="outline" className="text-red-600 hover:bg-red-50" onClick={() => setClaimStatus(c, 'rejected')}>
                                  <XCircle className="w-4 h-4 mr-2" />Reject
                                </Button>
                              </div>
                            )}
                          </div>
                          {item && (
                            <div className="lg:w-48 flex-shrink-0">
                              <p className="text-xs text-slate-500 mb-2">Item Details</p>
                              <Card className="overflow-hidden cursor-pointer" onClick={() => openItem(item.id)}>
                                {item.image_url ? (
                                  <img src={item.image_url} alt={item.title} className="w-full h-32 object-cover" />
                                ) : (
                                  <div className="w-full h-32 bg-slate-100 flex items-center justify-center">
                                    <span className="text-3xl">{CATEGORY_EMOJI[item.category]}</span>
                                  </div>
                                )}
                                <div className="p-3">
                                  <p className="text-xs text-slate-600">{item.location}</p>
                                </div>
                              </Card>
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                )
              })}
            </div>
          ))}

        {tab === 'add' && (
          <Card className="max-w-2xl mx-auto">
            <CardHeader>
              <CardTitle>Add New Item</CardTitle>
            </CardHeader>
            <CardContent>
              <ItemForm value={newItem} onChange={setNewItem} onSubmit={add} submitting={adding} submitLabel="Add Item" />
            </CardContent>
          </Card>
        )}
      </div>

      <Dialog open={!!editing} onClose={() => setEditing(null)} title="Edit Item" className="max-w-2xl">
        {editing && (
          <ItemForm value={editing} onChange={setEditing} onSubmit={saveEdit} submitting={saving} submitLabel="Save Changes" showStatus />
        )}
      </Dialog>

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={() => remove(toDelete.id)}
        title="Delete this item?"
        description="This action cannot be undone. This will permanently delete the item and all associated claims."
      />
    </div>
  )
}

function nullsToEmpty(obj) {
  return Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, v ?? '']))
}
