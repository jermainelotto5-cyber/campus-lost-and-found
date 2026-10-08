import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { Package } from 'lucide-react'
import { Button, Card, Input, Label, Spinner } from '../components/ui'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'

function friendlyAuthError(err) {
  const msg = err?.message || ''
  if (/invalid login credentials/i.test(msg)) return 'Wrong email or password. New here? Click "Sign up" below.'
  if (/email not confirmed/i.test(msg)) return 'Please confirm your email first — check your inbox for the link.'
  if (/already registered/i.test(msg)) return 'That email already has an account. Sign in instead.'
  if (/failed to fetch|network/i.test(msg)) return "Can't reach the server. Check your connection and try again."
  if (/rate limit/i.test(msg)) return 'Too many attempts. Please wait a few minutes and try again.'
  return msg || 'Something went wrong. Please try again.'
}

export default function Login() {
  const [params] = useSearchParams()
  const next = params.get('next')?.startsWith('/') ? params.get('next') : '/Home'
  const { user } = useAuth()
  const navigate = useNavigate()
  const [mode, setMode] = useState(params.get('mode') === 'reset' ? 'newpass' : 'signin')
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')

  useEffect(() => {
    if (user && mode !== 'newpass') navigate(next, { replace: true })
  }, [user, mode, next, navigate])

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setNotice('')
    try {
      if (mode === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({ email: form.email.trim(), password: form.password })
        if (error) throw error
        toast.success('Welcome back!')
      } else if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: form.email.trim(),
          password: form.password,
          options: { data: { full_name: form.name.trim() }, emailRedirectTo: `${window.location.origin}${next}` },
        })
        if (error) throw error
        if (!data.session) setNotice('Check your inbox to confirm your email, then sign in.')
      } else if (mode === 'newpass') {
        const { error } = await supabase.auth.updateUser({ password: form.password })
        if (error) throw error
        toast.success('Password updated')
        navigate('/Home', { replace: true })
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(form.email.trim(), {
          redirectTo: `${window.location.origin}/Login?mode=reset`,
        })
        if (error) throw error
        setNotice('If an account exists for that email, a reset link is on its way.')
      }
    } catch (err) {
      toast.error(friendlyAuthError(err))
    } finally {
      setBusy(false)
    }
  }

  const titles = { signin: 'Sign in to CampusFind', signup: 'Create your account', reset: 'Reset your password', newpass: 'Choose a new password' }

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12 bg-gradient-to-b from-slate-50 to-white">
      <Card className="w-full max-w-md p-8">
        <div className="flex flex-col items-center mb-6">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-slate-700 to-slate-900 flex items-center justify-center mb-4">
            <Package className="w-6 h-6 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">{titles[mode]}</h1>
          <p className="text-sm text-slate-500 mt-1 text-center">Use your university email to browse and claim items</p>
        </div>

        {notice ? (
          <div className="rounded-lg bg-teal-50 border border-teal-200 p-4 text-sm text-teal-800 mb-4">{notice}</div>
        ) : null}

        <form onSubmit={submit} className="space-y-4">
          {mode === 'signup' && (
            <div className="space-y-2">
              <Label>Full name</Label>
              <Input required value={form.name} onChange={set('name')} placeholder="e.g. Ali Yılmaz" autoComplete="name" />
            </div>
          )}
          {mode !== 'newpass' && (<div className="space-y-2">
            <Label>Email</Label>
            <Input required type="email" value={form.email} onChange={set('email')} placeholder="12345678@std.neu.edu.tr" autoComplete="email" />
          </div>)}
          {mode !== 'reset' && (
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <Label>Password</Label>
                {mode === 'signin' && (
                  <button type="button" className="text-xs text-teal-600 hover:underline" onClick={() => setMode('reset')}>
                    Forgot password?
                  </button>
                )}
              </div>
              <Input
                required
                type="password"
                minLength={6}
                value={form.password}
                onChange={set('password')}
                autoComplete={mode === 'signup' || mode === 'newpass' ? 'new-password' : 'current-password'}
              />
            </div>
          )}
          <Button type="submit" disabled={busy} className="w-full h-11 bg-teal-600 hover:bg-teal-700 rounded-xl">
            {busy ? <Spinner className="w-5 h-5 text-white" /> : mode === 'signin' ? 'Sign In' : mode === 'signup' ? 'Create Account' : mode === 'newpass' ? 'Update Password' : 'Send Reset Link'}
          </Button>
        </form>

        <p className="text-sm text-slate-500 text-center mt-6">
          {mode === 'signin' ? (
            <>No account yet? <button className="text-teal-600 font-medium hover:underline" onClick={() => setMode('signup')}>Sign up</button></>
          ) : (
            <>Already have an account? <button className="text-teal-600 font-medium hover:underline" onClick={() => setMode('signin')}>Sign in</button></>
          )}
        </p>
      </Card>
    </div>
  )
}
