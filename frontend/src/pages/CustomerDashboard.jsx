import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Sprout, Gamepad2, MapPin, PackageCheck, Wallet, Award, ArrowRight,
  Calendar, CheckCircle2, AlertTriangle,
} from 'lucide-react'
import { api } from '../services/api'
import { useAuth } from '../contexts/AuthContext'

export default function CustomerDashboard() {
  const { user, wallet, gameProfile } = useAuth()
  const [cycles, setCycles] = useState([])
  const [bookings, setBookings] = useState([])
  const [harvests, setHarvests] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      api.get('/farming-cycles'),
      api.get('/bookings/my-bookings'),
      api.get('/harvests'),
    ])
      .then(([cRes, bRes, hRes]) => {
        setCycles(cRes.cycles || [])
        setBookings(bRes.bookings || [])
        setHarvests(hRes.harvests || [])
      })
      .finally(() => setLoading(false))
  }, [])

  const pendingDecisions = harvests.filter((h) => h.verification_status === 'approved' && h.decision_status === 'pending')
  const readyBookings = bookings.filter((b) => b.status === 'confirmed' && Number(b.active_cycles_count) === 0)

  if (loading) {
    return <div className="p-12 text-center text-stone-500">Loading your AgroVerse farm hub...</div>
  }

  return (
    <div className="space-y-6">
      {/* Greeting Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-forest-900 via-forest-800 to-forest-700 text-white p-6 sm:p-8 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-harvest-400">
            Grow Virtually · Harvest Reality
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold mt-1">
            Welcome back, {user?.full_name}
          </h1>
          <p className="text-sm text-forest-100/90 mt-1.5 max-w-xl">
            Monitor real physical operations across your leased Bangladesh farm plots and explore your synchronized 2D virtual farm.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/virtual-farm"
            className="px-4 py-2.5 rounded-xl bg-harvest-400 text-forest-950 font-bold text-sm hover:bg-harvest-500 transition flex items-center gap-2"
          >
            <Gamepad2 className="w-4 h-4" /> Open 2D Virtual Farm
          </Link>
          <Link
            to="/farms"
            className="px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-white font-semibold text-sm transition flex items-center gap-2"
          >
            <MapPin className="w-4 h-4" /> Reserve New Plot
          </Link>
        </div>
      </div>

      {/* Actionable Alerts */}
      {pendingDecisions.length > 0 && (
        <div className="rounded-2xl bg-amber-50 border border-amber-300 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <PackageCheck className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold text-sm text-amber-950">
                {pendingDecisions.length} Verified Harvest(s) Awaiting Your Decision!
              </div>
              <p className="text-xs text-amber-800 mt-0.5">
                Choose Home Delivery, Farm Pickup, AgroVerse Buyback, or Marketplace Listing.
              </p>
            </div>
          </div>
          <Link
            to="/harvests"
            className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shrink-0"
          >
            Decide Now →
          </Link>
        </div>
      )}

      {readyBookings.length > 0 && (
        <div className="rounded-2xl bg-forest-50 border border-forest-300 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <Sprout className="w-5 h-5 text-forest-700 shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold text-sm text-forest-950">
                You have {readyBookings.length} reserved plot(s) ready for planting!
              </div>
              <p className="text-xs text-forest-800 mt-0.5">
                Select a crop from the catalog to start a verified farming cycle on plot {readyBookings[0].plot_code}.
              </p>
            </div>
          </div>
          <Link
            to="/farms"
            className="px-4 py-2 rounded-xl bg-forest-700 hover:bg-forest-800 text-white text-xs font-bold shrink-0"
          >
            Start Crop Cycle →
          </Link>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-stone-200">
          <div className="flex items-center justify-between text-stone-500 text-xs font-semibold">
            <span>ACTIVE CYCLES</span>
            <Sprout className="w-4 h-4 text-forest-600" />
          </div>
          <div className="font-display text-2xl font-bold text-forest-950 mt-2">
            {cycles.filter((c) => !['completed', 'failed', 'cancelled'].includes(c.status)).length}
          </div>
          <div className="text-xs text-stone-500 mt-1">{bookings.length} total plot bookings</div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-stone-200">
          <div className="flex items-center justify-between text-stone-500 text-xs font-semibold">
            <span>AVAILABLE WALLET</span>
            <Wallet className="w-4 h-4 text-forest-600" />
          </div>
          <div className="font-display text-2xl font-bold text-forest-950 mt-2">
            ৳{Number(wallet?.available_balance_bdt || 0).toLocaleString()}
          </div>
          <div className="text-xs text-amber-700 mt-1">
            Pending: ৳{Number(wallet?.pending_balance_bdt || 0).toLocaleString()}
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-stone-200">
          <div className="flex items-center justify-between text-stone-500 text-xs font-semibold">
            <span>FARMER LEVEL</span>
            <Award className="w-4 h-4 text-harvest-500" />
          </div>
          <div className="font-display text-2xl font-bold text-forest-950 mt-2">
            Lvl {gameProfile?.level || 1}
          </div>
          <div className="text-xs text-forest-700 font-medium mt-1">
            {gameProfile?.level_title || 'Beginner Farmer'} · {gameProfile?.xp || 0} XP
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-stone-200">
          <div className="flex items-center justify-between text-stone-500 text-xs font-semibold">
            <span>VERIFIED HARVESTED</span>
            <PackageCheck className="w-4 h-4 text-forest-600" />
          </div>
          <div className="font-display text-2xl font-bold text-forest-950 mt-2">
            {Number(gameProfile?.total_harvested_kg || 0).toFixed(1)} kg
          </div>
          <div className="text-xs text-stone-500 mt-1">{harvests.length} harvest record(s)</div>
        </div>
      </div>

      {/* Active Farming Cycles List */}
      <div className="bg-white rounded-2xl border border-stone-200 p-6">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="font-display text-xl font-bold text-forest-950">My Farming Cycles</h2>
            <p className="text-xs text-stone-500">Live progress driven strictly by verified physical field operations</p>
          </div>
          <Link to="/virtual-farm" className="text-sm font-semibold text-forest-700 hover:underline flex items-center gap-1">
            View in 2D Farm <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {cycles.length === 0 ? (
          <div className="p-10 text-center border border-dashed border-stone-300 rounded-xl">
            <p className="text-stone-600 text-sm">You haven&apos;t started a farming cycle yet.</p>
            <Link to="/farms" className="inline-block mt-3 px-4 py-2 rounded-xl bg-forest-700 text-white text-sm font-semibold">
              Browse Available Plots
            </Link>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {cycles.map((c) => (
              <Link
                key={c.id}
                to={`/cycles/${c.id}`}
                className="group rounded-2xl border border-stone-200 hover:border-forest-500 p-4 transition bg-[#faf9f5] flex flex-col"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <img src={c.crop_image} alt={c.crop_name} className="w-12 h-12 rounded-xl object-cover" />
                    <div>
                      <div className="font-display font-bold text-base text-forest-950 group-hover:text-forest-700">
                        {c.crop_name}
                      </div>
                      <div className="text-xs text-stone-500">{c.plot_code} · {c.farm_name}</div>
                    </div>
                  </div>
                  <span
                    className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full capitalize ${
                      c.status === 'harvest_ready'
                        ? 'bg-amber-100 text-amber-800'
                        : c.status === 'completed'
                        ? 'bg-forest-100 text-forest-800'
                        : 'bg-blue-50 text-blue-800'
                    }`}
                  >
                    {c.status.replace(/_/g, ' ')}
                  </span>
                </div>

                <div className="mt-4">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-semibold text-stone-700">
                      Stage {c.current_stage_order}/9: {c.current_stage_name}
                    </span>
                    <span className="font-bold text-forest-700">{c.progress_percent}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-stone-200 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-forest-600 to-forest-400"
                      style={{ width: `${c.progress_percent}%` }}
                    />
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-stone-200 flex items-center justify-between text-xs text-stone-600">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    Est. Harvest: {c.estimated_harvest_date ? new Date(c.estimated_harvest_date).toLocaleDateString() : 'TBD'}
                  </span>
                  <span className="flex items-center gap-1 font-semibold">
                    {c.health_status === 'healthy' ? (
                      <><CheckCircle2 className="w-3.5 h-3.5 text-forest-600" /> Healthy</>
                    ) : (
                      <><AlertTriangle className="w-3.5 h-3.5 text-amber-600" /> {c.health_status}</>
                    )}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
