import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { toast } from 'sonner'
import {
  ArrowLeft, Tag, MapPin, Calendar, User, Mail, Phone, MessageSquare, Send, Shield,
  Clock, CheckCircle, PackageCheck, XCircle,
} from 'lucide-react'
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Dialog, Input, Label, PageLoader, Spinner, Textarea } from '../components/ui'
import { useAuth } from '../lib/auth'
import { createClaim, getItem, listClaims } from '../lib/api'
import { CATEGORY_EMOJI } from '../lib/constants'
import { formatDate } from '../lib/format'

const STATUS = {
  open: { color: 'bg-emerald-100 text-emerald-700', icon: Clock },
  claimed: { color: 'bg-amber-100 text-amber-700', icon: CheckCircle },
  returned: { color: 'bg-blue-100 text-blue-700', icon: PackageCheck },
  expired: { color: 'bg-slate-100 text-slate-500', icon: XCircle },
}

function ClaimForm({ item, user, onSuccess }) {
  const [form, setForm] = useState({ message: '', proof_description: '', claimant_email: user?.email || '', claimant_phone: '' })
  const [saving, setSaving] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await createClaim({ ...form, item_id: item.id, user_id: user.id })
      toast.success('Claim submitted! The office will review it shortly.')
      onSuccess()
    } catch (err) {
      toast.error(err.message || 'Could not submit claim')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      <div className="bg-teal-50 rounded-xl p-4 flex items-start gap-3">
        <Shield className="w-5 h-5 text-teal-600 mt-0.5 flex-shrink-0" />
        <div className="text-sm text-teal-800">
          <p className="font-medium">Prove it's yours</p>
          <p className="text-teal-700">
            Provide specific details only the owner would know. Once approved, visit the Lost &amp; Found Office to collect your item.
          </p>
        </div>
      </div>
      <div className="space-y-2">
        <Label className="text-slate-700">Why is this your item? *</Label>
        <Textarea
          required
          placeholder="Explain why this item belongs to you. Include specific details like where you lost it, when, any unique features..."
          value={form.message}
          onChange={(e) => setForm({ ...form, message: e.target.value })}
          className="min-h-[120px] rounded-xl resize-none"
        />
      </div>
      <div className="space-y-2">
        <Label className="text-slate-700">Proof of Ownership</Label>
        <Textarea
          placeholder="Describe any proof you can provide (receipts, photos, serial numbers, unique marks...)"
          value={form.proof_description}
          onChange={(e) => setForm({ ...form, proof_description: e.target.value })}
          className="rounded-xl resize-none"
        />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <Label className="text-slate-700">Your Email *</Label>
          <Input
            required
            type="email"
            placeholder="your@email.com"
            value={form.claimant_email}
            onChange={(e) => setForm({ ...form, claimant_email: e.target.value })}
            className="h-12 rounded-xl"
          />
        </div>
        <div className="space-y-2">
          <Label className="text-slate-700">Your Phone (optional)</Label>
          <Input
            type="tel"
            placeholder="+1 (555) 000-0000"
            value={form.claimant_phone}
            onChange={(e) => setForm({ ...form, claimant_phone: e.target.value })}
            className="h-12 rounded-xl"
          />
        </div>
      </div>
      <Button type="submit" disabled={saving} className="w-full h-14 rounded-xl text-lg font-medium bg-teal-600 hover:bg-teal-700">
        {saving ? <Spinner className="w-5 h-5 text-white" /> : (<><Send className="w-5 h-5 mr-2" /> Submit Claim</>)}
      </Button>
    </form>
  )
}

const AdminOnlyBadge = () => <Badge className="bg-slate-100 text-slate-600 text-xs font-normal normal-case">🔒 Admin Only</Badge>

export default function ItemDetails() {
  const [params] = useSearchParams()
  const id = params.get('id')
  const { user, admin, loading: authLoading } = useAuth()
  const navigate = useNavigate()
  const [item, setItem] = useState(undefined)
  const [claims, setClaims] = useState([])
  const [claimOpen, setClaimOpen] = useState(false)

  const load = useCallback(async () => {
    try {
      setItem(await getItem(id, admin))
    } catch {
      setItem(null)
    }
  }, [id, admin])

  useEffect(() => {
    if (!authLoading) load()
  }, [load, authLoading])

  const isOwner = !!user && !!item && (user.email === item.created_by || user.email === item.contact_email)

  useEffect(() => {
    if (user && item) listClaims({ itemId: item.id }).then(setClaims).catch(() => {})
  }, [user, item])

  if (item === undefined) return <PageLoader />
  if (!item)
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center bg-slate-50">
        <h2 className="text-2xl font-bold text-slate-900 mb-4">Item not found</h2>
        <Link to="/Browse">
          <Button className="bg-teal-600 hover:bg-teal-700">Browse Items</Button>
        </Link>
      </div>
    )

  const StatusIcon = STATUS[item.status]?.icon || Clock
  const showContact = admin || item.contact_visibility === 'public'
  const showReturned =
    item.status === 'returned' && (item.returned_to_name || item.returned_to_email) && (admin || item.returned_visibility === 'public')
  const myClaim = claims.find((c) => c.user_id === user?.id)

  const openClaim = () => {
    if (!user) {
      toast('Please sign in to submit a claim')
      navigate(`/Login?next=${encodeURIComponent(`/ItemDetails?id=${item.id}`)}`)
      return
    }
    setClaimOpen(true)
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      <div className="bg-white border-b border-slate-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <Link to="/Browse">
            <Button variant="ghost" className="-ml-2 text-slate-600 hover:text-slate-900">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Browse
            </Button>
          </Link>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid lg:grid-cols-2 gap-8">
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
            <div className="bg-white rounded-2xl overflow-hidden shadow-lg border border-slate-100">
              {item.image_url ? (
                <img src={item.image_url} alt={item.title} className="w-full aspect-square object-cover" />
              ) : (
                <div className="w-full aspect-square bg-gradient-to-br from-slate-100 to-slate-50 flex items-center justify-center">
                  <span className="text-9xl">{CATEGORY_EMOJI[item.category] || '📦'}</span>
                </div>
              )}
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
            <div>
              <div className="flex flex-wrap gap-2 mb-4">
                <Badge className={`${item.type === 'lost' ? 'bg-rose-500' : 'bg-emerald-500'} text-white normal-case`}>
                  {item.type === 'lost' ? 'Lost Item' : 'Found Item'}
                </Badge>
                <Badge className={`${STATUS[item.status]?.color} normal-case`}>
                  <StatusIcon className="w-3 h-3 mr-1" />
                  {item.status}
                </Badge>
              </div>
              <h1 className="text-3xl font-bold text-slate-900 mb-2">{item.title}</h1>
              <p className="text-lg text-slate-600">{item.description || 'No description provided'}</p>
            </div>

            <Card>
              <CardContent className="p-6 pt-6 space-y-4">
                {[
                  { icon: Tag, label: 'Category', value: `${CATEGORY_EMOJI[item.category]} ${item.category?.replace('_', ' ')}`, cap: true },
                  { icon: MapPin, label: 'Location', value: item.location },
                  { icon: Calendar, label: 'Date', value: formatDate(item.date, 'MMMM d, yyyy') || 'Unknown' },
                ].map((row) => (
                  <div key={row.label} className="flex items-center gap-3 text-slate-700">
                    <div className="w-10 h-10 rounded-xl bg-teal-100 flex items-center justify-center flex-shrink-0">
                      <row.icon className="w-5 h-5 text-teal-600" />
                    </div>
                    <div>
                      <p className="text-sm text-slate-500">{row.label}</p>
                      <p className={`font-medium ${row.cap ? 'capitalize' : ''}`}>{row.value}</p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            {showContact && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg flex items-center gap-2">
                    {item.type === 'lost' ? 'Lost By' : 'Found By'}
                    {admin && item.contact_visibility !== 'public' && <AdminOnlyBadge />}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {item.contact_name && (
                    <div className="flex items-center gap-3 text-slate-700">
                      <User className="w-5 h-5 text-slate-400" />
                      <span className="font-medium">{item.contact_name}</span>
                    </div>
                  )}
                  {item.contact_email && (
                    <div className="flex items-center gap-3 text-slate-700">
                      <Mail className="w-5 h-5 text-slate-400" />
                      <a href={`mailto:${item.contact_email}`} className="text-teal-600 hover:underline break-all">{item.contact_email}</a>
                    </div>
                  )}
                  {item.contact_phone && (
                    <div className="flex items-center gap-3 text-slate-700">
                      <Phone className="w-5 h-5 text-slate-400" />
                      <a href={`tel:${item.contact_phone}`} className="text-teal-600 hover:underline">{item.contact_phone}</a>
                    </div>
                  )}
                  {!item.contact_name && !item.contact_email && !item.contact_phone && (
                    <p className="text-sm text-slate-400">No contact information provided</p>
                  )}
                </CardContent>
              </Card>
            )}

            {showReturned && (
              <Card className="border-blue-200 bg-blue-50">
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg text-blue-800 flex items-center gap-2">
                    Returned To
                    {admin && item.returned_visibility !== 'public' && <AdminOnlyBadge />}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {item.returned_to_name && (
                    <div className="flex items-center gap-3 text-slate-700">
                      <User className="w-5 h-5 text-blue-500" />
                      <span className="font-medium">{item.returned_to_name}</span>
                    </div>
                  )}
                  {item.returned_to_email && (
                    <div className="flex items-center gap-3 text-slate-700">
                      <Mail className="w-5 h-5 text-blue-500" />
                      <a href={`mailto:${item.returned_to_email}`} className="text-teal-600 hover:underline break-all">{item.returned_to_email}</a>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {item.status === 'open' && !isOwner && !admin && (
              myClaim ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900 text-sm">
                  You already submitted a claim for this item — status: <span className="font-semibold capitalize">{myClaim.status}</span>.
                </div>
              ) : (
                <Button onClick={openClaim} className="w-full h-14 text-lg rounded-xl bg-teal-600 hover:bg-teal-700">
                  <MessageSquare className="w-5 h-5 mr-2" />
                  Claim This Item
                </Button>
              )
            )}

            {(isOwner || admin) && claims.length > 0 && (
              <Card className="border-amber-200 bg-amber-50">
                <CardHeader>
                  <CardTitle className="text-lg text-amber-900">Claims ({claims.length})</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {claims.map((c) => (
                    <div key={c.id} className="bg-white rounded-xl p-4 border border-amber-200">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="font-medium text-slate-900 break-all">{c.claimant_email}</span>
                        <Badge variant="outline" className="ml-auto">{c.status}</Badge>
                      </div>
                      <p className="text-sm text-slate-600 mb-2">{c.message}</p>
                      {c.proof_description && <p className="text-sm text-slate-500 italic">Proof: {c.proof_description}</p>}
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </motion.div>
        </div>
      </div>

      <Dialog
        open={claimOpen}
        onClose={() => setClaimOpen(false)}
        title={item.type === 'found' ? 'Claim This Item' : 'Report Finding This Item'}
      >
        <ClaimForm
          item={item}
          user={user}
          onSuccess={() => {
            setClaimOpen(false)
            listClaims({ itemId: item.id }).then(setClaims).catch(() => {})
          }}
        />
      </Dialog>
    </div>
  )
}
