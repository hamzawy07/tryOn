import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import {
  User as UserIcon, Package, Sparkles, LogOut, Loader2, CheckCircle2, AlertCircle,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { apiRequest } from '../lib/api'

interface OrderSummary {
  order_number: string
  status: string
  total: number
  currency: string
  created_at: string
}

interface TryOnSummary {
  id: number
  garment_label: string | null
  result_url: string | null
  mode: string
  status: string
  created_at: string
}

const statusColor: Record<string, string> = {
  paid: 'text-emerald-400',
  delivered: 'text-emerald-400',
  shipped: 'text-blue-400',
  processing: 'text-accent',
  pending: 'text-yellow-400',
  cancelled: 'text-red-400',
  refunded: 'text-red-400',
}

export default function Account() {
  const { user, logout, updateProfile } = useAuth()
  const navigate = useNavigate()

  const [orders, setOrders] = useState<OrderSummary[]>([])
  const [tryons, setTryons] = useState<TryOnSummary[]>([])
  const [loading, setLoading] = useState(true)

  const [fullName, setFullName] = useState(user?.full_name || '')
  const [savingProfile, setSavingProfile] = useState(false)
  const [profileMsg, setProfileMsg] = useState<string | null>(null)
  const [profileErr, setProfileErr] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const [o, t] = await Promise.all([
          apiRequest<{ orders: OrderSummary[] }>('/api/orders', { auth: true }),
          apiRequest<{ results: TryOnSummary[] }>('/api/tryon/history', { auth: true }),
        ])
        if (active) {
          setOrders(o.orders)
          setTryons(t.results)
        }
      } catch {
        /* surfaced as empty states below */
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [])

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    setProfileMsg(null)
    setProfileErr(null)
    setSavingProfile(true)
    try {
      await updateProfile({ full_name: fullName })
      setProfileMsg('Profile updated.')
    } catch {
      setProfileErr('Could not update profile.')
    } finally {
      setSavingProfile(false)
    }
  }

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  return (
    <div className="min-h-screen pt-24 bg-background font-sans">
      <div className="max-w-5xl mx-auto px-6 py-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between mb-10"
        >
          <div>
            <div className="flex items-center gap-2 mb-2">
              <UserIcon className="w-5 h-5 text-accent" />
              <span className="text-accent uppercase tracking-widest text-xs font-semibold font-mono">
                Your Account
              </span>
            </div>
            <h1 className="text-3xl md:text-4xl font-display font-bold uppercase tracking-widest">
              {user?.full_name || user?.email}
            </h1>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 px-4 py-2.5 border border-white/10 text-xs uppercase tracking-wider hover:border-red-500/40 hover:text-red-300 transition-colors rounded-sm"
          >
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Profile */}
          <div className="lg:col-span-1 bg-surface border border-white/5 rounded-2xl p-6 self-start">
            <h2 className="text-sm font-display font-bold uppercase tracking-wider mb-5 border-b border-white/5 pb-4">
              Profile
            </h2>
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] uppercase tracking-wider text-secondary font-semibold">
                  Email
                </label>
                <input
                  value={user?.email || ''}
                  disabled
                  className="w-full bg-background border border-white/10 rounded-sm px-4 py-3 text-sm text-secondary cursor-not-allowed"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] uppercase tracking-wider text-secondary font-semibold">
                  Full Name
                </label>
                <input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full bg-background border border-white/10 rounded-sm px-4 py-3 text-sm focus:border-accent focus:outline-none transition-colors"
                  placeholder="Your name"
                />
              </div>
              {profileMsg && (
                <p className="text-xs text-emerald-400 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" /> {profileMsg}
                </p>
              )}
              {profileErr && (
                <p className="text-xs text-red-300 flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5" /> {profileErr}
                </p>
              )}
              <button
                type="submit"
                disabled={savingProfile}
                className="w-full py-3 bg-white/5 border border-white/10 hover:bg-white/10 text-xs font-semibold uppercase tracking-wider transition-colors rounded-sm flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {savingProfile ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save Changes'}
              </button>
            </form>
          </div>

          {/* Orders + Try-ons */}
          <div className="lg:col-span-2 space-y-8">
            <section className="bg-surface border border-white/5 rounded-2xl p-6">
              <h2 className="text-sm font-display font-bold uppercase tracking-wider mb-5 border-b border-white/5 pb-4 flex items-center gap-2">
                <Package className="w-4 h-4 text-accent" /> Order History
              </h2>
              {loading ? (
                <div className="py-8 flex justify-center">
                  <Loader2 className="w-5 h-5 animate-spin text-accent" />
                </div>
              ) : orders.length === 0 ? (
                <p className="py-6 text-center text-secondary text-xs uppercase tracking-widest">
                  No orders yet
                </p>
              ) : (
                <div className="space-y-3">
                  {orders.map((o) => (
                    <div
                      key={o.order_number}
                      className="flex items-center justify-between border border-white/5 rounded-lg px-4 py-3"
                    >
                      <div>
                        <p className="text-xs font-mono font-bold">{o.order_number}</p>
                        <p className="text-[10px] text-secondary mt-0.5">
                          {new Date(o.created_at).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs font-mono">
                          {o.total} {o.currency.toUpperCase()}
                        </p>
                        <p
                          className={`text-[10px] uppercase font-bold tracking-wider ${
                            statusColor[o.status] || 'text-secondary'
                          }`}
                        >
                          {o.status}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="bg-surface border border-white/5 rounded-2xl p-6">
              <h2 className="text-sm font-display font-bold uppercase tracking-wider mb-5 border-b border-white/5 pb-4 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-accent" /> Saved Try-On Fits
              </h2>
              {loading ? (
                <div className="py-8 flex justify-center">
                  <Loader2 className="w-5 h-5 animate-spin text-accent" />
                </div>
              ) : tryons.length === 0 ? (
                <p className="py-6 text-center text-secondary text-xs uppercase tracking-widest">
                  No saved fits yet
                </p>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                  {tryons
                    .filter((t) => t.result_url)
                    .map((t) => (
                      <div
                        key={t.id}
                        className="aspect-square rounded-lg overflow-hidden border border-white/5 bg-background"
                      >
                        <img
                          src={t.result_url as string}
                          alt={t.garment_label || 'Try-on result'}
                          className="w-full h-full object-cover"
                          loading="lazy"
                        />
                      </div>
                    ))}
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
    </div>
  )
}
