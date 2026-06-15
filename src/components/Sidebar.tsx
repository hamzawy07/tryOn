import { Link, useLocation } from 'react-router-dom'
import { ShoppingBag, Sparkles, Info, User, LogIn } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export default function Sidebar() {
  const location = useLocation()
  const { isAuthenticated } = useAuth()

  const navItems = [
    { name: 'Shop Collection', path: '/', icon: ShoppingBag },
    { name: 'AI Virtual Try-On', path: '/try-on', icon: Sparkles },
    { name: 'About Project', path: '/about', icon: Info },
    isAuthenticated
      ? { name: 'My Account', path: '/account', icon: User }
      : { name: 'Sign In', path: '/login', icon: LogIn },
  ]

  // Custom SVG Icons for social links
  const InstagramIcon = () => (
    <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.051.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" />
    </svg>
  )

  const TikTokIcon = () => (
    <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
      <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.03 1.62 4.2 1.25 1.46 3.02 2.37 4.93 2.61v3.8c-1.74-.04-3.46-.62-4.88-1.65-.24-.18-.46-.38-.68-.58-.02.43-.01.87-.01 1.3 0 3.39-.93 6.64-3.16 8.76-2.58 2.45-6.38 3.07-9.59 1.77C1.04 18.9-1.04 14.88.35 11.23c.96-2.51 3.34-4.38 6.03-4.66.12-.01.25-.01.37-.02.01 1.34 0 2.68.01 4.02-1.64.08-3.23.95-3.92 2.46-.86 1.88-.33 4.29 1.28 5.56 1.7 1.34 4.39 1.2 5.92-.35.91-.92 1.37-2.18 1.37-3.48V0h1.1z" />
    </svg>
  )

  return (
    <aside className="fixed left-0 top-0 bottom-0 w-64 bg-surface border-r border-white/5 flex flex-col justify-between p-8 z-40 hidden lg:flex font-sans">
      <div className="space-y-12">
        {/* Brand Logo */}
        <div>
          <Link to="/" className="text-3xl font-display font-bold tracking-[0.3em] uppercase text-glow block">
            VOSKI
          </Link>
          <span className="text-[9px] uppercase tracking-widest text-secondary/60 mt-1 block font-mono">
            AI Fashion Platform
          </span>
        </div>

        {/* Navigation Section */}
        <nav className="space-y-2">
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive = location.pathname === item.path
            return (
              <Link
                key={item.name}
                to={item.path}
                className={`flex items-center gap-4 px-4 py-3.5 rounded-lg text-sm font-semibold tracking-wider uppercase transition-all group ${
                  isActive
                    ? 'bg-white/5 border border-white/10 text-accent font-bold box-glow-small'
                    : 'text-secondary hover:text-white hover:bg-white/2 border border-transparent'
                }`}
              >
                <Icon className={`w-4 h-4 transition-colors ${isActive ? 'text-accent' : 'text-secondary group-hover:text-white'}`} />
                {item.name}
              </Link>
            )
          })}
        </nav>
      </div>

      {/* Footer / Connect Section */}
      <div className="space-y-6">
        <div className="w-full h-[1px] bg-white/5" />
        <div>
          <h4 className="text-[9px] uppercase tracking-widest text-secondary/60 font-bold mb-3 font-mono">
            Connect With Us
          </h4>
          <div className="flex gap-4">
            <a
              href="https://www.instagram.com/voskistudios/"
              target="_blank"
              rel="noopener noreferrer"
              className="w-10 h-10 rounded-full border border-white/10 flex items-center justify-center text-secondary hover:text-accent hover:border-accent/40 hover:bg-accent/5 transition-all"
            >
              <InstagramIcon />
            </a>
            <a
              href="https://www.tiktok.com/@voskistudios"
              target="_blank"
              rel="noopener noreferrer"
              className="w-10 h-10 rounded-full border border-white/10 flex items-center justify-center text-secondary hover:text-accent hover:border-accent/40 hover:bg-accent/5 transition-all"
            >
              <TikTokIcon />
            </a>
          </div>
        </div>
        <p className="text-[9px] text-secondary/40 font-mono">
          &copy; 2026 VOSKI Studios.<br />Graduation Showcase.
        </p>
      </div>
    </aside>
  )
}
