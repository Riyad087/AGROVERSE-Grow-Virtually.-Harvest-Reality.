import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { MapPin, CloudSun, CheckCircle2, Sprout, ShieldAlert, Ruler } from 'lucide-react'
import { api } from '../services/api'
import { useAuth } from '../contexts/AuthContext'
import FarmMap from '../components/FarmMap'
import Modal from '../components/Modal'

export default function FarmsPlotsPage() {
  const { user, wallet, refreshMe, pushToast } = useAuth()
  const navigate = useNavigate()
  const [farms, setFarms] = useState([])
  const [plots, setPlots] = useState([])
  const [bookings, setBookings] = useState([])
  const [crops, setCrops] = useState([])
  const [selectedFarmId, setSelectedFarmId] = useState(null)
  const [sizeFilter, setSizeFilter] = useState('')
  const [modelFilter, setModelFilter] = useState('')
  const [onlyAvailable, setOnlyAvailable] = useState(true)

  // Modals
  const [bookingPlot, setBookingPlot] = useState(null)
  const [bookingForm, setBookingForm] = useState({
    start_date: new Date().toISOString().slice(0, 10),
    duration_days: 90,
    contract_accepted: false,
  })
  const [cycleBooking, setCycleBooking] = useState(null)
  const [cycleForm, setCycleForm] = useState({
    crop_id: '',
    variety_id: '',
    risk_disclosure_accepted: false,
    notes: '',
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const loadData = useCallback(async () => {
    const [fRes, pRes, cRes] = await Promise.all([
      api.get('/farms'),
      api.get('/plots'),
      api.get('/crops'),
    ])
    setFarms(fRes.farms || [])
    setPlots(pRes.plots || [])
    setCrops(cRes.crops || [])
    if (user?.role === 'customer') {
      const bRes = await api.get('/bookings/my-bookings')
      setBookings(bRes.bookings || [])
    }
  }, [user?.role])

  useEffect(() => {
    loadData()
  }, [loadData])

  const filteredPlots = plots.filter((p) => {
    if (selectedFarmId && p.farm_id !== selectedFarmId) return false
    if (sizeFilter && Number(p.size_sqft) !== Number(sizeFilter)) return false
    if (modelFilter && p.allocation_model !== modelFilter) return false
    if (onlyAvailable && p.availability_status !== 'available') return false
    return true
  })

  const handleBookPlot = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      const res = await api.post('/bookings', {
        plot_id: bookingPlot.id,
        start_date: bookingForm.start_date,
        duration_days: Number(bookingForm.duration_days),
        contract_accepted: bookingForm.contract_accepted,
      })
      pushToast('Plot Reserved!', `Booking ${res.booking.booking_code} confirmed for ${bookingPlot.plot_code}.`)
      setBookingPlot(null)
      setBookingForm({ start_date: new Date().toISOString().slice(0, 10), duration_days: 90, contract_accepted: false })
      await Promise.all([loadData(), refreshMe()])
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const handleStartCycle = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      const res = await api.post('/farming-cycles', {
        booking_id: cycleBooking.id,
        crop_id: Number(cycleForm.crop_id),
        variety_id: cycleForm.variety_id ? Number(cycleForm.variety_id) : undefined,
        risk_disclosure_accepted: cycleForm.risk_disclosure_accepted,
        notes: cycleForm.notes,
      })
      pushToast('Farming Cycle Started!', `Cycle ${res.cycle.cycle_code} submitted for Farm Admin approval.`)
      setCycleBooking(null)
      await Promise.all([loadData(), refreshMe()])
      navigate(`/cycles/${res.cycle.id}`)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const selectedCropObj = crops.find((c) => Number(c.id) === Number(cycleForm.crop_id))
  const readyBookings = bookings.filter((b) => b.status === 'confirmed' && Number(b.active_cycles_count) === 0)

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-forest-950">
            Physical Farms & Plot Reservations
          </h1>
          <p className="text-sm text-stone-600 mt-1">
            Explore GPS-verified Bangladesh agricultural estates, inspect soil & weather, and lease real demarcated plots.
          </p>
        </div>
        {selectedFarmId && (
          <button
            type="button"
            onClick={() => setSelectedFarmId(null)}
            className="text-sm font-semibold text-forest-700 hover:underline cursor-pointer"
          >
            Show All Farms
          </button>
        )}
      </div>

      {/* Customer's Ready Bookings */}
      {readyBookings.length > 0 && (
        <div className="bg-forest-50 border border-forest-300 rounded-2xl p-5">
          <h2 className="font-display font-bold text-lg text-forest-950 flex items-center gap-2">
            <Sprout className="w-5 h-5 text-forest-700" /> Your Reserved Plots Ready for Planting
          </h2>
          <div className="mt-3 grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {readyBookings.map((b) => (
              <div key={b.id} className="bg-white rounded-xl p-4 border border-forest-200 flex items-center justify-between gap-3">
                <div>
                  <div className="font-bold text-sm text-forest-950">{b.plot_code} · {b.size_sqft} sqft</div>
                  <div className="text-xs text-stone-500">{b.farm_name} ({b.allocation_model})</div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setError('')
                    setCycleBooking(b)
                    setCycleForm({ crop_id: crops[0]?.id || '', variety_id: '', risk_disclosure_accepted: false, notes: '' })
                  }}
                  className="px-3 py-1.5 rounded-lg bg-forest-700 hover:bg-forest-800 text-white text-xs font-bold cursor-pointer"
                >
                  Choose Crop
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Interactive Leaflet Map */}
      <FarmMap
        farms={farms}
        selectedFarmId={selectedFarmId}
        onSelectFarm={(farm) => setSelectedFarmId(farm.id)}
      />

      {/* Farm Selector Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {farms.map((f) => {
          const active = selectedFarmId === f.id
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => setSelectedFarmId(active ? null : f.id)}
              className={`text-left rounded-2xl overflow-hidden border transition cursor-pointer bg-white ${
                active ? 'border-forest-600 ring-2 ring-forest-500/30 shadow-md' : 'border-stone-200 hover:border-forest-400'
              }`}
            >
              <img src={f.images?.[0]} alt={f.name} className="h-32 w-full object-cover" />
              <div className="p-4">
                <div className="flex items-center justify-between text-xs text-forest-700 font-semibold">
                  <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> {f.division}</span>
                  <span className="flex items-center gap-1"><CloudSun className="w-3.5 h-3.5" /> {f.weather?.temp_c}°C</span>
                </div>
                <div className="font-display font-bold text-base text-forest-950 mt-1">{f.name}</div>
                <p className="text-xs text-stone-500 mt-1 line-clamp-2">{f.soil_info}</p>
                <div className="mt-3 pt-2 border-t border-stone-100 flex justify-between text-xs font-semibold">
                  <span className="text-forest-700">{f.available_plots} / {f.total_plots} Free</span>
                  <span className="text-stone-500">{Number(f.available_area_sqft).toLocaleString()} sqft</span>
                </div>
              </div>
            </button>
          )
        })}
      </div>

      {/* Filters + Plots Grid */}
      <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl font-bold text-forest-950">
            Available Land Plots ({filteredPlots.length})
          </h2>
          <div className="flex flex-wrap items-center gap-2.5 text-sm">
            <select
              value={sizeFilter}
              onChange={(e) => setSizeFilter(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-stone-300 bg-white text-xs font-medium"
            >
              <option value="">All Sizes</option>
              <option value="100">100 sqft</option>
              <option value="250">250 sqft</option>
              <option value="500">500 sqft</option>
              <option value="1000">1,000 sqft</option>
            </select>
            <select
              value={modelFilter}
              onChange={(e) => setModelFilter(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-stone-300 bg-white text-xs font-medium"
            >
              <option value="">All Models</option>
              <option value="dedicated">Dedicated Physical Plot</option>
              <option value="shared">Shared Crop Allocation</option>
            </select>
            <label className="flex items-center gap-1.5 text-xs font-medium text-stone-700 cursor-pointer">
              <input
                type="checkbox"
                checked={onlyAvailable}
                onChange={(e) => setOnlyAvailable(e.target.checked)}
                className="accent-forest-700"
              />
              Available only
            </label>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredPlots.map((plot) => {
            const totalLease = Number(plot.rent_price_bdt) + Number(plot.service_fee_bdt)
            const isAvail = plot.availability_status === 'available'
            return (
              <div key={plot.id} className="rounded-2xl border border-stone-200 p-4 bg-[#faf9f5] flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-forest-900 text-white">
                      {plot.plot_code}
                    </span>
                    <span
                      className={`text-xs font-bold px-2.5 py-0.5 rounded-full capitalize ${
                        isAvail ? 'bg-forest-100 text-forest-800' : 'bg-stone-200 text-stone-600'
                      }`}
                    >
                      {plot.availability_status}
                    </span>
                  </div>
                  <h3 className="font-display font-bold text-lg text-forest-950 mt-2">{plot.name}</h3>
                  <div className="text-xs text-stone-500">{plot.farm_name} · {plot.farm_location}</div>

                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                    <div className="p-2 rounded-lg bg-white border border-stone-200">
                      <span className="text-stone-400 block">Area</span>
                      <span className="font-bold text-stone-800 flex items-center gap-1">
                        <Ruler className="w-3 h-3 text-forest-600" /> {plot.size_sqft} sqft ({plot.dimensions})
                      </span>
                    </div>
                    <div className="p-2 rounded-lg bg-white border border-stone-200">
                      <span className="text-stone-400 block">Model</span>
                      <span className="font-bold text-stone-800 capitalize">{plot.allocation_model}</span>
                    </div>
                  </div>
                  <p className="text-[11px] text-stone-600 mt-2.5 line-clamp-2">{plot.contractual_terms}</p>
                </div>

                <div className="mt-4 pt-3 border-t border-stone-200 flex items-center justify-between">
                  <div>
                    <div className="text-xs text-stone-500">Lease + Service Fee</div>
                    <div className="font-display font-bold text-lg text-forest-800">৳{totalLease.toLocaleString()}</div>
                  </div>
                  {user?.role === 'customer' ? (
                    <button
                      type="button"
                      disabled={!isAvail}
                      onClick={() => { setError(''); setBookingPlot(plot) }}
                      className="px-4 py-2 rounded-xl bg-forest-700 hover:bg-forest-800 disabled:bg-stone-300 text-white text-xs font-bold transition cursor-pointer disabled:cursor-not-allowed"
                    >
                      {isAvail ? 'Reserve Plot' : 'Unavailable'}
                    </button>
                  ) : (
                    <span className="text-xs text-stone-400 font-medium">Soil: {plot.soil_type}</span>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Reserve Plot Modal */}
      <Modal
        open={Boolean(bookingPlot)}
        onClose={() => setBookingPlot(null)}
        title={bookingPlot ? `Reserve Plot ${bookingPlot.plot_code}` : 'Reserve Plot'}
      >
        {bookingPlot && (
          <form onSubmit={handleBookPlot} className="space-y-4">
            {error && <div className="p-3 rounded-xl bg-red-50 text-red-700 text-sm border border-red-200">{error}</div>}

            <div className="p-4 rounded-xl bg-forest-50 border border-forest-200 text-sm space-y-1.5">
              <div className="font-bold text-forest-950">{bookingPlot.name} — {bookingPlot.farm_name}</div>
              <div className="text-xs text-stone-600">
                Size: {bookingPlot.size_sqft} sqft ({bookingPlot.dimensions}) · Allocation Model: <strong className="capitalize">{bookingPlot.allocation_model}</strong>
              </div>
              <div className="flex justify-between pt-2 border-t border-forest-200 text-xs">
                <span>Plot Rent: ৳{Number(bookingPlot.rent_price_bdt).toLocaleString()} + Service Fee: ৳{Number(bookingPlot.service_fee_bdt).toLocaleString()}</span>
                <span className="font-bold text-forest-900">
                  Total: ৳{(Number(bookingPlot.rent_price_bdt) + Number(bookingPlot.service_fee_bdt)).toLocaleString()}
                </span>
              </div>
              <div className="text-xs text-forest-800">
                Your Available Wallet Balance: <strong>৳{Number(wallet?.available_balance_bdt || 0).toLocaleString()}</strong>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Start Date</label>
                <input
                  type="date"
                  required
                  value={bookingForm.start_date}
                  onChange={(e) => setBookingForm({ ...bookingForm, start_date: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Lease Duration (Days)</label>
                <select
                  value={bookingForm.duration_days}
                  onChange={(e) => setBookingForm({ ...bookingForm, duration_days: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm bg-white"
                >
                  <option value={60}>60 Days (Fast Leafy Cycle)</option>
                  <option value={90}>90 Days (Standard Seasonal)</option>
                  <option value={120}>120 Days (Extended / Rice)</option>
                  <option value={180}>180 Days (Multi-Harvest)</option>
                </select>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 space-y-2">
              <div className="font-bold flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-amber-700" /> Contractual Ownership & Agricultural Risk Disclosure
              </div>
              <p>{bookingPlot.contractual_terms}</p>
              <label className="flex items-start gap-2 pt-1 cursor-pointer font-medium">
                <input
                  type="checkbox"
                  checked={bookingForm.contract_accepted}
                  onChange={(e) => setBookingForm({ ...bookingForm, contract_accepted: e.target.checked })}
                  className="mt-0.5 accent-forest-700"
                />
                <span>
                  I understand my land allocation rights, costs, and that real agricultural yields depend on weather and biological conditions without guaranteed financial returns.
                </span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setBookingPlot(null)}
                className="px-4 py-2 rounded-xl border border-stone-300 text-sm font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-5 py-2 rounded-xl bg-forest-700 hover:bg-forest-800 text-white text-sm font-bold disabled:opacity-60 cursor-pointer flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" /> {busy ? 'Reserving...' : 'Pay from Wallet & Reserve'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Start Farming Cycle Modal */}
      <Modal
        open={Boolean(cycleBooking)}
        onClose={() => setCycleBooking(null)}
        title={cycleBooking ? `Start Crop Cycle on ${cycleBooking.plot_code}` : 'Start Crop Cycle'}
      >
        {cycleBooking && (
          <form onSubmit={handleStartCycle} className="space-y-4">
            {error && <div className="p-3 rounded-xl bg-red-50 text-red-700 text-sm border border-red-200">{error}</div>}

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Select Crop (Min Area ≤ {cycleBooking.size_sqft} sqft)</label>
              <select
                required
                value={cycleForm.crop_id}
                onChange={(e) => setCycleForm({ ...cycleForm, crop_id: e.target.value, variety_id: '' })}
                className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm bg-white"
              >
                <option value="">Choose a crop...</option>
                {crops
                  .filter((c) => Number(c.required_area_sqft) <= Number(cycleBooking.size_sqft))
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.category}) — ~{c.estimated_growing_days} days · Est. Cost ৳{c.estimated_cultivation_cost_bdt}
                    </option>
                  ))}
              </select>
            </div>

            {selectedCropObj?.varieties?.length > 0 && (
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Crop Variety</label>
                <select
                  value={cycleForm.variety_id}
                  onChange={(e) => setCycleForm({ ...cycleForm, variety_id: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm bg-white"
                >
                  <option value="">Standard ({selectedCropObj.varieties[0].name})</option>
                  {selectedCropObj.varieties.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name} — {v.growing_days} days ({v.season_notes})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {selectedCropObj && (
              <div className="p-4 rounded-xl bg-forest-50 border border-forest-200 text-xs space-y-1.5">
                <div className="font-bold text-sm text-forest-950">{selectedCropObj.name} Package Transparency</div>
                <div>Expected Yield Range: <strong>{selectedCropObj.expected_yield_min_kg}–{selectedCropObj.expected_yield_max_kg} kg</strong> (scales with plot size)</div>
                <div>Disclosed AgroVerse Buyback Rate: <strong>৳{selectedCropObj.buyback_price_bdt}/kg</strong> ({selectedCropObj.buyback_quality_notes})</div>
                <div>Cultivation Package Cost: <strong>৳{Number(selectedCropObj.estimated_cultivation_cost_bdt).toLocaleString()}</strong> (deducted from wallet)</div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Special Preferences / Notes (Optional)</label>
              <input
                value={cycleForm.notes}
                onChange={(e) => setCycleForm({ ...cycleForm, notes: e.target.value })}
                placeholder="e.g., Prefer organic neem pest control"
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>

            <label className="flex items-start gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 cursor-pointer">
              <input
                type="checkbox"
                checked={cycleForm.risk_disclosure_accepted}
                onChange={(e) => setCycleForm({ ...cycleForm, risk_disclosure_accepted: e.target.checked })}
                className="mt-0.5 accent-forest-700"
              />
              <span>
                I acknowledge that real-world crop growth depends on weather and field conditions, buyback terms are pre-disclosed above, and virtual farm stages advance only upon verified farmer evidence.
              </span>
            </label>

            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setCycleBooking(null)} className="px-4 py-2 rounded-xl border border-stone-300 text-sm font-semibold cursor-pointer">
                Cancel
              </button>
              <button type="submit" disabled={busy} className="px-5 py-2 rounded-xl bg-forest-700 hover:bg-forest-800 text-white text-sm font-bold cursor-pointer">
                {busy ? 'Starting...' : 'Pay Package & Start Cycle'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  )
}
