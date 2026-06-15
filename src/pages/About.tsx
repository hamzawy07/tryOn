import { motion } from 'framer-motion'
import { Sparkles, Cpu, Award, Layers } from 'lucide-react'

export default function About() {
  const techStack = {
    frontend: ['React 18', 'Vite', 'Framer Motion', 'Lucide React', 'Tailwind CSS v3'],
    backend: ['Flask (Python)', 'CORS Middleware', 'Dotenv Configuration', 'Werkzeug Image Handling'],
    ai_engine: ['FASHN Virtual Try-On API', 'Diffusion-based Garment Transfer', 'Identity-Preserving Inference']
  }

  return (
    <div className="min-h-screen pt-24 bg-background flex flex-col font-sans">
      <div className="max-w-5xl mx-auto px-6 py-16 flex-grow flex flex-col justify-center">
        
        {/* Title */}
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="text-center mb-16"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/5 border border-white/10 rounded-full mb-4">
            <Award className="w-4 h-4 text-accent" />
            <span className="text-[10px] font-mono tracking-widest text-accent uppercase font-bold">Graduation Project Showcase</span>
          </div>
          <h1 className="text-4xl md:text-6xl font-display font-bold uppercase tracking-widest text-glow mb-6">
            About VOSKI Studios
          </h1>
          <div className="w-20 h-0.5 bg-accent mx-auto" />
        </motion.div>

        {/* Section 1: Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 mb-20 items-center">
          <motion.div 
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
          >
            <h2 className="text-2xl font-display font-bold mb-6 flex items-center gap-3">
              <Sparkles className="w-5 h-5 text-accent" /> Project Vision
            </h2>
            <p className="text-secondary leading-relaxed mb-4">
              VOSKI Studios is a concept fashion e-commerce storefront integrated with a state-of-the-art **AI Virtual Try-On (VTON)** system. Designed as a graduation project, this application aims to bridge the gap between online convenience and physical fitting rooms.
            </p>
            <p className="text-secondary leading-relaxed">
              By uploading a personal portrait and a garment flatlay, consumers can instantly render themselves wearing the item. This minimizes size uncertainty, boosts shopping confidence, and significantly reduces logistics return rates.
            </p>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="bg-surface border border-white/5 p-8 rounded-2xl relative box-glow"
          >
            <div className="absolute top-4 right-4 text-accent opacity-20">
              <Cpu className="w-16 h-16" />
            </div>
            <h3 className="font-display font-bold uppercase tracking-wider text-accent mb-4">API Capabilities</h3>
            <ul className="space-y-3 text-sm text-secondary font-mono">
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-accent" /> Dual Multipart Image Uploads
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-accent" /> Real-time 3D Garment Draping
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-accent" /> Live Diffusion Denoising
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-accent" /> Demo Fail-safe Simulation Mode
              </li>
            </ul>
          </motion.div>
        </div>

        {/* Section 2: Tech Stack */}
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.5 }}
          className="bg-surface border border-white/5 p-8 md:p-12 rounded-2xl mb-12"
        >
          <h2 className="text-2xl font-display font-bold mb-10 flex items-center gap-3">
            <Layers className="w-5 h-5 text-accent" /> Architecture & Technologies
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Frontend */}
            <div className="space-y-4">
              <h3 className="font-semibold uppercase tracking-wider text-sm border-b border-white/10 pb-2">Frontend Stack</h3>
              <ul className="space-y-2 text-sm text-secondary font-mono">
                {techStack.frontend.map(tech => (
                  <li key={tech} className="hover:text-white transition-colors">{tech}</li>
                ))}
              </ul>
            </div>

            {/* Backend */}
            <div className="space-y-4">
              <h3 className="font-semibold uppercase tracking-wider text-sm border-b border-white/10 pb-2">Backend Server</h3>
              <ul className="space-y-2 text-sm text-secondary font-mono">
                {techStack.backend.map(tech => (
                  <li key={tech} className="hover:text-white transition-colors">{tech}</li>
                ))}
              </ul>
            </div>

            {/* AI Engine */}
            <div className="space-y-4">
              <h3 className="font-semibold uppercase tracking-wider text-sm border-b border-white/10 pb-2">AI Neural Engine</h3>
              <ul className="space-y-2 text-sm text-secondary font-mono">
                {techStack.ai_engine.map(tech => (
                  <li key={tech} className="hover:text-white transition-colors text-glow-small">{tech}</li>
                ))}
              </ul>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
