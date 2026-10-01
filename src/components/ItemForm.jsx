import { useState } from 'react'
import { toast } from 'sonner'
import { Upload, X } from 'lucide-react'
import { Button, Input, Label, Select, Spinner, Textarea } from './ui'
import { uploadImage } from '../lib/supabase'
import { CATEGORIES, CATEGORY_EMOJI } from '../lib/constants'

const TYPE_OPTIONS = [
  { value: 'lost', label: 'Lost' },
  { value: 'found', label: 'Found' },
]
const CATEGORY_OPTIONS = CATEGORIES.map((c) => ({ value: c, label: `${CATEGORY_EMOJI[c]} ${c}` }))
const STATUS_OPTIONS = ['open', 'claimed', 'returned', 'expired'].map((s) => ({ value: s, label: s[0].toUpperCase() + s.slice(1) }))

function VisibilityToggle({ value, onChange }) {
  const isPublic = value === 'public'
  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      className={
        isPublic
          ? 'h-7 px-2 text-xs bg-amber-50 text-amber-700 border-amber-300 hover:bg-amber-100'
          : 'h-7 px-2 text-xs bg-slate-50 text-slate-600 border-slate-300 hover:bg-slate-100'
      }
      onClick={() => onChange(isPublic ? 'admin_only' : 'public')}
    >
      {isPublic ? '🌐 Public' : '🔒 Admin Only'}
    </Button>
  )
}

/** Shared add/edit form for items. `showStatus` adds the status picker (edit mode). */
export default function ItemForm({ value, onChange, onSubmit, submitting, submitLabel, showStatus }) {
  const [uploading, setUploading] = useState(false)
  const set = (k) => (v) => onChange({ ...value, [k]: v?.target ? v.target.value : v })

  const upload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 10 * 1024 * 1024) return toast.error('Image must be under 10MB')
    setUploading(true)
    try {
      const url = await uploadImage(file)
      onChange({ ...value, image_url: url })
      toast.success('Image uploaded')
    } catch (err) {
      toast.error(err.message || 'Upload failed')
    } finally {
      setUploading(false)
    }
  }

  const submit = () => {
    if (!value.title || !value.location || !value.date) {
      toast.error('Please fill in title, location and date')
      return
    }
    onSubmit()
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label>Photo</Label>
        {value.image_url ? (
          <div className="relative">
            <img src={value.image_url} alt="Preview" className="w-full h-56 object-cover rounded-lg" />
            <Button variant="outline" size="sm" className="absolute top-2 right-2 bg-white" onClick={() => set('image_url')('')}>
              <X className="w-4 h-4" />
            </Button>
          </div>
        ) : (
          <label className="border-2 border-dashed border-slate-200 rounded-lg p-10 text-center cursor-pointer hover:border-teal-400 transition-colors block">
            <input type="file" accept="image/*" onChange={upload} className="hidden" />
            {uploading ? (
              <Spinner className="w-10 h-10 mx-auto" />
            ) : (
              <>
                <Upload className="w-10 h-10 mx-auto text-slate-400 mb-2" />
                <p className="text-sm font-medium text-slate-600">Click to upload a photo</p>
                <p className="text-xs text-slate-400 mt-1">PNG, JPG up to 10MB</p>
              </>
            )}
          </label>
        )}
      </div>

      <div className="space-y-2">
        <Label>Title *</Label>
        <Input placeholder="e.g. Black iPhone 14" value={value.title} onChange={set('title')} />
      </div>
      <div className="space-y-2">
        <Label>Description</Label>
        <Textarea placeholder="Describe the item in detail..." rows={3} value={value.description || ''} onChange={set('description')} />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Type *</Label>
          <Select value={value.type} onChange={set('type')} options={TYPE_OPTIONS} />
        </div>
        <div className="space-y-2">
          <Label>Category *</Label>
          <Select value={value.category} onChange={set('category')} options={CATEGORY_OPTIONS} />
        </div>
      </div>
      <div className={showStatus ? 'grid grid-cols-2 gap-4' : ''}>
        <div className="space-y-2">
          <Label>Location *</Label>
          <Input placeholder="e.g. Library, Building A" value={value.location} onChange={set('location')} />
        </div>
        {showStatus && (
          <div className="space-y-2">
            <Label>Status</Label>
            <Select value={value.status} onChange={set('status')} options={STATUS_OPTIONS} />
          </div>
        )}
      </div>
      <div className="space-y-2">
        <Label>Date *</Label>
        <Input type="date" value={value.date || ''} onChange={set('date')} />
      </div>

      <div className="border border-slate-200 rounded-lg p-4 space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold text-slate-700">{value.type === 'lost' ? 'Lost By' : 'Found By'} Information</p>
          <VisibilityToggle value={value.contact_visibility} onChange={set('contact_visibility')} />
        </div>
        <div className="space-y-2">
          <Label>{value.type === 'lost' ? 'Lost By (Name)' : 'Found By (Name)'}</Label>
          <Input placeholder="e.g. Ali Yılmaz" value={value.contact_name || ''} onChange={set('contact_name')} />
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Contact Email</Label>
            <Input type="email" placeholder="12345678@std.neu.edu.tr" value={value.contact_email || ''} onChange={set('contact_email')} />
          </div>
          <div className="space-y-2">
            <Label>Contact Phone</Label>
            <Input placeholder="+90 5XX XXX XXXX" value={value.contact_phone || ''} onChange={set('contact_phone')} />
          </div>
        </div>
      </div>

      {value.status === 'returned' && (
        <div className="border border-blue-200 bg-blue-50 rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-blue-700">Returned To Information</p>
            <VisibilityToggle value={value.returned_visibility} onChange={set('returned_visibility')} />
          </div>
          <div className="space-y-2">
            <Label>Returned To (Name)</Label>
            <Input placeholder="e.g. Fatma Kaya" value={value.returned_to_name || ''} onChange={set('returned_to_name')} />
          </div>
          <div className="space-y-2">
            <Label>Returned To (Email)</Label>
            <Input type="email" placeholder="12345678@std.neu.edu.tr" value={value.returned_to_email || ''} onChange={set('returned_to_email')} />
          </div>
        </div>
      )}

      <Button onClick={submit} disabled={submitting || uploading} className="w-full bg-teal-600 hover:bg-teal-700 h-12 text-base">
        {submitting ? <Spinner className="w-5 h-5 text-white" /> : submitLabel}
      </Button>
    </div>
  )
}
