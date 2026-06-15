import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useCart } from '../context/CartContext'
import { CreditCard, CheckCircle2, Lock, ArrowLeft, AlertCircle } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { apiRequest, ApiError } from '../lib/api'

export default function Checkout() {
  const { cart, totalPrice, clearCart } = useCart()
  const { user } = useAuth()
  const navigate = useNavigate()

  const [phase, setPhase] = useState<1 | 2 | 3>(1) // 1: form, 2: processing, 3: success
  const [orderNumber, setOrderNumber] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  const [form, setForm] = useState({
    name: user?.full_name || '',
    email: user?.email || '',
    phone: '',
    address: '',
    city: '',
    zip: '',
    country: 'EG',
  })

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const validate = () => {
    const errs: Record<string, string> = {}
    if (!form.name.trim()) errs.name = 'Required'
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errs.email = 'Valid email required'
    if (!form.phone.trim()) errs.phone = 'Required'
    if (!form.address.trim()) errs.address = 'Required'
    if (!form.city.trim()) errs.city = 'Required'
    setFieldErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (cart.length === 0) {
      setError('Your bag is empty.')
      return
    }
    if (!validate()) return

    setPhase(2)
    try {
      // 1) Create the order + payment intent on the backend (prices are
      //    recomputed server-side; card data never passes through our server).
      const checkout = await apiRequest<{
        order: { order_number: string }
        provider: string
        client_secret: string
      }>('/api/checkout', {
        method: 'POST',
        auth: true,
        body: {
          items: cart.map((i) => ({
            product_id: /^\d+$/.test(i.id) ? Number(i.id) : null,
            name: i.name,
            image_url: i.image,
            price: i.price,
            quantity: i.quantity,
          })),
          shipping_name: form.name,
          shipping_email: form.email,
          shipping_phone: form.phone,
          shipping_address: form.address,
          shipping_city: form.city,
          shipping_zip: form.zip,
          shipping_country: form.country,
          payment_method: 'cod',
        },
      })

      const number = checkout.order.order_number

      // 2) Confirm payment.
      //    - Live Stripe: a PaymentElement would collect the card and confirm
      //      the client_secret here, then the webhook marks the order paid.
      //      (See DEPLOYMENT.md "Going live with Stripe".)
      //    - Test mode: confirm immediately; the backend validates state.
      await apiRequest(`/api/orders/${number}/confirm`, { method: 'POST', auth: true })

      setOrderNumber(number)
      clearCart()
      setPhase(3)
    } catch (err) {
      if (err instanceof ApiError && err.fields) {
        const mapped: Record<string, string> = {}
        Object.entries(err.fields).forEach(([k, v]) => {
          mapped[k.replace('shipping_', '')] = v[0]
        })
        setFieldErrors(mapped)
      }
      setError(err instanceof ApiError ? err.message : 'Checkout failed. Please try again.')
      setPhase(1)
    }
  }

  const input = (name: keyof typeof form, label: string, type = 'text', placeholder = '') => (
    <div className="space-y-1">
      <label className="text-[10px] uppercase tracking-wider text-secondary font-semibold">{label}</label>
      <input
        type={type}
        name={name}
        value={form[name]}
        onChange={handleChange}
        placeholder={placeholder}
        className={`w-full bg-surface border rounded-sm px-4 py-3 text-sm focus:outline-none transition-colors ${
          fieldErrors[name] ? 'border-red-500/50' : 'border-white/10 focus:border-accent'
        }`}
      />
      {fieldErrors[name] && <p className="text-[10px] text-red-300">{fieldErrors[name]}</p>}
    </div>
  )

  return (
    <div className="min-h-screen pt-24 bg-background flex flex-col font-sans">
      <div className="flex-1 max-w-6xl mx-auto px-6 w-full py-12 flex flex-col justify-center">
        <AnimatePresence mode="wait">
          {phase === 1 && (
            <motion.div
              key="checkout-form"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start"
            >
              <div className="lg:col-span-7 space-y-8">
                <div>
                  <Link to="/" className="inline-flex items-center gap-2 text-xs uppercase tracking-widest text-secondary hover:text-white transition-colors mb-4">
                    <ArrowLeft className="w-3.5 h-3.5" /> Back to Store
                  </Link>
                  <h1 className="text-3xl md:text-4xl font-display font-bold uppercase tracking-widest">Checkout & Payment</h1>
                  <p className="text-secondary text-sm mt-2">Secure checkout powered by Stripe.</p>
                </div>

                {error && (
                  <div className="p-4 bg-red-950/30 border border-red-500/20 text-red-200 text-xs rounded-sm flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" /> {error}
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="space-y-4">
                    <h3 className="text-xs uppercase tracking-widest font-bold text-accent font-mono">1. Delivery Address</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {input('name', 'Full Name *', 'text', 'Your name')}
                      {input('email', 'Email *', 'email', 'you@example.com')}
                    </div>
                    {input('phone', 'Phone Number *', 'tel', '01xxxxxxxxx')}
                    {input('address', 'Address *', 'text', 'Street address')}
                    <div className="grid grid-cols-2 gap-4">
                      {input('city', 'City *', 'text', 'Cairo')}
                      {input('zip', 'Postal Code', 'text', '11511')}
                    </div>
                  </div>

                  <div className="space-y-4 pt-4 border-t border-white/5">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs uppercase tracking-widest font-bold text-accent font-mono">2. Payment</h3>
                      <div className="flex items-center gap-1.5 text-secondary text-[10px] uppercase font-mono">
                        <Lock className="w-3.5 h-3.5 text-accent" /> Secure
                      </div>
                    </div>

                    <div className="bg-accent/5 border border-accent/30 rounded-lg p-4 text-xs text-secondary flex items-start gap-3">
                      <CreditCard className="w-5 h-5 text-accent mt-0.5 flex-shrink-0" />
                      <span>
                        <b className="text-white block mb-1 uppercase tracking-wider text-[11px]">Cash on Delivery</b>
                        Pay with cash when your order arrives at your door. No card details needed —
                        just confirm your address and phone number above.
                      </span>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={cart.length === 0}
                    className={`w-full py-4 text-xs font-bold uppercase tracking-widest transition-all rounded-sm flex items-center justify-center gap-2 ${
                      cart.length > 0
                        ? 'bg-white text-black hover:bg-gray-200 cursor-pointer box-glow'
                        : 'bg-white/5 border border-white/10 text-secondary cursor-not-allowed'
                    }`}
                  >
                    Place Order — Pay {totalPrice} EGP on Delivery
                  </button>
                </form>
              </div>

              {/* Order summary */}
              <div className="lg:col-span-5 bg-surface border border-white/5 rounded-2xl p-6 space-y-6 box-glow self-start">
                <h3 className="text-sm font-display font-bold uppercase tracking-wider border-b border-white/5 pb-4">Order Summary</h3>
                {cart.length === 0 ? (
                  <div className="py-8 text-center text-secondary text-xs uppercase tracking-widest">No items in bag</div>
                ) : (
                  <div className="space-y-4 max-h-80 overflow-y-auto pr-2 scrollbar-thin">
                    {cart.map((item) => (
                      <div key={item.id} className="flex gap-4 items-center">
                        <img src={item.image} alt={item.name} className="w-14 h-14 object-cover rounded-md bg-white/5 border border-white/5 flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <h4 className="text-xs font-semibold uppercase tracking-wider truncate">{item.name}</h4>
                          <p className="text-[10px] text-secondary mt-0.5">Qty: {item.quantity}</p>
                        </div>
                        <span className="text-xs font-mono font-semibold">{item.price * item.quantity} EGP</span>
                      </div>
                    ))}
                  </div>
                )}
                <div className="border-t border-white/5 pt-4 space-y-2 text-xs">
                  <div className="flex justify-between text-secondary"><span>Subtotal</span><span className="font-mono">{totalPrice} EGP</span></div>
                  <div className="flex justify-between text-secondary"><span>Shipping</span><span className="uppercase text-accent font-bold">Free</span></div>
                  <div className="flex justify-between text-sm font-semibold border-t border-white/5 pt-4">
                    <span className="uppercase tracking-wider">Total</span>
                    <span className="font-mono text-accent text-base">{totalPrice} EGP</span>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {phase === 2 && (
            <motion.div key="processing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-center max-w-md mx-auto py-16 space-y-6">
              <div className="relative w-20 h-20 mx-auto">
                <div className="absolute inset-0 border-2 border-accent/20 rounded-full" />
                <div className="absolute inset-0 border-2 border-t-accent rounded-full animate-spin" />
                <Lock className="w-6 h-6 text-accent absolute top-7 left-7 animate-pulse" />
              </div>
              <h2 className="text-xl font-display font-bold uppercase tracking-widest text-glow">Authorizing Payment</h2>
              <p className="text-xs text-secondary font-mono tracking-widest animate-pulse">Creating order &amp; confirming transaction…</p>
            </motion.div>
          )}

          {phase === 3 && (
            <motion.div key="success" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="max-w-md mx-auto text-center bg-surface border border-accent/20 rounded-2xl p-8 space-y-6 box-glow">
              <div className="w-16 h-16 rounded-full bg-accent/10 border border-accent/30 flex items-center justify-center mx-auto mb-2">
                <CheckCircle2 className="w-8 h-8 text-accent" />
              </div>
              <div>
                <h2 className="text-2xl font-display font-bold uppercase tracking-widest text-glow mb-1">Order Confirmed</h2>
                <p className="text-xs text-accent font-mono uppercase tracking-widest">Thank you</p>
              </div>
              <div className="w-full bg-black/30 border border-white/5 rounded-lg p-5 text-left space-y-3 font-mono text-xs">
                <div className="flex justify-between border-b border-white/5 pb-2"><span className="text-secondary">Order ID:</span><span className="text-white font-bold">{orderNumber}</span></div>
                <div className="flex justify-between"><span className="text-secondary">Payment:</span><span className="text-accent font-bold">CASH ON DELIVERY</span></div>
                <div className="flex justify-between"><span className="text-secondary">Status:</span><span className="text-emerald-400 font-bold">PROCESSING</span></div>
              </div>
              <p className="text-xs text-secondary leading-relaxed">A confirmation has been sent to {form.email}. Please have {totalPrice} EGP ready in cash when your order arrives. You can track this order from your account.</p>
              <div className="flex gap-3">
                <button onClick={() => navigate('/account')} className="flex-1 py-3.5 border border-white/10 text-xs font-bold uppercase tracking-widest hover:bg-white/5 transition-colors rounded-sm">View Orders</button>
                <Link to="/" className="flex-1 py-3.5 bg-white text-black text-xs font-bold uppercase tracking-widest hover:bg-gray-200 transition-colors rounded-sm flex items-center justify-center">Return to Shop</Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
