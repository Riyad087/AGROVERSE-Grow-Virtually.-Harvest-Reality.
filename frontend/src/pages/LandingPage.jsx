import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Sprout, MapPin, ShieldCheck, Gamepad2, ShoppingBag, ArrowRight, CheckCircle2,
  Sun, Wheat, Truck, Wallet,
} from 'lucide-react'
import { api } from '../services/api'
import { useAuth } from '../contexts/AuthContext'

export default function LandingPage() {
  const { user } = useAuth()
  const [farms, setFarms] = useState([])
  const [crops, setCrops] = useState([])

  useEffect(() => {
    api.get('/farms').then((d) => setFarms(d.farms || [])).catch(() => {})
    api.get('/crops').then((d) => setCrops((d.crops || []).slice(0, 6))).catch(() => {})
  }, [])

  const homeTarget =
    user?.role === 'farmer'
      ? '/farmer'
      : user?.role === 'admin' || user?.role === 'super_admin'
      ? '/admin'
      : user
      ? '/dashboard'
      : '/auth'

  return (
    <div className="min-h-screen bg-[#f6f5ef] text-stone-800">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-stone-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-forest-700 to-forest-500 flex items-center justify-center text-white shadow">
              <Sprout className="w-5 h-5" />
            </div>
            <div>
              <div className="font-display font-bold text-xl leading-none text-forest-950">AgroVerse</div>
              <div className="text-[10px] font-semibold tracking-wider uppercase text-forest-700">
                Grow Virtually · Harvest Reality
              </div>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-stone-600">
            <a href="#how-it-works" className="hover:text-forest-800">How It Works</a>
            <a href="#farms" className="hover:text-forest-800">Real Farms</a>
            <a href="#crops" className="hover:text-forest-800">Crop Catalog</a>
            <Link to="/marketplace" className="hover:text-forest-800">Marketplace</Link>
          </nav>

          <div className="flex items-center gap-3">
            {user ? (
              <Link
                to={homeTarget}
                className="px-4 py-2 rounded-xl bg-forest-700 text-white text-sm font-semibold hover:bg-forest-800 transition flex items-center gap-1.5"
              >
                Open Dashboard <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link to="/auth" className="px-4 py-2 rounded-xl text-sm font-semibold text-forest-900 hover:bg-forest-50 transition">
                  Sign In
                </Link>
                <Link
                  to="/auth?mode=register"
                  className="px-4 py-2 rounded-xl bg-forest-700 text-white text-sm font-semibold hover:bg-forest-800 transition shadow-sm"
                >
                  Start Farming
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-forest-950 via-forest-900 to-forest-800 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28 grid lg:grid-cols-2 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/20 text-harvest-400 text-xs font-semibold mb-6">
              <Sun className="w-4 h-4" /> Real Physical Land in Bangladesh · Verified Virtual Farm
            </span>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold leading-[1.08] tracking-tight">
              Grow Virtually. <span className="text-harvest-400">Harvest Reality.</span>
            </h1>
            <p className="mt-5 text-lg text-forest-100/90 max-w-xl leading-relaxed">
              Reserve real demarcated agricultural plots across Savar, Bogura, Gazipur, and Jashore.
              Track verified field operations through an interactive 2D virtual farm, and receive,
              sell back, or trade your real harvest.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to={homeTarget}
                className="px-6 py-3.5 rounded-xl bg-harvest-400 text-forest-950 font-bold text-sm hover:bg-harvest-500 transition shadow-lg flex items-center gap-2"
              >
                Explore Your Virtual Farm <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/marketplace"
                className="px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold text-sm transition flex items-center gap-2"
              >
                <ShoppingBag className="w-4 h-4" /> Browse Fresh Marketplace
              </Link>
            </div>

            <div className="mt-10 grid grid-cols-3 gap-4 pt-8 border-t border-white/15">
              <div>
                <div className="text-2xl font-display font-bold text-harvest-400">4 Farms</div>
                <div className="text-xs text-forest-200">GPS-verified BD estates</div>
              </div>
              <div>
                <div className="text-2xl font-display font-bold text-harvest-400">12 Crops</div>
                <div className="text-xs text-forest-200">9 verified growth stages</div>
              </div>
              <div>
                <div className="text-2xl font-display font-bold text-harvest-400">100% Real</div>
                <div className="text-xs text-forest-200">Admin-verified evidence</div>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.55 }}
            className="relative"
          >
            <div className="rounded-3xl overflow-hidden border-4 border-white/15 shadow-2xl">
              <img
                src="https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1000&q=80"
                alt="AgroVerse sunlit Bangladesh agricultural farmland"
                className="w-full h-80 sm:h-96 object-cover"
              />
            </div>
            <div className="mt-4 sm:mt-0 sm:absolute sm:-bottom-6 sm:-left-6 bg-white text-stone-900 rounded-2xl p-4 shadow-xl border border-stone-200 max-w-xs">
              <div className="flex items-center gap-2 text-forest-700 font-bold text-xs uppercase">
                <ShieldCheck className="w-4 h-4" /> Verified Real-World Sync
              </div>
              <p className="text-xs text-stone-600 mt-1">
                Every stage in your Phaser 2D virtual plot unlocks only after our assigned farmer uploads field evidence and Farm Admin verifies it.
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="text-center max-w-2xl mx-auto">
          <span className="text-xs font-bold uppercase tracking-wider text-forest-700">End-to-End Traceability</span>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-forest-950 mt-2">
            From Virtual Selection to Physical Harvest
          </h2>
        </div>

        <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { icon: MapPin, title: '1. Reserve Physical Plot', desc: 'Pick 100–1,000 sqft dedicated or shared plots across Savar, Bogura, Gazipur, or Jashore.' },
            { icon: Wheat, title: '2. Start Crop Cycle', desc: 'Choose from 12 seasonal crops. Real physical tasks automatically dispatch to your farm’s field farmer.' },
            { icon: Gamepad2, title: '3. Track Virtually & Live', desc: 'Watch your Phaser 2D farm evolve strictly as real farmer photos and stages are admin-verified.' },
            { icon: Truck, title: '4. Harvest Your Way', desc: 'Request home delivery, visit for farm pickup, sell back to AgroVerse, or list on the marketplace.' },
          ].map((step) => {
            const Icon = step.icon
            return (
              <div key={step.title} className="bg-white rounded-2xl p-6 border border-stone-200 shadow-sm">
                <div className="w-11 h-11 rounded-xl bg-forest-100 text-forest-800 flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-display font-bold text-lg text-forest-950">{step.title}</h3>
                <p className="text-sm text-stone-600 mt-2 leading-relaxed">{step.desc}</p>
              </div>
            )
          })}
        </div>
      </section>

      {/* Featured Farms */}
      <section id="farms" className="bg-white border-y border-stone-200 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-forest-700">Physical Agro Estates</span>
              <h2 className="font-display text-3xl font-bold text-forest-950 mt-1">Active Farms Across Bangladesh</h2>
            </div>
            <Link to="/auth" className="text-sm font-semibold text-forest-700 hover:underline flex items-center gap-1">
              Sign in to book plots <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {farms.map((f) => (
              <div key={f.id} className="rounded-2xl border border-stone-200 overflow-hidden bg-[#f6f5ef] flex flex-col">
                <img src={f.images?.[0]} alt={f.name} className="h-40 w-full object-cover" />
                <div className="p-4 flex-1 flex flex-col">
                  <div className="text-xs font-semibold text-forest-700">{f.location}</div>
                  <h3 className="font-display font-bold text-base text-forest-950 mt-1">{f.name}</h3>
                  <p className="text-xs text-stone-600 mt-1.5 line-clamp-2 flex-1">{f.soil_info}</p>
                  <div className="mt-3 pt-3 border-t border-stone-200 flex items-center justify-between text-xs font-semibold">
                    <span className="text-forest-800">{f.available_plots} Available Plots</span>
                    <span className="text-stone-500">{f.weather?.temp_c}°C · {f.weather?.condition}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Crops */}
      <section id="crops" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex items-end justify-between mb-8">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-forest-700">Dynamic Catalog</span>
            <h2 className="font-display text-3xl font-bold text-forest-950 mt-1">Cultivate 12 High-Demand Crops</h2>
          </div>
          <Link to="/auth" className="text-sm font-semibold text-forest-700 hover:underline">View all 12 crops →</Link>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {crops.map((c) => (
            <div key={c.id} className="bg-white rounded-2xl p-4 border border-stone-200 flex gap-4 items-center">
              <img src={c.image_url} alt={c.name} className="w-20 h-20 rounded-xl object-cover shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-semibold text-forest-700">{c.category}</div>
                <div className="font-display font-bold text-lg text-forest-950">{c.name}</div>
                <div className="text-xs text-stone-500 mt-0.5">
                  ~{c.estimated_growing_days} days · Est. {c.expected_yield_min_kg}–{c.expected_yield_max_kg} kg
                </div>
                <div className="text-xs font-semibold text-forest-800 mt-1">
                  Buyback: ৳{c.buyback_price_bdt}/kg · Market: ~৳{c.estimated_market_price_bdt}/kg
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Transparent Agricultural Risk Disclosure Banner */}
        <div className="mt-12 rounded-2xl bg-amber-50 border border-amber-200 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div className="text-sm text-amber-950">
              <strong>Transparent Real-World Agriculture Policy:</strong> AgroVerse connects every virtual plot to real physical farmland and verified agronomy. Because actual crops depend on weather and biological factors, yields and financial returns are never artificially guaranteed.
            </div>
          </div>
          <Link
            to="/auth"
            className="px-4 py-2 rounded-xl bg-forest-800 text-white text-sm font-semibold shrink-0 hover:bg-forest-900"
          >
            Try Live Platform
          </Link>
        </div>
      </section>

      <footer className="bg-forest-950 text-forest-200 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm">
          <div className="flex items-center gap-2 font-display font-bold text-white">
            <Sprout className="w-5 h-5 text-harvest-400" /> AgroVerse Bangladesh
          </div>
          <div className="flex items-center gap-4 text-xs">
            <span className="flex items-center gap-1"><Wallet className="w-3.5 h-3.5" /> bKash · Nagad · SSLCommerz</span>
            <span>© {new Date().getFullYear()} AgroVerse AgriTech Platform</span>
          </div>
        </div>
      </footer>
    </div>
  )
}
