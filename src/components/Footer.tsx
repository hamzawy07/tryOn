export default function Footer() {
  return (
    <footer className="bg-surface border-t border-white/10 pt-20 pb-10">
      <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-4 gap-12">
        <div className="col-span-1 md:col-span-2">
          <h2 className="text-2xl font-display font-bold tracking-[0.2em] mb-4">VOSKI</h2>
          <p className="text-secondary text-sm leading-relaxed max-w-sm">
            Redefining modern luxury streetwear. Crafted for the bold, designed for the future. Experience the next generation of fashion.
          </p>
        </div>
        
        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider mb-6 text-foreground">Explore</h3>
          <ul className="space-y-4 text-sm text-secondary">
            <li><a href="#" className="hover:text-accent transition-colors">New Arrivals</a></li>
            <li><a href="#" className="hover:text-accent transition-colors">Best Sellers</a></li>
            <li><a href="/try-on" className="hover:text-accent transition-colors">AI Try-On</a></li>
            <li><a href="#" className="hover:text-accent transition-colors">Lookbook</a></li>
          </ul>
        </div>
        
        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider mb-6 text-foreground">Connect</h3>
          <ul className="space-y-4 text-sm text-secondary">
            <li><a href="https://www.instagram.com/voskistudios/" target="_blank" rel="noopener noreferrer" className="hover:text-accent transition-colors">Instagram</a></li>
            <li><a href="https://www.tiktok.com/@voskistudios" target="_blank" rel="noopener noreferrer" className="hover:text-accent transition-colors">TikTok</a></li>
            <li><a href="#" className="hover:text-accent transition-colors">Support</a></li>

          </ul>
        </div>
      </div>
      
      <div className="max-w-7xl mx-auto px-6 mt-20 pt-8 border-t border-white/5 flex flex-col md:flex-row items-center justify-between text-xs text-secondary">
        <p>&copy; 2026 VOSKI Studios. All rights reserved.</p>
        <div className="flex gap-4 mt-4 md:mt-0">
          <a href="#" className="hover:text-white transition-colors">Privacy Policy</a>
          <a href="#" className="hover:text-white transition-colors">Terms of Service</a>
        </div>
      </div>
    </footer>
  )
}
