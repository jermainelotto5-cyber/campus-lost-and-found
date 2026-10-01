import { motion } from 'framer-motion'
import { MapPin, Clock, Phone, Mail, AlertCircle } from 'lucide-react'

function Panel({ icon: Icon, title, children, delay = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className="bg-white rounded-xl shadow-lg overflow-hidden"
    >
      <div className="bg-gradient-to-r from-emerald-50 to-teal-50 px-4 py-4 flex items-center gap-3">
        {Icon && (
          <div className="w-10 h-10 rounded-lg bg-emerald-100 flex items-center justify-center">
            <Icon className="w-5 h-5 text-emerald-600" />
          </div>
        )}
        <h3 className="font-semibold text-slate-900">{title}</h3>
      </div>
      <div className="p-4">{children}</div>
    </motion.div>
  )
}

export default function Contact() {
  return (
    <div className="min-h-screen bg-slate-50">
      <div className="bg-white border-b border-slate-100">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Lost &amp; Found Office</h1>
          <p className="text-slate-600">Visit us to claim your items or report found items</p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <div className="grid md:grid-cols-2 gap-8">
          <Panel icon={MapPin} title="Location">
            <p className="font-semibold text-slate-900 mb-1">Faculty of Innovation</p>
            <p className="text-slate-600">Room 105, Ground Floor</p>
            <p className="text-slate-600">Near the main entrance</p>
            <div className="border-t border-slate-100 mt-4 pt-4">
              <p className="text-sm text-slate-500 mb-1">Physical Address:</p>
              <p className="text-slate-700">123 University Avenue</p>
              <p className="text-slate-700">Campus Building, 12345</p>
            </div>
          </Panel>
          <Panel icon={Clock} title="Office Hours" delay={0.1}>
            <div className="divide-y divide-slate-100">
              <div className="flex justify-between py-3">
                <span className="font-medium text-slate-700">Monday - Friday</span>
                <span className="font-semibold text-slate-900">9:00 AM - 5:00 PM</span>
              </div>
              <div className="flex justify-between py-3">
                <span className="font-medium text-slate-700">Saturday</span>
                <span className="font-semibold text-slate-900">10:00 AM - 2:00 PM</span>
              </div>
              <div className="flex justify-between py-3">
                <span className="font-medium text-slate-700">Sunday</span>
                <span className="text-slate-500">Closed</span>
              </div>
            </div>
            <p className="text-xs text-slate-500 mt-3">Closed on public holidays and during semester breaks</p>
          </Panel>
        </div>

        <Panel title="Contact Information" delay={0.2}>
          <div className="grid sm:grid-cols-2 gap-6">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-teal-100 flex items-center justify-center">
                <Phone className="w-5 h-5 text-teal-600" />
              </div>
              <div>
                <p className="text-sm text-slate-500">Phone</p>
                <a href="tel:+15551234567" className="font-medium text-teal-600 hover:underline">+1 (555) 123-4567</a>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-teal-100 flex items-center justify-center">
                <Mail className="w-5 h-5 text-teal-600" />
              </div>
              <div>
                <p className="text-sm text-slate-500">Email</p>
                <a href="mailto:lostandfound@university.edu" className="font-medium text-teal-600 hover:underline">
                  lostandfound@university.edu
                </a>
              </div>
            </div>
          </div>
        </Panel>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-amber-50 border border-amber-200 rounded-xl p-6"
        >
          <div className="flex items-center gap-2 mb-3">
            <AlertCircle className="w-5 h-5 text-amber-600" />
            <h3 className="font-semibold text-amber-900">Important Information</h3>
          </div>
          <ul className="list-disc pl-10 space-y-2 text-sm text-amber-800">
            <li>Please bring your <strong>student ID</strong> when claiming items</li>
            <li>You'll need to <strong>prove ownership</strong> by describing unique features of your item</li>
            <li>Items are held for <strong>90 days</strong> before being donated or disposed of</li>
            <li>Submit an online claim first before visiting to speed up the process</li>
            <li>Only <strong>authorized staff</strong> can post items to the system</li>
          </ul>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="bg-gradient-to-br from-slate-100 to-slate-200 rounded-xl h-64 flex items-center justify-center shadow-lg"
        >
          <div className="text-center">
            <MapPin className="w-12 h-12 text-slate-400 mx-auto mb-3" />
            <p className="font-medium text-slate-600">Interactive Campus Map</p>
            <p className="text-sm text-slate-500">Faculty of Innovation - Building A, Room 105</p>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
