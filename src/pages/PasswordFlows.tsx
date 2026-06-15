import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Link, useSearchParams, useNavigate } from 'react-router-dom'
import { Sparkles, AlertCircle, CheckCircle2, Loader2, Mail, Lock } from 'lucide-react'
import { apiRequest, ApiError } from '../lib/api'

const card =
  'w-full max-w-md bg-surface border border-white/5 rounded-2xl p-8 box-glow'
const input =
  'w-full bg-background border border-white/10 rounded-sm pl-11 pr-4 py-3 text-sm focus:border-accent focus:outline-none transition-colors'
const wrap = 'min-h-screen pt-24 bg-background flex items-center justify-center px-6 font-sans'

function Eyebrow({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-2 mb-2">
      <Sparkles className="w-5 h-5 text-accent" />
      <span className="text-accent uppercase tracking-widest text-xs font-semibold font-mono">
        {label}
      </span>
    </div>
  )
}

export function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [done, setDone] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await apiRequest('/api/auth/forgot-password', { method: 'POST', body: { email } })
      setDone(true)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className={wrap}>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className={card}>
        <Eyebrow label="Password Reset" />
        <h1 className="text-3xl font-display font-bold uppercase tracking-widest mb-2">
          Reset Password
        </h1>
        {done ? (
          <div className="mt-6 space-y-4">
            <p className="text-sm text-secondary flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 mt-0.5 flex-shrink-0" />
              If an account exists for that email, a reset link is on its way. Check your inbox.
            </p>
            <Link to="/login" className="text-accent text-sm hover:underline">
              Back to sign in
            </Link>
          </div>
        ) : (
          <>
            <p className="text-secondary text-sm mb-8">
              Enter your email and we'll send a link to reset your password.
            </p>
            {error && (
              <div className="bg-red-950/40 border border-red-500/30 p-3 rounded-lg mb-6 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-red-400 mt-0.5" />
                <p className="text-xs text-red-200">{error}</p>
              </div>
            )}
            <form onSubmit={submit} className="space-y-4">
              <div className="relative">
                <Mail className="w-4 h-4 text-secondary absolute left-4 top-3.5" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={input}
                  placeholder="you@example.com"
                  autoComplete="email"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 bg-white text-black text-xs font-bold uppercase tracking-widest hover:bg-gray-200 transition-colors rounded-sm flex items-center justify-center gap-2 disabled:opacity-60 box-glow"
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Send Reset Link'}
              </button>
            </form>
            <p className="text-center text-xs text-secondary mt-6">
              <Link to="/login" className="text-accent hover:underline">
                Back to sign in
              </Link>
            </p>
          </>
        )}
      </motion.div>
    </div>
  )
}

export function ResetPassword() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const token = params.get('token') || ''
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (password.length < 8) return setError('Password must be at least 8 characters.')
    if (password !== confirm) return setError('Passwords do not match.')
    setSubmitting(true)
    try {
      await apiRequest('/api/auth/reset-password', { method: 'POST', body: { token, password } })
      setDone(true)
      setTimeout(() => navigate('/login'), 1800)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not reset password.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className={wrap}>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className={card}>
        <Eyebrow label="Password Reset" />
        <h1 className="text-3xl font-display font-bold uppercase tracking-widest mb-2">
          New Password
        </h1>
        {!token ? (
          <p className="text-sm text-red-300 mt-6 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 mt-0.5" /> This reset link is missing its token.
            Request a new one from the sign-in page.
          </p>
        ) : done ? (
          <p className="text-sm text-emerald-300 mt-6 flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 mt-0.5" /> Password updated. Redirecting to sign in…
          </p>
        ) : (
          <>
            <p className="text-secondary text-sm mb-8">Choose a new password for your account.</p>
            {error && (
              <div className="bg-red-950/40 border border-red-500/30 p-3 rounded-lg mb-6 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-red-400 mt-0.5" />
                <p className="text-xs text-red-200">{error}</p>
              </div>
            )}
            <form onSubmit={submit} className="space-y-4">
              <div className="relative">
                <Lock className="w-4 h-4 text-secondary absolute left-4 top-3.5" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={input}
                  placeholder="New password (min 8 chars)"
                  autoComplete="new-password"
                />
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-secondary absolute left-4 top-3.5" />
                <input
                  type="password"
                  required
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  className={input}
                  placeholder="Confirm new password"
                  autoComplete="new-password"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 bg-white text-black text-xs font-bold uppercase tracking-widest hover:bg-gray-200 transition-colors rounded-sm flex items-center justify-center gap-2 disabled:opacity-60 box-glow"
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Update Password'}
              </button>
            </form>
          </>
        )}
      </motion.div>
    </div>
  )
}

export function VerifyEmail() {
  const [params] = useSearchParams()
  const token = params.get('token') || ''
  const [state, setState] = useState<'loading' | 'ok' | 'error'>('loading')
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (!token) {
      setState('error')
      setMessage('Verification link is missing its token.')
      return
    }
    apiRequest('/api/auth/verify-email', { method: 'POST', body: { token } })
      .then(() => {
        setState('ok')
        setMessage('Your email is verified.')
      })
      .catch((err) => {
        setState('error')
        setMessage(err instanceof ApiError ? err.message : 'Verification failed.')
      })
  }, [token])

  return (
    <div className={wrap}>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className={`${card} text-center`}>
        <Eyebrow label="Email Verification" />
        <div className="py-6 flex flex-col items-center gap-4">
          {state === 'loading' && <Loader2 className="w-8 h-8 animate-spin text-accent" />}
          {state === 'ok' && <CheckCircle2 className="w-10 h-10 text-emerald-400" />}
          {state === 'error' && <AlertCircle className="w-10 h-10 text-red-400" />}
          <p className="text-sm text-secondary">{message || 'Verifying…'}</p>
          <Link to="/login" className="text-accent text-sm hover:underline mt-2">
            Continue to sign in
          </Link>
        </div>
      </motion.div>
    </div>
  )
}
