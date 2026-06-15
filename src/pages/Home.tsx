import { motion } from 'framer-motion'
import { ArrowRight, Sparkles, ShoppingBag } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useCart } from '../context/CartContext'

export default function Home() {
  const { addToCart } = useCart()
  const products = [
    { id: 1, name: 'VOSKI Essential Tee - White', price: '750 EGP', image: '/product1.jpg' },
    { id: 2, name: 'VOSKI Boxy Tee - White', price: '750 EGP', image: '/product2.jpg' },
    { id: 3, name: 'VSK Varsity Tee - Black', price: '750 EGP', image: '/product3.jpg' },
    { id: 4, name: 'VOSKI Chaos Backprint Tee - Black', price: '750 EGP', image: '/product4.jpg' },
  ]

  const handleAddToCart = (product: typeof products[0]) => {
    const numericPrice = Number(product.price.replace(/[^0-9.]/g, ''))
    addToCart({
      id: String(product.id),
      name: product.name,
      price: numericPrice,
      image: product.image,
    })
  }


  return (
    <div className="w-full font-sans">
      {/* Hero Section */}
      <section className="relative h-screen w-full flex items-center justify-center overflow-hidden">
        {/* Background Image */}
        <motion.div 
          initial={{ scale: 1.1, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 1.5, ease: "easeOut" }}
          className="absolute inset-0 z-0"
        >
          <img 
            src="https://images.unsplash.com/photo-1483985988355-763728e1935b?w=1600&q=80" 
            alt="VOSKI Hero" 
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-black/20" />
        </motion.div>

        {/* Hero Content */}
        <div className="relative z-10 flex flex-col items-center text-center px-6 mt-20">
          <motion.div
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 1, delay: 0.5 }}
          >
            <span className="text-accent tracking-[0.4em] uppercase text-sm font-semibold mb-6 block drop-shadow-lg font-mono">
              The Future of Fit
            </span>
            <h1 className="text-5xl md:text-8xl font-display font-bold uppercase tracking-tight mb-8 text-glow leading-none">
              VOSKI <br/>
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-white to-secondary">STUDIOS</span>
            </h1>
          </motion.div>
          
          <motion.div 
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 1, delay: 0.8 }}
            className="flex flex-col sm:flex-row gap-6 mt-8"
          >
            <a href="#shop" className="px-10 py-4 bg-white text-black font-semibold uppercase tracking-widest text-sm hover:bg-gray-200 transition-colors">
              Explore Collection
            </a>
            <Link to="/try-on" className="px-10 py-4 border border-white/30 backdrop-blur-sm text-white font-semibold uppercase tracking-widest text-sm hover:bg-white/10 hover:border-white transition-all flex items-center justify-center gap-2 group box-glow">
              <Sparkles className="w-4 h-4 text-accent group-hover:animate-pulse" />
              AI Try-On
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Featured AI Section */}
      <section className="py-32 bg-surface relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <motion.div 
            initial={{ opacity: 0, x: -50 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
          >
            <h2 className="text-4xl font-display font-bold mb-6">EXPERIENCE <br/> THE VIRTUAL FITTING ROOM</h2>
            <p className="text-secondary mb-10 leading-relaxed text-lg">
              Stop guessing your size. Upload your photo and let our advanced neural engine perfectly frame your next outfit. Welcome to the new standard of luxury shopping.
            </p>
            <Link to="/try-on" className="inline-flex items-center gap-4 text-accent hover:text-white transition-colors group uppercase tracking-widest text-sm font-bold">
              Try It Now
              <ArrowRight className="w-5 h-5 group-hover:translate-x-2 transition-transform" />
            </Link>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="relative h-[600px] w-full rounded-2xl overflow-hidden border border-white/10 box-glow"
          >
            <img src="https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=800&q=80" alt="AI Try On" className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent flex items-end p-8">
               <div className="w-full h-1 bg-white/20 rounded-full overflow-hidden">
                 <div className="w-1/2 h-full bg-accent animate-pulse" />
               </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Latest Collection */}
      <section id="shop" className="py-32 bg-background">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex justify-between items-end mb-16">
            <h2 className="text-3xl font-display font-bold uppercase tracking-widest">Latest Arrivals</h2>
            <a href="#shop" className="text-sm uppercase tracking-widest text-secondary hover:text-white transition-colors border-b border-secondary hover:border-white pb-1">View All</a>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {products.map((product, index) => (
              <motion.div 
                key={product.id}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: index * 0.2 }}
                className="group cursor-pointer"
                onClick={() => handleAddToCart(product)}
              >
                <div className="relative aspect-[3/4] overflow-hidden bg-surface mb-6 rounded-lg">
                  <img 
                    src={product.image} 
                    alt={product.name}
                    className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out opacity-80 group-hover:opacity-100"
                  />
                  <div className="absolute inset-0 bg-black/20 group-hover:bg-transparent transition-colors duration-500 flex items-center justify-center">
                    <span className="opacity-0 group-hover:opacity-100 transition-opacity bg-white text-black px-6 py-3 rounded-full uppercase text-xs font-bold tracking-wider flex items-center gap-2">
                      <ShoppingBag className="w-4 h-4" /> Add to Bag
                    </span>
                  </div>
                </div>
                <div className="flex justify-between items-center">
                  <h3 className="font-semibold tracking-wide text-lg">{product.name}</h3>
                  <span className="text-accent">{product.price}</span>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}

