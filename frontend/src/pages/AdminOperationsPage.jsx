import { useCallback, useEffect, useState } from 'react'
import { Plus, MapPin, Users, Sprout } from 'lucide-react'
import { api } from '../services/api'
import { useAuth } from '../contexts/AuthContext'
import Modal from '../components/Modal'
import ResponsiveTable from '../components/ResponsiveTable'

export default function AdminOperationsPage() {
  const { user, pushToast } = useAuth()
  const [farms, setFarms] = useState([])
  const [cycles, setCycles] = useState([])
  const [users, setUsers] = useState([])
  const [modal, setModal] = useState(null) // 'farm' | 'plot' | 'user'
  const [farmForm, setFarmForm] = useState({ name: '', location: '', division: 'Dhaka', address: '', latitude: 23.9, longitude: 90.3, total_area_sqft: 10000, soil_info: 'Fertile Alluvial Loam', irrigation_facilities: 'Solar Drip' })
  const [plotForm, setPlotForm] = useState({ farm_id: '', plot_code: '', name: '', size_sqft: 250, dimensions: '25ft × 10ft', allocation_model: 'dedicated', rent_price_bdt: 3500, service_fee_bdt: 750 })
  const [userForm, setUserForm] = useState({ full_name: '', email: '', password: 'Password123!', role: 'farmer', phone: '', division: 'Dhaka', farm_id: '' })

  const loadAll = useCallback(async () => {
    const [fRes, cRes, uRes] = await Promise.all([
      api.get('/farms'),
      api.get('/admin/farming-cycles'),
      api.get('/admin/users'),
    ])
    setFarms(fRes.farms || [])
    setCycles(cRes.cycles || [])
    setUsers(uRes.users || [])
  }, [])

  useEffect(() => {
    loadAll()
  }, [loadAll])

  const createFarm = async (e) => {
    e.preventDefault()
    try {
      await api.post('/admin/farms', farmForm)
      pushToast('Farm Registered!', `${farmForm.name} added to AgroVerse network.`)
      setModal(null)
      loadAll()
    } catch (err) {
      pushToast('Error', err.message, 'error')
    }
  }

  const createPlot = async (e) => {
    e.preventDefault()
    try {
      await api.post('/admin/plots', plotForm)
      pushToast('Plot Created!', `Plot ${plotForm.plot_code} is now available for reservation.`)
      setModal(null)
      loadAll()
    } catch (err) {
      pushToast('Error', err.message, 'error')
    }
  }

  const createUser = async (e) => {
    e.preventDefault()
    try {
      await api.post('/admin/users', {
        ...userForm,
        farm_id: userForm.farm_id ? Number(userForm.farm_id) : undefined,
      })
      pushToast('Account Created!', `${userForm.full_name} (${userForm.role}) created.`)
      setModal(null)
      loadAll()
    } catch (err) {
      pushToast('Error', err.message, 'error')
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-forest-950">
            Farms, Plots, Cycles & User Management
          </h1>
          <p className="text-sm text-stone-600 mt-1">
            Register physical Bangladesh farms, define configurable plots, monitor all farming cycles, and onboard farmers/admins.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setModal('farm')} className="px-3.5 py-2 rounded-xl bg-forest-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer">
            <Plus className="w-4 h-4" /> Register Farm
          </button>
          <button type="button" onClick={() => { setPlotForm((p) => ({ ...p, farm_id: farms[0]?.id || '' })); setModal('plot') }} className="px-3.5 py-2 rounded-xl bg-forest-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer">
            <Plus className="w-4 h-4" /> Add Plot
          </button>
          <button type="button" onClick={() => setModal('user')} className="px-3.5 py-2 rounded-xl bg-harvest-400 text-forest-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer">
            <Plus className="w-4 h-4" /> Add Farmer / Staff
          </button>
        </div>
      </div>

      {/* Farming Cycles Table */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-bold text-forest-950 flex items-center gap-2">
          <Sprout className="w-5 h-5 text-forest-700" /> All Farming Cycles ({cycles.length})
        </h2>
        <ResponsiveTable
          caption="All platform farming cycles"
          rows={cycles}
          columns={[
            { key: 'cycle_code', label: 'Cycle Code' },
            { key: 'crop_name', label: 'Crop' },
            { key: 'customer_name', label: 'Customer' },
            { key: 'farm_name', label: 'Farm / Plot', render: (r) => `${r.plot_code} · ${r.farm_name}` },
            { key: 'farmer_name', label: 'Assigned Farmer', render: (r) => r.farmer_name || 'Unassigned' },
            { key: 'current_stage_name', label: 'Verified Stage', render: (r) => `S${r.current_stage_order}: ${r.current_stage_name} (${r.progress_percent}%)` },
            {
              key: 'status',
              label: 'Status',
              render: (r) => <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-forest-100 text-forest-800 capitalize">{r.status.replace(/_/g, ' ')}</span>,
            },
          ]}
        />
      </section>

      {/* Users Table */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-bold text-forest-950 flex items-center gap-2">
          <Users className="w-5 h-5 text-forest-700" /> Platform Users ({users.length})
        </h2>
        <ResponsiveTable
          caption="Platform users directory"
          rows={users}
          columns={[
            { key: 'full_name', label: 'Name' },
            { key: 'email', label: 'Email' },
            { key: 'role_display', label: 'Role' },
            { key: 'division', label: 'Division' },
            { key: 'available_balance_bdt', label: 'Wallet', render: (r) => `৳${Number(r.available_balance_bdt || 0).toLocaleString()}` },
            { key: 'status', label: 'Status', render: (r) => <span className="capitalize font-semibold text-forest-700">{r.status}</span> },
          ]}
        />
      </section>

      {/* Register Farm Modal */}
      <Modal open={modal === 'farm'} onClose={() => setModal(null)} title="Register New Physical Farm">
        <form onSubmit={createFarm} className="space-y-3 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block text-xs font-semibold mb-1">Farm Name</label><input required value={farmForm.name} onChange={(e) => setFarmForm({ ...farmForm, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-stone-300" /></div>
            <div><label className="block text-xs font-semibold mb-1">Location</label><input required value={farmForm.location} onChange={(e) => setFarmForm({ ...farmForm, location: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-stone-300" /></div>
            <div><label className="block text-xs font-semibold mb-1">Division</label><input required value={farmForm.division} onChange={(e) => setFarmForm({ ...farmForm, division: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-stone-300" /></div>
            <div><label className="block text-xs font-semibold mb-1">Total Area (sqft)</label><input type="number" required value={farmForm.total_area_sqft} onChange={(e) => setFarmForm({ ...farmForm, total_area_sqft: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-stone-300" /></div>
            <div><label className="block text-xs font-semibold mb-1">GPS Latitude</label><input type="number" step="0.0001" required value={farmForm.latitude} onChange={(e) => setFarmForm({ ...farmForm, latitude: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-stone-300" /></div>
            <div><label className="block text-xs font-semibold mb-1">GPS Longitude</label><input type="number" step="0.0001" required value={farmForm.longitude} onChange={(e) => setFarmForm({ ...farmForm, longitude: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-stone-300" /></div>
          </div>
          <div><label className="block text-xs font-semibold mb-1">Full Address</label><input required value={farmForm.address} onChange={(e) => setFarmForm({ ...farmForm, address: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-stone-300" /></div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModal(null)} className="px-4 py-2 rounded-xl border border-stone-300 cursor-pointer">Cancel</button>
            <button type="submit" className="px-5 py-2 rounded-xl bg-forest-700 text-white font-bold cursor-pointer flex items-center gap-1"><MapPin className="w-4 h-4" /> Create Farm</button>
          </div>
        </form>
      </Modal>

      {/* Add Plot Modal */}
      <Modal open={modal === 'plot'} onClose={() => setModal(null)} title="Create Configurable Farm Plot">
        <form onSubmit={createPlot} className="space-y-3 text-sm">
          <div>
            <label className="block text-xs font-semibold mb-1">Farm</label>
            <select required value={plotForm.farm_id} onChange={(e) => setPlotForm({ ...plotForm, farm_id: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-white">
              {farms.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block text-xs font-semibold mb-1">Plot Code</label><input required value={plotForm.plot_code} onChange={(e) => setPlotForm({ ...plotForm, plot_code: e.target.value })} placeholder="SAV-D2" className="w-full px-3 py-2 rounded-xl border border-stone-300" /></div>
            <div><label className="block text-xs font-semibold mb-1">Plot Name</label><input required value={plotForm.name} onChange={(e) => setPlotForm({ ...plotForm, name: e.target.value })} placeholder="Savar Plot D2" className="w-full px-3 py-2 rounded-xl border border-stone-300" /></div>
            <div><label className="block text-xs font-semibold mb-1">Size (sqft — configurable)</label><input type="number" required value={plotForm.size_sqft} onChange={(e) => setPlotForm({ ...plotForm, size_sqft: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-stone-300" /></div>
            <div>
              <label className="block text-xs font-semibold mb-1">Allocation Model</label>
              <select value={plotForm.allocation_model} onChange={(e) => setPlotForm({ ...plotForm, allocation_model: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-white">
                <option value="dedicated">Dedicated Physical Plot</option>
                <option value="shared">Shared Crop Allocation</option>
              </select>
            </div>
            <div><label className="block text-xs font-semibold mb-1">Lease Rent (৳)</label><input type="number" required value={plotForm.rent_price_bdt} onChange={(e) => setPlotForm({ ...plotForm, rent_price_bdt: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-stone-300" /></div>
            <div><label className="block text-xs font-semibold mb-1">Service Fee (৳)</label><input type="number" required value={plotForm.service_fee_bdt} onChange={(e) => setPlotForm({ ...plotForm, service_fee_bdt: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-stone-300" /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModal(null)} className="px-4 py-2 rounded-xl border border-stone-300 cursor-pointer">Cancel</button>
            <button type="submit" className="px-5 py-2 rounded-xl bg-forest-700 text-white font-bold cursor-pointer">Save Plot</button>
          </div>
        </form>
      </Modal>

      {/* Add User Modal */}
      <Modal open={modal === 'user'} onClose={() => setModal(null)} title="Onboard Farmer or Administrator">
        <form onSubmit={createUser} className="space-y-3 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block text-xs font-semibold mb-1">Full Name</label><input required value={userForm.full_name} onChange={(e) => setUserForm({ ...userForm, full_name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-stone-300" /></div>
            <div><label className="block text-xs font-semibold mb-1">Email</label><input type="email" required value={userForm.email} onChange={(e) => setUserForm({ ...userForm, email: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-stone-300" /></div>
            <div>
              <label className="block text-xs font-semibold mb-1">Role</label>
              <select value={userForm.role} onChange={(e) => setUserForm({ ...userForm, role: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-white">
                <option value="farmer">Field Farmer</option>
                {user?.role === 'super_admin' && <option value="admin">Administrator</option>}
              </select>
            </div>
            <div><label className="block text-xs font-semibold mb-1">Temporary Password</label><input required value={userForm.password} onChange={(e) => setUserForm({ ...userForm, password: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-stone-300" /></div>
          </div>
          {userForm.role === 'farmer' && (
            <div>
              <label className="block text-xs font-semibold mb-1">Assign to Farm</label>
              <select value={userForm.farm_id} onChange={(e) => setUserForm({ ...userForm, farm_id: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-white">
                <option value="">Select farm...</option>
                {farms.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
              </select>
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModal(null)} className="px-4 py-2 rounded-xl border border-stone-300 cursor-pointer">Cancel</button>
            <button type="submit" className="px-5 py-2 rounded-xl bg-forest-700 text-white font-bold cursor-pointer">Create Account</button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
