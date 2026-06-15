import { useState, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Upload, Sparkles, CheckCircle2, RotateCcw, AlertCircle, ShoppingBag, Shirt, User } from 'lucide-react'
import { useCart } from '../context/CartContext'
import { apiRequest, ApiError } from '../lib/api'

interface PresetProduct {
  id: number;
  name: string;
  price: string;
  image: string;
  category: string;
}

export default function TryOn() {
  const [step, setStep] = useState(1) // 1: Upload, 2: Scanning, 3: Result
  const { addToCart } = useCart()
  
  // File States
  const [personFile, setPersonFile] = useState<File | null>(null)
  const [personPreview, setPersonPreview] = useState<string>('')
  
  const [clothFile, setClothFile] = useState<File | null>(null)
  const [clothPreview, setClothPreview] = useState<string>('')
  const [selectedLabel, setSelectedLabel] = useState<string>('')
  
  // Loading & Error States
  const [loadingPreset, setLoadingPreset] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [apiMode, setApiMode] = useState<'live' | 'simulated'>('simulated')
  const [resultImage, setResultImage] = useState<string>('')

  // Refs for file inputs
  const personInputRef = useRef<HTMLInputElement>(null)
  const clothInputRef = useRef<HTMLInputElement>(null)

  // Presets Collection
  const presets: PresetProduct[] = [
    { id: 1, name: 'VOSKI Essential Tee - White', price: '750 EGP', image: '/product1.jpg', category: 'upper_body' },
    { id: 2, name: 'VSK Varsity Tee - Black', price: '750 EGP', image: '/product3.jpg', category: 'upper_body' },
    { id: 3, name: 'VOSKI Chaos Backprint Tee - Black', price: '750 EGP', image: '/product4.jpg', category: 'upper_body' },
  ]

  const handlePersonUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0]
      setPersonFile(file)
      setPersonPreview(URL.createObjectURL(file))
      setError(null)
    }
  }

  const handleClothUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0]
      setClothFile(file)
      setClothPreview(URL.createObjectURL(file))
      setSelectedLabel(file.name.replace(/\.[^/.]+$/, '').replace(/_/g, ' '))
      setError(null)
    }
  }

  const handleSelectPreset = async (preset: PresetProduct) => {
    setLoadingPreset(true)
    setError(null)
    try {
      // Fetch preset image and convert it into a File object so the API receives it cleanly
      const response = await fetch(preset.image)
      const blob = await response.blob()
      const filename = `${preset.name.toLowerCase().replace(/\s+/g, '_')}.jpg`
      const file = new File([blob], filename, { type: 'image/jpeg' })
      
      setClothFile(file)
      setClothPreview(preset.image)
      setSelectedLabel(preset.name)
    } catch (err) {
      console.error('Failed to load preset garment:', err)
      setError('Failed to select preset garment. Please try uploading a custom image.')
    } finally {
      setLoadingPreset(false)
    }
  }

  const triggerPersonInput = () => personInputRef.current?.click()
  const triggerClothInput = () => clothInputRef.current?.click()

  const handleGenerateTryOn = async () => {
    if (!personFile || !clothFile) {
      setError('Please upload/select both your photo and a clothing photo.')
      return
    }

    setStep(2)
    setError(null)

    const formData = new FormData()
    formData.append('person_image', personFile)
    formData.append('cloth_image', clothFile)
    formData.append('category', 'upper_body')
    formData.append('garment_label', selectedLabel || '')

    try {
      // apiRequest attaches the auth token automatically when the user is signed
      // in, so the result is saved to their history server-side.
      const data = await apiRequest<{ tryon_image_url: string; mode: 'live' | 'simulated' }>(
        '/api/tryon',
        { method: 'POST', body: formData, isForm: true, auth: true }
      )
      setResultImage(data.tryon_image_url)
      setApiMode(data.mode)
      setStep(3)
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : 'Could not connect to the AI server. Please try again.'
      console.error('Try-On request failed:', err)
      setError(message)
      setStep(1)
    }
  }

  const handleAddToCartClick = () => {
    const name = clothFile ? clothFile.name.replace(/\.[^/.]+$/, "").replace(/_/g, " ") : 'Custom VOSKI Fit'
    addToCart({
      id: 'tryon-' + Date.now(),
      name: name.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' '),
      price: 750, // Updated fit price to 750 EGP
      image: resultImage || clothPreview || '/product1.jpg'
    })
  }


  const handleReset = () => {
    setStep(1)
    setPersonFile(null)
    setPersonPreview('')
    setClothFile(null)
    setClothPreview('')
    setSelectedLabel('')
    setResultImage('')
    setError(null)
  }

  return (
    <div className="min-h-screen pt-24 bg-background flex flex-col font-sans">
      <div className="flex-1 max-w-7xl mx-auto px-6 w-full py-8 flex flex-col lg:flex-row gap-10">
        
        {/* Left Side: Setup & Instructions */}
        <div className="w-full lg:w-1/3 flex flex-col justify-center">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8 }}
          >
            <div className="flex items-center gap-2 mb-2">
              <Sparkles className="w-5 h-5 text-accent" />
              <span className="text-accent uppercase tracking-widest text-xs font-semibold font-mono">Neural Engine v2</span>
            </div>
            <h1 className="text-4xl font-display font-bold uppercase tracking-widest mb-4">AI Fitting Room</h1>
            <p className="text-secondary mb-8 leading-relaxed">
              Step into the future of custom fitting. Upload a full-body photo of yourself and a flat/model image of the garment you wish to try on. Our advanced neural engine will generate a photorealistic fit map instantly.
            </p>

            {error && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-red-950/40 border border-red-500/30 p-4 rounded-lg mb-6 flex items-start gap-3"
              >
                <AlertCircle className="w-5 h-5 text-red-400 mt-0.5 flex-shrink-0" />
                <p className="text-xs text-red-200">{error}</p>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-surface border border-accent/20 p-5 rounded-xl space-y-4 mb-6 box-glow"
              >
                <h3 className="text-sm uppercase tracking-widest font-bold flex items-center gap-2 text-accent">
                  <CheckCircle2 className="w-4 h-4" /> Fitting Complete!
                </h3>
                <p className="text-xs text-secondary leading-relaxed">
                  The virtual fitting was processed in <span className="text-white font-bold">{apiMode === 'live' ? 'Live AI Mode' : 'High-Fidelity Demo Mode'}</span>. The model has mapped the draping dynamics of the selected garment onto your figure.
                </p>
                <div className="pt-2 flex gap-4">
                  <button onClick={handleReset} className="flex-1 py-3 border border-white/10 hover:border-white/30 text-white font-semibold uppercase tracking-wider text-[10px] transition-colors rounded-sm flex items-center justify-center gap-2">
                    <RotateCcw className="w-3.5 h-3.5" /> Try Another
                  </button>
                  <button onClick={handleAddToCartClick} className="flex-1 py-3 bg-accent hover:bg-accent/80 text-black font-semibold uppercase tracking-wider text-[10px] transition-colors rounded-sm flex items-center justify-center gap-2 cursor-pointer">
                    <ShoppingBag className="w-3.5 h-3.5" /> Checkout Fit
                  </button>
                </div>
              </motion.div>
            )}

            {/* Hidden native file inputs */}
            <input 
              type="file" 
              ref={personInputRef} 
              onChange={handlePersonUpload} 
              accept="image/*" 
              className="hidden" 
            />
            <input 
              type="file" 
              ref={clothInputRef} 
              onChange={handleClothUpload} 
              accept="image/*" 
              className="hidden" 
            />
          </motion.div>
        </div>

        {/* Right Side: Interactive Setup/Scanner Area */}
        <div className="w-full lg:w-2/3 min-h-[550px] bg-surface border border-white/5 rounded-2xl relative overflow-hidden flex flex-col justify-between p-6">
          <AnimatePresence mode="wait">
            
            {/* Step 1: Upload Zones */}
            {step === 1 && (
              <motion.div 
                key="upload-setup"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.02 }}
                className="flex-1 flex flex-col justify-between"
              >
                {/* Upload Cards Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 flex-1 items-stretch mb-6">
                  
                  {/* Upload Card 1: Person */}
                  <div 
                    onClick={triggerPersonInput}
                    className={`border border-dashed rounded-xl p-6 flex flex-col items-center justify-center text-center cursor-pointer transition-all duration-300 relative overflow-hidden group ${
                      personPreview 
                        ? 'border-accent/40 bg-accent/5' 
                        : 'border-white/10 hover:border-accent/30 hover:bg-white/5'
                    }`}
                  >
                    {personPreview ? (
                      <div className="absolute inset-0">
                        <img src={personPreview} alt="Person preview" className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-xs">
                          <Upload className="w-8 h-8 text-accent mb-2" />
                          <span className="text-[10px] uppercase font-bold tracking-widest text-accent">Replace Photo</span>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="w-16 h-16 rounded-full bg-white/5 border border-white/10 flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
                          <User className="w-6 h-6 text-secondary group-hover:text-accent transition-colors" />
                        </div>
                        <h3 className="font-semibold text-sm mb-1 uppercase tracking-wider">1. Your Photo</h3>
                        <p className="text-xs text-secondary max-w-[200px] leading-relaxed">
                          Upload a full-body or upper-body portrait photo.
                        </p>
                      </>
                    )}
                  </div>

                  {/* Upload Card 2: Cloth */}
                  <div 
                    onClick={triggerClothInput}
                    className={`border border-dashed rounded-xl p-6 flex flex-col items-center justify-center text-center cursor-pointer transition-all duration-300 relative overflow-hidden group ${
                      clothPreview 
                        ? 'border-accent/40 bg-accent/5' 
                        : 'border-white/10 hover:border-accent/30 hover:bg-white/5'
                    }`}
                  >
                    {clothPreview ? (
                      <div className="absolute inset-0">
                        <img src={clothPreview} alt="Garment preview" className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-xs">
                          <Upload className="w-8 h-8 text-accent mb-2" />
                          <span className="text-[10px] uppercase font-bold tracking-widest text-accent">Replace Garment</span>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="w-16 h-16 rounded-full bg-white/5 border border-white/10 flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
                          <Shirt className="w-6 h-6 text-secondary group-hover:text-accent transition-colors" />
                        </div>
                        <h3 className="font-semibold text-sm mb-1 uppercase tracking-wider">2. Garment Photo</h3>
                        <p className="text-xs text-secondary max-w-[200px] leading-relaxed">
                          Upload any cloth flatlay image or model item image.
                        </p>
                      </>
                    )}
                  </div>

                </div>

                {/* Preset Garment Selection */}
                <div className="border-t border-white/5 pt-6">
                  <h4 className="text-[10px] uppercase tracking-widest text-secondary font-bold mb-4 font-mono">
                    Or select a preset VOSKI item:
                  </h4>
                  <div className="grid grid-cols-3 gap-4">
                    {presets.map((preset) => (
                      <div 
                        key={preset.id}
                        onClick={() => handleSelectPreset(preset)}
                        className={`border rounded-lg p-2 flex items-center gap-3 cursor-pointer transition-all hover:bg-white/5 ${
                          clothPreview === preset.image 
                            ? 'border-accent bg-accent/10' 
                            : 'border-white/10'
                        }`}
                      >
                        <img src={preset.image} alt={preset.name} className="w-10 h-10 object-cover rounded-md" />
                        <div className="hidden md:block truncate">
                          <p className="text-[10px] font-semibold truncate uppercase tracking-wider">{preset.name}</p>
                          <p className="text-[9px] text-accent">{preset.price}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Generate Button */}
                <div className="pt-6">
                  <button 
                    onClick={handleGenerateTryOn}
                    disabled={!personFile || !clothFile || loadingPreset}
                    className={`w-full py-4 text-xs font-semibold uppercase tracking-widest transition-all rounded-sm flex items-center justify-center gap-2 ${
                      personFile && clothFile && !loadingPreset
                        ? 'bg-white text-black hover:bg-gray-200 box-glow cursor-pointer'
                        : 'bg-white/5 border border-white/10 text-secondary cursor-not-allowed'
                    }`}
                  >
                    {loadingPreset ? (
                      <div className="w-4 h-4 border-2 border-accent border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4 text-accent" />
                        Generate AI Virtual Fit
                      </>
                    )}
                  </button>
                </div>
              </motion.div>
            )}

            {/* Step 2: Scanning (Neural Processing) */}
            {step === 2 && (
              <motion.div 
                key="processing"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0"
              >
                {/* We render the uploaded person image as grayscale backdrop */}
                {personPreview && (
                  <img 
                    src={personPreview} 
                    alt="Scanning" 
                    className="w-full h-full object-cover opacity-35 grayscale" 
                  />
                )}
                
                {/* Scanning Vertical Line */}
                <div className="absolute left-0 w-full h-[2px] bg-accent shadow-[0_0_20px_#c0a062,0_0_35px_#c0a062] animate-scanner-line" />
                
                {/* Neural Progress Overlay */}
                <div className="absolute inset-0 flex flex-col items-center justify-center z-10 bg-black/40 backdrop-blur-md">
                  <div className="relative mb-6">
                    <div className="w-16 h-16 border-2 border-accent/20 border-t-accent rounded-full animate-spin" />
                    <Sparkles className="w-6 h-6 text-accent absolute top-5 left-5 animate-pulse" />
                  </div>
                  <h2 className="text-2xl font-display font-bold uppercase tracking-widest mb-2 text-glow">Processing Neural Fit</h2>
                  <p className="text-xs text-secondary font-mono tracking-widest animate-pulse">
                    MAPPING 3D MESH COORDINATES...
                  </p>
                  
                  {/* Small visual side-by-side of inputs inside loader */}
                  <div className="flex gap-4 mt-8 opacity-60">
                    {personPreview && <img src={personPreview} className="w-12 h-12 object-cover rounded-md border border-white/20" alt="p" />}
                    {clothPreview && <img src={clothPreview} className="w-12 h-12 object-cover rounded-md border border-white/20" alt="c" />}
                  </div>
                </div>
              </motion.div>
            )}

            {/* Step 3: Result Rendering */}
            {step === 3 && (
              <motion.div 
                key="rendering-result"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="absolute inset-0"
              >
                <img src={resultImage} alt="VOSKI AI Virtual Try-On Result" className="w-full h-full object-cover" />
                 
                {/* Live rendering framing and mode tag */}
                <div className="absolute inset-4 border border-white/10 pointer-events-none rounded-xl" />
                
                <div className="absolute top-8 left-8 flex gap-3">
                  <div className="px-3 py-1 bg-black/60 backdrop-blur-md border border-accent/30 text-accent text-[10px] uppercase tracking-widest rounded-sm font-mono flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-accent animate-ping" />
                    Live Render
                  </div>
                  
                  <div className="px-3 py-1 bg-black/60 backdrop-blur-md border border-white/10 text-white text-[10px] uppercase tracking-widest rounded-sm font-mono">
                    {apiMode === 'live' ? 'Replicate VTON' : 'Simulated'}
                  </div>
                </div>

                <div className="absolute bottom-8 right-8 flex gap-4">
                  <button 
                    onClick={handleReset} 
                    className="w-12 h-12 bg-black/60 backdrop-blur-md border border-white/20 rounded-full flex items-center justify-center text-white hover:bg-white hover:text-black transition-all"
                  >
                    <RotateCcw className="w-5 h-5" />
                  </button>
                  <button onClick={handleAddToCartClick} className="px-8 py-3 bg-white text-black font-semibold uppercase tracking-wider text-xs hover:bg-gray-200 transition-colors rounded-full flex items-center gap-2 box-glow cursor-pointer">
                    <ShoppingBag className="w-4 h-4" /> Add Try-On Fit to Cart
                  </button>
                </div>
              </motion.div>
            )}

          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}


