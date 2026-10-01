export const CATEGORY_EMOJI = {
  electronics: '💻',
  clothing: '👕',
  accessories: '⌚',
  books: '📚',
  keys: '🔑',
  wallet: '👛',
  bag: '🎒',
  sports: '⚽',
  documents: '📄',
  other: '📦',
}

export const CATEGORIES = Object.keys(CATEGORY_EMOJI)

export const STATUS_BADGE = {
  open: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  claimed: 'bg-amber-50 text-amber-700 border-amber-200',
  returned: 'bg-blue-50 text-blue-700 border-blue-200',
  expired: 'bg-slate-50 text-slate-500 border-slate-200',
}

export const STATUS_BADGE_SOLID = {
  open: 'bg-emerald-100 text-emerald-700',
  claimed: 'bg-amber-100 text-amber-700',
  returned: 'bg-blue-100 text-blue-700',
  expired: 'bg-slate-100 text-slate-500',
}

export const EMPTY_ITEM = {
  title: '',
  description: '',
  category: 'other',
  type: 'found',
  status: 'open',
  location: '',
  date: '',
  contact_name: '',
  contact_email: '',
  contact_phone: '',
  returned_to_name: '',
  returned_to_email: '',
  image_url: '',
  contact_visibility: 'admin_only',
  returned_visibility: 'admin_only',
}
