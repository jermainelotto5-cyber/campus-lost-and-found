import { WifiOff, RotateCw } from 'lucide-react'
import { Button } from './ui'

export default function LoadError({ onRetry }) {
  return (
    <div className="text-center py-16 bg-white rounded-2xl border border-slate-200 px-4">
      <WifiOff className="w-14 h-14 text-slate-300 mx-auto mb-4" />
      <h3 className="text-xl font-medium text-slate-900 mb-2">Couldn't load items</h3>
      <p className="text-slate-500 mb-6">The server didn't respond. Check your connection and try again.</p>
      <Button onClick={onRetry} className="bg-teal-600 hover:bg-teal-700 rounded-xl">
        <RotateCw className="w-4 h-4 mr-2" />
        Try again
      </Button>
    </div>
  )
}
