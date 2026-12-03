import { useEffect, useState } from 'react'
import { Search, Wheat, Stethoscope, Plus, Droplets, Clock, ShieldAlert } from 'lucide-react'
import { api } from '../services/api'
import { useAuth } from '../contexts/AuthContext'
import Modal from '../components/Modal'

export default function CropsCatalogPage() {
  const { user, pushToast } = useAuth()
  const [crops, setCrops] = useState([])
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [selectedCrop, setSelectedCrop] = useState(null)
  const [showAdd, setShowAdd] = useState(false)
  const [newCrop, setNewCrop] = useState({
    name: '', category: 'Fruit Vegetable', suitable_seasons: 'Rabi', estimated_growing_days: 70,
    estimated_cultivation_cost_bdt: 2000, buyback_price_bdt: 50, estimated_market_price_bdt: 65,
    expected_yield_min_kg: 25, expected_yield_max_kg: 45, description: '',
  })

  // AI Crop Disease Assistant state
  const [diagCropId, setDiagCropId] = useState('')
  const [symptoms, setSymptoms] = useState('')
  const [advisory, setAdvisory] = useState(null)
  const [diagnosing, setDiagnosing] = useState(false)

  const loadCrops = () => api.get('/crops').then((d) => setCrops(d.crops || []))

  useEffect(() => {
    loadCrops()
  }, [])

  const categories = [...new Set(crops.map((c) => c.category))]
  const filtered = crops.filter((c) => {
    if (category && c.category !== category) return false
    if (search && !c.name.toLowerCase().includes(search.toLowerCase()) && !c.description?.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  const handleDiagnose = async (e) => {
    e.preventDefault()
    setDiagnosing(true)
    try {
      const res = await api.post('/assistant/diagnose', {
        crop_id: diagCropId ? Number(diagCropId) : undefined,
        symptoms,
      })
      setAdvisory(res.advisory)
    } catch (err) {
      pushToast('Diagnosis Failed', err.message, 'error')
    } finally {
      setDiagnosing(false)
    }
  }

  const handleAddCrop = async (e) => {
    e.preventDefault()
    try {
      await api.post('/admin/crops', newCrop)
      pushToast('Crop Added!', `${newCrop.name} added to AgroVerse catalog with 9 growing stages.`)
      setShowAdd(false)
      loadCrops()
    } catch (err) {
      pushToast('Error', err.message, 'error')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-forest-950">
            Crop Catalog & Agronomy Guide
          </h1>
          <p className="text-sm text-stone-600 mt-1">
            Inspect seasonal schedules, 9 configurable growth stages, transparent buyback rates, and AI IPM disease guidance.
          </p>
        </div>
        {['admin', 'super_admin'].includes(user?.role) && (
          <button
            type="button"
            onClick={() => setShowAdd(true)}
            className="px-4 py-2.5 rounded-xl bg-forest-700 hover:bg-forest-800 text-white text-sm font-semibold flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add New Crop
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-60">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-3" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search crops (Tomato, Potato, Rice, Spinach...)"
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-stone-200 text-sm focus:outline-none focus:border-forest-600"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="px-4 py-2.5 rounded-xl bg-white border border-stone-200 text-sm"
        >
          <option value="">All Categories</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>
      </div>

      {/* Crops Grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((crop) => (
          <div key={crop.id} className="bg-white rounded-2xl border border-stone-200 overflow-hidden flex flex-col">
            <img src={crop.image_url} alt={crop.name} className="h-44 w-full object-cover" />
            <div className="p-5 flex-1 flex flex-col">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-forest-700 bg-forest-50 px-2.5 py-0.5 rounded-full">{crop.category}</span>
                <span className="text-stone-500 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" /> {crop.estimated_growing_days} days
                </span>
              </div>
              <h2 className="font-display font-bold text-xl text-forest-950 mt-2">{crop.name}</h2>
              <p className="text-xs text-stone-600 mt-1 line-clamp-2 flex-1">{crop.description}</p>

              <div className="mt-4 pt-3 border-t border-stone-100 grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-stone-400 block">Expected Yield</span>
                  <span className="font-bold text-stone-800">{crop.expected_yield_min_kg}–{crop.expected_yield_max_kg} kg</span>
                </div>
                <div>
                  <span className="text-stone-400 block">Buyback / Market</span>
                  <span className="font-bold text-forest-800">৳{crop.buyback_price_bdt} / ~৳{crop.estimated_market_price_bdt}/kg</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedCrop(crop)}
                className="mt-4 w-full py-2 rounded-xl border border-forest-300 text-forest-800 hover:bg-forest-50 text-xs font-bold transition cursor-pointer"
              >
                Inspect 9 Growth Stages & Agronomy
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* AI Crop Disease & IPM Assistant */}
      <div className="bg-gradient-to-br from-forest-950 to-forest-900 text-white rounded-3xl p-6 sm:p-8">
        <div className="flex items-center gap-2 text-harvest-400 text-xs font-bold uppercase">
          <Stethoscope className="w-4 h-4" /> Smart Agronomy Assistant (BARI/BRRI IPM Knowledge)
        </div>
        <h2 className="font-display text-2xl font-bold mt-1">AI Crop Disease & Symptom Checker</h2>
        <p className="text-sm text-forest-100/85 mt-1 max-w-2xl">
          Describe leaf spots, curling, pests, or wilting observed on your plot to receive instant organic IPM guidance.
        </p>

        <form onSubmit={handleDiagnose} className="mt-5 grid sm:grid-cols-4 gap-3">
          <select
            value={diagCropId}
            onChange={(e) => setDiagCropId(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-white text-stone-900 text-sm"
          >
            <option value="">Any Crop</option>
            {crops.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <input
            required
            value={symptoms}
            onChange={(e) => setSymptoms(e.target.value)}
            placeholder="e.g., yellow curling leaves with tiny whiteflies underneath..."
            className="sm:col-span-2 px-4 py-2.5 rounded-xl bg-white text-stone-900 text-sm"
          />
          <button
            type="submit"
            disabled={diagnosing}
            className="px-4 py-2.5 rounded-xl bg-harvest-400 hover:bg-harvest-500 text-forest-950 font-bold text-sm cursor-pointer"
          >
            {diagnosing ? 'Analyzing...' : 'Analyze Symptoms'}
          </button>
        </form>

        {advisory && (
          <div className="mt-5 p-5 rounded-2xl bg-white/10 border border-white/15 space-y-2 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-display font-bold text-lg text-harvest-400">
                {advisory.primary_diagnosis} ({advisory.crop_name})
              </span>
              <span className="text-xs font-bold uppercase px-2.5 py-0.5 rounded-full bg-amber-400/20 text-amber-200">
                Severity: {advisory.severity}
              </span>
            </div>
            <p className="text-forest-50"><strong>Recommended Action:</strong> {advisory.recommended_action}</p>
            <p className="text-forest-200 text-xs"><strong>Prevention:</strong> {advisory.prevention}</p>
            <p className="text-[11px] text-forest-300 italic">{advisory.disclaimer}</p>
          </div>
        )}
      </div>

      {/* Crop Details & 9-Stage Modal */}
      <Modal
        open={Boolean(selectedCrop)}
        onClose={() => setSelectedCrop(null)}
        title={selectedCrop ? `${selectedCrop.name} — Agronomy & Growth Stages` : 'Crop Details'}
      >
        {selectedCrop && (
          <div className="space-y-4 text-sm">
            <p className="text-stone-600">{selectedCrop.description}</p>
            <div className="grid grid-cols-2 gap-3 text-xs bg-[#f6f5ef] p-4 rounded-xl border border-stone-200">
              <div><span className="text-stone-400 block">Suitable Seasons</span><strong>{selectedCrop.suitable_seasons}</strong></div>
              <div><span className="text-stone-400 block">Soil Requirements</span><strong>{selectedCrop.soil_requirements}</strong></div>
              <div className="flex items-start gap-1.5"><Droplets className="w-3.5 h-3.5 text-sky-600 shrink-0 mt-0.5" /><span>{selectedCrop.water_requirements}</span></div>
              <div className="flex items-start gap-1.5"><Wheat className="w-3.5 h-3.5 text-forest-700 shrink-0 mt-0.5" /><span>{selectedCrop.fertilizer_requirements}</span></div>
            </div>

            {selectedCrop.varieties?.length > 0 && (
              <div>
                <h3 className="font-bold text-forest-950 mb-2">Available Varieties</h3>
                <div className="flex flex-wrap gap-2">
                  {selectedCrop.varieties.map((v) => (
                    <span key={v.id} className="text-xs px-3 py-1 rounded-full bg-forest-100 text-forest-900 font-semibold">
                      {v.name} ({v.growing_days}d)
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div>
              <h3 className="font-bold text-forest-950 mb-2">Configurable 9-Stage Growth Schedule</h3>
              <ol className="space-y-2">
                {(selectedCrop.stages || []).map((st) => (
                  <li key={st.id} className="p-2.5 rounded-xl bg-stone-50 border border-stone-200 flex items-center justify-between gap-2 text-xs">
                    <div>
                      <span className="font-bold text-forest-800">Stage {st.stage_order}: {st.name}</span>
                      <p className="text-stone-500">{st.description}</p>
                    </div>
                    <span className="font-semibold text-stone-600 shrink-0">Day {st.day_start}–{st.day_end}</span>
                  </li>
                ))}
              </ol>
            </div>

            {selectedCrop.disease_info?.length > 0 && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex items-start gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <span><strong>Common Diseases Monitored:</strong> {selectedCrop.disease_info.join(', ')}</span>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Admin Add Crop Modal */}
      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Add Crop to Catalog">
        <form onSubmit={handleAddCrop} className="space-y-3 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Crop Name</label>
              <input required value={newCrop.name} onChange={(e) => setNewCrop({ ...newCrop, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-stone-300" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Category</label>
              <input required value={newCrop.category} onChange={(e) => setNewCrop({ ...newCrop, category: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-stone-300" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Growing Days</label>
              <input type="number" required value={newCrop.estimated_growing_days} onChange={(e) => setNewCrop({ ...newCrop, estimated_growing_days: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-stone-300" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Cultivation Cost (৳)</label>
              <input type="number" required value={newCrop.estimated_cultivation_cost_bdt} onChange={(e) => setNewCrop({ ...newCrop, estimated_cultivation_cost_bdt: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-stone-300" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Buyback Price (৳/kg)</label>
              <input type="number" required value={newCrop.buyback_price_bdt} onChange={(e) => setNewCrop({ ...newCrop, buyback_price_bdt: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-stone-300" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Est. Market Price (৳/kg)</label>
              <input type="number" required value={newCrop.estimated_market_price_bdt} onChange={(e) => setNewCrop({ ...newCrop, estimated_market_price_bdt: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-stone-300" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Description</label>
            <textarea rows={2} value={newCrop.description} onChange={(e) => setNewCrop({ ...newCrop, description: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-stone-300" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setShowAdd(false)} className="px-4 py-2 rounded-xl border border-stone-300 cursor-pointer">Cancel</button>
            <button type="submit" className="px-5 py-2 rounded-xl bg-forest-700 text-white font-bold cursor-pointer">Save Crop</button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
