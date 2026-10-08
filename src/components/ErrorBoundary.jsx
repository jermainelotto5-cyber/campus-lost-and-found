import { Component } from 'react'
import { AlertTriangle } from 'lucide-react'

// Last line of defence: a render crash shows a message instead of a blank page.
export default class ErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('Page crashed:', error, info.componentStack)
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="min-h-[60vh] flex items-center justify-center px-4">
        <div className="max-w-md text-center">
          <AlertTriangle className="w-12 h-12 text-amber-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-slate-900 mb-2">Something went wrong</h1>
          <p className="text-slate-600 mb-6">This page hit an unexpected error. Reloading usually fixes it.</p>
          <button
            onClick={() => window.location.reload()}
            className="inline-flex items-center justify-center h-10 px-5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-medium"
          >
            Reload page
          </button>
        </div>
      </div>
    )
  }
}
