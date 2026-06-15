import { useState } from 'react'
import { motion } from 'framer-motion'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { Sparkles, AlertCircle, Loader2, Mail, Lock, User as UserIcon } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { ApiError } from '../lib/api'

interface AuthPageProps {
  mode: 'login' | 'register'
}

export default function AuthPage({ mode }: AuthPageProps) {
  const isLogin = mode === 'login'
  const { login, register } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string })?.from || '/try-on'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (!email.trim() || !password) {
      setError('Please enter your email and password.')
      return
    }
    if (!isLogin && password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }

    setSubmitting(true)
    try {
      if (isLogin) {
        await login(email.trim(), password)
      } else {
        await register(email.trim(), password, fullName.trim() || undefined)
      }
      navigate(from, { replace: true })
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.fields) {
          const first = Object.values(err.fields)[0]?.[0]
          setError(first || err.message)
        } else {
          setError(err.message)
        }
      } else {
        setError('Something went wrong. Please try again.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const inputClass =
    'w-full bg-background border border-white/10 rounded-sm pl-11 pr-4 py-3 text-sm focus:border-accent focus:outline-none transition-colors'

  return (
    <div className="min-h-screen pt-24 bg-background flex items-center justify-center px-6 font-sans">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="w-full max-w-md bg-surface border border-white/5 rounded-2xl p-8 box-glow"
      >
        <div className="flex items-center gap-2 mb-2">
          <Sparkles className="w-5 h-5 text-accent" />
          <span className="text-accent uppercase tracking-widest text-xs font-semibold font-mono">
            VOSKI Account
          </span>
        </div>
        <h1 className="text-3xl font-display font-bold uppercase tracking-widest mb-2">
          {isLogin ? 'Welcome Back' : 'Create Account'}
        </h1>
        <p className="text-secondary text-sm mb-8">
          {isLogin
            ? 'Sign in to save your fits and track orders.'
            : 'Join VOSKI to save try-on results and check out.'}
        </p>

        {error && (
          <div className="bg-red-950/40 border border-red-500/30 p-3 rounded-lg mb-6 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-400 mt-0.5 flex-shrink-0" />
            <p className="text-xs text-red-200">{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {!isLogin && (
            <div className="relative">
              <UserIcon className="w-4 h-4 text-secondary absolute left-4 top-3.5" />
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className={inputClass}
                placeholder="Full name (optional)"
                autoComplete="name"
              />
            </div>
          )}
          <div className="relative">
            <Mail className="w-4 h-4 text-secondary absolute left-4 top-3.5" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass}
              placeholder="you@example.com"
              autoComplete="email"
            />
          </div>
          <div className="relative">
            <Lock className="w-4 h-4 text-secondary absolute left-4 top-3.5" />
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputClass}
              placeholder={isLogin ? 'Your password' : 'At least 8 characters'}
              autoComplete={isLogin ? 'current-password' : 'new-password'}
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 bg-white text-black text-xs font-bold uppercase tracking-widest hover:bg-gray-200 transition-colors rounded-sm flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed box-glow"
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : isLogin ? (
              'Sign In'
            ) : (
              'Create Account'
            )}
          </button>
        </form>

        {isLogin && (
          <p className="text-center text-xs mt-4">
            <Link to="/forgot-password" className="text-secondary hover:text-accent transition-colors">
              Forgot your password?
            </Link>
          </p>
        )}

        <p className="text-center text-xs text-secondary mt-6">
          {isLogin ? "Don't have an account? " : 'Already have an account? '}
          <Link
            to={isLogin ? '/register' : '/login'}
            className="text-accent hover:underline font-semibold"
          >
            {isLogin ? 'Create one' : 'Sign in'}
          </Link>
        </p>
      </motion.div>
    </div>
  )
}
