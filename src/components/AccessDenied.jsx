import { Link } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'
import { Button } from './ui'

export default function AccessDenied() {
  return (
    <div className="min-h-[70vh] flex items-center justify-center bg-slate-50 px-4">
      <div className="max-w-md w-full rounded-xl border border-amber-200 bg-amber-50 p-8 text-center">
        <ShieldAlert className="w-16 h-16 text-amber-600 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-amber-900 mb-2">Admin Access Only</h2>
        <p className="text-amber-700 mb-6">
          Only authorized office staff can post items. Students can browse and claim items.
        </p>
        <Link to="/Home">
          <Button className="bg-teal-600 hover:bg-teal-700">Return to Home</Button>
        </Link>
      </div>
    </div>
  )
}
