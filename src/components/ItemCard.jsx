import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { MapPin, Calendar, Eye } from 'lucide-react'
import { Badge, Button } from './ui'
import { CATEGORY_EMOJI, STATUS_BADGE } from '../lib/constants'
import { formatDate } from '../lib/format'

export default function ItemCard({ item, index = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index, 12) * 0.05, duration: 0.4 }}
    >
      <div className="group overflow-hidden rounded-xl shadow-sm hover:shadow-xl transition-all duration-500 bg-white h-full flex flex-col">
        <div className="relative h-48 overflow-hidden bg-gradient-to-br from-slate-100 to-slate-50">
          {item.image_url ? (
            <img
              src={item.image_url}
              alt={item.title}
              loading="lazy"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <span className="text-6xl opacity-50">{CATEGORY_EMOJI[item.category] || '📦'}</span>
            </div>
          )}
          <div className="absolute top-3 left-3 flex gap-2">
            <Badge className={`${item.type === 'lost' ? 'bg-rose-500' : 'bg-emerald-500'} text-white shadow-lg`}>
              {item.type === 'lost' ? 'Lost' : 'Found'}
            </Badge>
          </div>
          <div className="absolute top-3 right-3">
            <Badge variant="outline" className={`${STATUS_BADGE[item.status]} backdrop-blur-sm normal-case`}>
              {item.status}
            </Badge>
          </div>
        </div>
        <div className="p-5 flex flex-col flex-1">
          <div className="mb-3">
            <h3 className="font-semibold text-slate-900 text-lg leading-tight group-hover:text-indigo-600 transition-colors">
              {item.title}
            </h3>
            <p className="text-sm text-slate-500 capitalize mt-1">
              {CATEGORY_EMOJI[item.category]} {item.category?.replace('_', ' ')}
            </p>
          </div>
          <p className="text-slate-600 text-sm line-clamp-2 mb-4 min-h-[40px]">
            {item.description || 'No description provided'}
          </p>
          <div className="space-y-2 mb-4 mt-auto">
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <MapPin className="w-4 h-4 text-indigo-400 flex-shrink-0" />
              <span className="truncate">{item.location}</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <Calendar className="w-4 h-4 text-indigo-400 flex-shrink-0" />
              <span>{formatDate(item.date) || 'Unknown date'}</span>
            </div>
          </div>
          <Link to={`/ItemDetails?id=${item.id}`}>
            <Button className="w-full bg-slate-900 hover:bg-teal-600 transition-colors group/btn">
              <Eye className="w-4 h-4 mr-2 group-hover/btn:scale-110 transition-transform" />
              View Details
            </Button>
          </Link>
        </div>
      </div>
    </motion.div>
  )
}
