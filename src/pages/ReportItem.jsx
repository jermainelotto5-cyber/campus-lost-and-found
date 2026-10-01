import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { ArrowLeft } from 'lucide-react'
import { Button, Card, CardContent, PageLoader } from '../components/ui'
import ItemForm from '../components/ItemForm'
import AccessDenied from '../components/AccessDenied'
import { useAuth } from '../lib/auth'
import { createItem } from '../lib/api'
import { EMPTY_ITEM } from '../lib/constants'

export default function ReportItem() {
  const { user, admin, loading } = useAuth()
  const navigate = useNavigate()
  const [item, setItem] = useState(EMPTY_ITEM)
  const [saving, setSaving] = useState(false)

  if (loading) return <PageLoader />
  if (!admin) return <AccessDenied />

  const submit = async () => {
    setSaving(true)
    try {
      const created = await createItem(item, user)
      toast.success('Item added successfully')
      navigate(`/ItemDetails?id=${created.id}`)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      <div className="bg-white border-b border-slate-100">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Link to="/AdminDashboard">
            <Button variant="ghost" className="mb-4 -ml-2 text-slate-600 hover:text-slate-900">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
          </Link>
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Report an Item</h1>
          <p className="text-slate-600">Office Staff: Add items to the Lost &amp; Found system</p>
        </div>
      </div>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Card>
          <CardContent className="p-6 pt-6">
            <ItemForm value={item} onChange={setItem} onSubmit={submit} submitting={saving} submitLabel="Add Item" />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
