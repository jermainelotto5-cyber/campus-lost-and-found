import { Link } from 'react-router-dom'
import { Button } from '../components/ui'

export default function NotFound() {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center px-4 text-center">
      <p className="text-7xl font-light text-slate-300 mb-4">404</p>
      <h1 className="text-2xl font-medium text-slate-800 mb-6">Page Not Found</h1>
      <Link to="/Home">
        <Button className="bg-teal-600 hover:bg-teal-700">Return to Home</Button>
      </Link>
    </div>
  )
}
