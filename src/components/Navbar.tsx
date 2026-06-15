import { Link, useNavigate } from 'react-router-dom'
import { motion, useScroll, useTransform, useMotionValueEvent } from 'framer-motion'
import { ShoppingBag, Menu, User, X } from 'lucide-react'
import { useState } from 'react'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'

export default function Navbar() {
  const { scrollY } = useScroll()
  const [isScrolled, setIsScrolled] = useState(false)
  const [bgOpacity, setBgOpacity] = useState(0)
  const [mobileOpen, setMobileOpen] = useState(false)
  const { totalCount, setIsCartOpen } = useCart()
  const { isAuthenticated } = useAuth()
  const navigate = useNavigate()

  // Drive the background opacity from scroll (state-based so it re-renders correctly).
  const opacity = useTransform(scrollY, [0, 100], [0, 0.9])
  useMotionValueEvent(opacity, 'change', (v) => setBgOpacity(v))
  useMotionValueEvent(scrollY, 'change', (latest) => setIsScrolled(latest > 50))

  const handleAccount = () => navigate(isAuthenticated ? '/account' : '/login')

  return (
    <motion.header
      style={{ backgroundColor: `rgba(10, 10, 10, ${bgOpacity})` }}
      className={`fixed top-0 left-0 w-full z-50 transition-colors duration-500 ${
        isScrolled ? 'backdrop-blur-md border-b border-white/5' : ''
      }`}
    >
      {/* Offset contents to align with the fixed 16rem (w-64) sidebar on desktop */}
      <div className="max-w-7xl mx-auto px-6 h-24 flex items-center justify-between lg:pl-64">
        {/* Left: mobile menu + tablet links */}
        <div className="flex items-center gap-6 w-1/3">
          <button
            onClick={() => setMobileOpen((o) => !o)}
            className="text-foreground hover:text-accent transition-colors lg:hidden"
            aria-label="Toggle menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
          <div className="hidden md:flex lg:hidden gap-6 text-sm tracking-widest uppercase font-mono">
            <Link to="/" className="hover:text-accent transition-colors">Shop</Link>
            <Link to="/try-on" className="hover:text-accent transition-colors">Try On</Link>
            <Link to="/about" className="hover:text-accent transition-colors">About</Link>
          </div>
        </div>

        {/* Center: logo (mobile) */}
        <div className="flex justify-center w-1/3 lg:hidden">
          <Link to="/" className="text-3xl font-display font-bold tracking-[0.3em] uppercase text-glow">
            VOSKI
          </Link>
        </div>

        {/* Right: actions */}
        <div className="flex items-center justify-end gap-6 w-1/3 ml-auto">
          <button
            onClick={handleAccount}
            className="text-foreground hover:text-accent transition-colors hidden md:block"
            aria-label={isAuthenticated ? 'Account' : 'Sign in'}
          >
            <User className="w-5 h-5" />
          </button>
          <button
            onClick={() => setIsCartOpen(true)}
            className="text-foreground hover:text-accent transition-colors flex items-center gap-2 relative"
            aria-label="Open cart"
          >
            <ShoppingBag className="w-5 h-5" />
            {totalCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 text-[9px] bg-accent text-black w-4 h-4 rounded-full flex items-center justify-center font-bold border border-background">
                {totalCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Mobile dropdown menu */}
      {mobileOpen && (
        <motion.nav
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="lg:hidden bg-surface border-b border-white/5 px-6 py-4 flex flex-col gap-1 backdrop-blur-md"
          onClick={() => setMobileOpen(false)}
        >
          <Link to="/" className="py-3 text-sm uppercase tracking-widest hover:text-accent">Shop</Link>
          <Link to="/try-on" className="py-3 text-sm uppercase tracking-widest hover:text-accent">AI Try-On</Link>
          <Link to="/about" className="py-3 text-sm uppercase tracking-widest hover:text-accent">About</Link>
          <Link
            to={isAuthenticated ? '/account' : '/login'}
            className="py-3 text-sm uppercase tracking-widest text-accent"
          >
            {isAuthenticated ? 'My Account' : 'Sign In'}
          </Link>
        </motion.nav>
      )}
    </motion.header>
  )
}
