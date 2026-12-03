import { useCallback, useEffect, useState } from 'react'
import { PackageCheck, Truck, Wallet, Store, Plus, CheckCircle2 } from 'lucide-react'
import { api } from '../services/api'
import { useAuth } from '../contexts/AuthContext'
import Modal from '../components/Modal'
import ResponsiveTable from '../components/ResponsiveTable'

export default function HarvestsPage() {
  const { user, refreshMe, pushToast } = useAuth()
  const [harvests, setHarvests] = useState([])
  const [deliveries, setDeliveries] = useState([])
  const [cycles, setCycles] = useState([])
  const [activeHarvest, setActiveHarvest] = useState(null)
  const [decision, setDecision] = useState('delivery_requested')
  const [decisionForm, setDecisionForm] = useState({
    recipient_name: user?.full_name || '',
    recipient_phone: user?.phone || '',
    address: user?.address || '',
    listing_price_per_kg: '',
    listing_title: '',
    delivery_available: true,
  })
  const [showSubmitModal, setShowSubmitModal] = useState(false)
  const [harvestSubmit, setHarvestSubmit] = useState({
    cycle_id: '',
    harvested_quantity_kg: '',
    quality_grade: 'A+',
    farmer_notes: '',
  })
  const [busy, setBusy] = useState(false)

  const loadData = useCallback(async () => {
    const [hRes, dRes, cRes] = await Promise.all([
      api.get('/harvests'),
      api.get('/deliveries'),
      api.get('/farming-cycles'),
    ])
    setHarvests(hRes.harvests || [])
    setDeliveries(dRes.deliveries || [])
    setCycles(cRes.cycles || [])
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  const openDecisionModal = (h) => {
    setActiveHarvest(h)
    setDecision('delivery_requested')
    setDecisionForm({
      recipient_name: user?.full_name || '',
      recipient_phone: user?.phone || '',
      address: user?.address || '',
      listing_price_per_kg: h.estimated_market_price_bdt || 65,
      listing_title: `Fresh ${h.crop_name} from ${h.farm_name} (Grade ${h.quality_grade})`,
      delivery_available: true,
    })
  }

  const handleDecision = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      const res = await api.post(`/harvests/${activeHarvest.id}/decision`, {
        decision,
        ...decisionForm,
        listing_price_per_kg: decision === 'listed_on_marketplace' ? Number(decisionForm.listing_price_per_kg) : undefined,
      })
      pushToast(
        'Harvest Decision Executed!',
        decision === 'sold_to_agroverse'
          ? `৳${res.result.payout_bdt} credited directly to your AgroVerse wallet!`
          : decision === 'listed_on_marketplace'
          ? `Listed ${activeHarvest.harvested_quantity_kg} kg on AgroVerse Marketplace!`
          : `Delivery / Pickup scheduled (Tracking: ${res.result.tracking_code}).`
      )
      setActiveHarvest(null)
      await Promise.all([loadData(), refreshMe()])
    } catch (err) {
      pushToast('Action Failed', err.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  const handleFarmerSubmitHarvest = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      await api.post('/harvests', harvestSubmit)
      pushToast('Harvest Submitted!', 'Harvest yield recorded and sent for Farm Admin verification.')
      setShowSubmitModal(false)
      setHarvestSubmit({ cycle_id: '', harvested_quantity_kg: '', quality_grade: 'A+', farmer_notes: '' })
      await loadData()
    } catch (err) {
      pushToast('Submission Failed', err.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-forest-950">
            Harvest Management & Fulfillment
          </h1>
          <p className="text-sm text-stone-600 mt-1">
            Verified real-world yields. Receive crops at home or farm, sell instantly back to AgroVerse, or list on the Marketplace.
          </p>
        </div>
        {['farmer', 'admin', 'super_admin'].includes(user?.role) && (
          <button
            type="button"
            onClick={() => setShowSubmitModal(true)}
            className="px-4 py-2.5 rounded-xl bg-forest-700 hover:bg-forest-800 text-white text-sm font-bold flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Record Harvest Yield
          </button>
        )}
      </div>

      {/* Harvest Cards */}
      <div className="grid md:grid-cols-2 gap-5">
        {harvests.length === 0 ? (
          <div className="md:col-span-2 bg-white rounded-2xl border border-dashed border-stone-300 p-10 text-center text-stone-500">
            No harvest records yet. Once your farming cycle reaches Harvest Ready and Admin verifies the weighed yield, it appears here.
          </div>
        ) : (
          harvests.map((h) => {
            const canDecide =
              user?.role === 'customer' &&
              h.verification_status === 'approved' &&
              h.decision_status === 'pending'
            return (
              <div key={h.id} className="bg-white rounded-2xl border border-stone-200 p-5 flex flex-col justify-between gap-4">
                <div className="flex gap-4">
                  <img
                    src={h.product_images?.[0] || h.crop_image}
                    alt={h.crop_name}
                    className="w-24 h-24 rounded-xl object-cover shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-forest-900 text-white">{h.harvest_code}</span>
                      <span className={`text-xs font-bold px-2 py-0.5 rounded-full capitalize ${h.verification_status === 'approved' ? 'bg-forest-100 text-forest-800' : 'bg-amber-100 text-amber-800'}`}>
                        {h.verification_status}
                      </span>
                      <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-harvest-400/30 text-forest-950">
                        Grade {h.quality_grade}
                      </span>
                    </div>
                    <h2 className="font-display font-bold text-xl text-forest-950 mt-1.5">
                      {h.harvested_quantity_kg} kg {h.crop_name}
                    </h2>
                    <div className="text-xs text-stone-500">
                      {h.farm_name} ({h.plot_code}) · Harvested {new Date(h.actual_harvest_date).toLocaleDateString()}
                    </div>
                    <p className="text-xs text-stone-600 mt-1.5">{h.farmer_notes}</p>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-[#f6f5ef] border border-stone-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="text-stone-500">AgroVerse Buyback Offer: </span>
                    <strong className="text-forest-800">৳{h.estimated_buyback_total?.toLocaleString()}</strong>
                    <span className="text-stone-400"> (৳{h.buyback_price_per_kg}/kg base)</span>
                  </div>
                  <div className="font-semibold capitalize text-stone-700">
                    Decision: <span className="text-forest-800">{h.decision_status.replace(/_/g, ' ')}</span>
                  </div>
                </div>

                {canDecide && (
                  <button
                    type="button"
                    onClick={() => openDecisionModal(h)}
                    className="w-full py-2.5 rounded-xl bg-forest-700 hover:bg-forest-800 text-white text-sm font-bold transition flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <PackageCheck className="w-4 h-4" /> Choose Harvest Option (Deliver / Sell / List)
                  </button>
                )}
              </div>
            )
          })
        )}
      </div>

      {/* Delivery & Pickup Tracking Table */}
      <div className="space-y-3">
        <h2 className="font-display text-xl font-bold text-forest-950">Crop Delivery & Pickup Tracking</h2>
        <ResponsiveTable
          caption="Delivery and farm pickup records"
          rows={deliveries}
          emptyMessage="No crop deliveries or farm pickups scheduled yet."
          columns={[
            { key: 'tracking_code', label: 'Tracking Code' },
            { key: 'delivery_type', label: 'Type', render: (r) => <span className="capitalize">{r.delivery_type.replace(/_/g, ' ')}</span> },
            { key: 'recipient_name', label: 'Recipient' },
            { key: 'address', label: 'Address / Farm Hub' },
            {
              key: 'status',
              label: 'Status',
              render: (r) => (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-forest-100 text-forest-800 capitalize">
                  {r.status.replace(/_/g, ' ')}
                </span>
              ),
            },
          ]}
        />
      </div>

      {/* Customer 3-Option Harvest Decision Modal */}
      <Modal
        open={Boolean(activeHarvest)}
        onClose={() => setActiveHarvest(null)}
        title={activeHarvest ? `Harvest Decision — ${activeHarvest.harvested_quantity_kg} kg ${activeHarvest.crop_name}` : 'Harvest Decision'}
      >
        {activeHarvest && (
          <form onSubmit={handleDecision} className="space-y-4 text-sm">
            <div className="grid sm:grid-cols-3 gap-2.5">
              {[
                { id: 'delivery_requested', label: 'Home Delivery', sub: 'Ship to your address', icon: Truck },
                { id: 'farm_pickup', label: 'Farm Pickup', sub: 'Collect at farm gate', icon: CheckCircle2 },
                { id: 'sold_to_agroverse', label: 'Sell to AgroVerse', sub: `৳${activeHarvest.estimated_buyback_total?.toLocaleString()} instant`, icon: Wallet },
                { id: 'listed_on_marketplace', label: 'List on Marketplace', sub: 'Set your price/kg', icon: Store },
              ].map((opt) => {
                const Icon = opt.icon
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDecision(opt.id)}
                    className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                      decision === opt.id ? 'border-forest-600 bg-forest-50 ring-2 ring-forest-500/20' : 'border-stone-200 hover:bg-stone-50'
                    }`}
                  >
                    <Icon className="w-4 h-4 text-forest-700 mb-1" />
                    <div className="font-bold text-xs text-forest-950">{opt.label}</div>
                    <div className="text-[11px] text-stone-500">{opt.sub}</div>
                  </button>
                )
              })}
            </div>

            {(decision === 'delivery_requested' || decision === 'farm_pickup') && (
              <div className="space-y-3 p-4 rounded-xl bg-stone-50 border border-stone-200">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Recipient Name</label>
                    <input required value={decisionForm.recipient_name} onChange={(e) => setDecisionForm({ ...decisionForm, recipient_name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-white" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Phone</label>
                    <input required value={decisionForm.recipient_phone} onChange={(e) => setDecisionForm({ ...decisionForm, recipient_phone: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-white" />
                  </div>
                </div>
                {decision === 'delivery_requested' && (
                  <div>
                    <label className="block text-xs font-semibold mb-1">Delivery Address</label>
                    <textarea required rows={2} value={decisionForm.address} onChange={(e) => setDecisionForm({ ...decisionForm, address: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-white" />
                  </div>
                )}
              </div>
            )}

            {decision === 'sold_to_agroverse' && (
              <div className="p-4 rounded-xl bg-forest-50 border border-forest-200 space-y-1.5 text-xs">
                <div className="font-bold text-sm text-forest-950">Instant AgroVerse Buyback Settlement</div>
                <p>Verified Quantity: <strong>{activeHarvest.harvested_quantity_kg} kg</strong> (Grade {activeHarvest.quality_grade})</p>
                <p>Buyback Payout Credited to Wallet: <strong className="text-forest-800 text-base">৳{activeHarvest.estimated_buyback_total?.toLocaleString()}</strong></p>
                <p className="text-stone-600">{activeHarvest.buyback_quality_notes}</p>
              </div>
            )}

            {decision === 'listed_on_marketplace' && (
              <div className="space-y-3 p-4 rounded-xl bg-stone-50 border border-stone-200">
                <div>
                  <label className="block text-xs font-semibold mb-1">Marketplace Listing Title</label>
                  <input required value={decisionForm.listing_title} onChange={(e) => setDecisionForm({ ...decisionForm, listing_title: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-white" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Your Selling Price (৳ per kg)</label>
                  <input type="number" step="0.5" required value={decisionForm.listing_price_per_kg} onChange={(e) => setDecisionForm({ ...decisionForm, listing_price_per_kg: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-white" />
                  <span className="text-[11px] text-stone-500">Inventory strictly capped at your verified {activeHarvest.harvested_quantity_kg} kg harvest.</span>
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setActiveHarvest(null)} className="px-4 py-2 rounded-xl border border-stone-300 cursor-pointer">Cancel</button>
              <button type="submit" disabled={busy} className="px-5 py-2 rounded-xl bg-forest-700 hover:bg-forest-800 text-white font-bold cursor-pointer">
                {busy ? 'Processing...' : 'Confirm Decision'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Farmer Submit Harvest Modal */}
      <Modal open={showSubmitModal} onClose={() => setShowSubmitModal(false)} title="Submit Physical Harvest Record">
        <form onSubmit={handleFarmerSubmitHarvest} className="space-y-4 text-sm">
          <div>
            <label className="block text-xs font-semibold mb-1">Farming Cycle</label>
            <select required value={harvestSubmit.cycle_id} onChange={(e) => setHarvestSubmit({ ...harvestSubmit, cycle_id: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-stone-300 bg-white">
              <option value="">Select active cycle...</option>
              {cycles.filter((c) => !['completed', 'cancelled', 'failed'].includes(c.status)).map((c) => (
                <option key={c.id} value={c.id}>{c.cycle_code} — {c.crop_name} ({c.plot_code})</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Actual Harvested Quantity (kg)</label>
              <input type="number" step="0.1" min="0.5" required value={harvestSubmit.harvested_quantity_kg} onChange={(e) => setHarvestSubmit({ ...harvestSubmit, harvested_quantity_kg: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-stone-300" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Quality Grade</label>
              <select value={harvestSubmit.quality_grade} onChange={(e) => setHarvestSubmit({ ...harvestSubmit, quality_grade: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-white">
                <option value="A+">Grade A+ (Export / Premium)</option>
                <option value="A">Grade A (Standard Fresh)</option>
                <option value="B">Grade B (Minor Blemishes)</option>
                <option value="C">Grade C (Processing)</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Farmer Harvest Notes</label>
            <textarea rows={3} value={harvestSubmit.farmer_notes} onChange={(e) => setHarvestSubmit({ ...harvestSubmit, farmer_notes: e.target.value })} placeholder="Weighing details, crate count, freshness notes..." className="w-full px-3 py-2 rounded-xl border border-stone-300" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowSubmitModal(false)} className="px-4 py-2 rounded-xl border border-stone-300 cursor-pointer">Cancel</button>
            <button type="submit" disabled={busy} className="px-5 py-2 rounded-xl bg-forest-700 text-white font-bold cursor-pointer">
              {busy ? 'Submitting...' : 'Submit for Admin Verification'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
