import { useState } from 'react'
import { Save } from 'lucide-react'
import { api } from '../services/api'
import { useAuth } from '../contexts/AuthContext'

export default function ProfilePage() {
  const { user, refreshMe, pushToast } = useAuth()
  const [form, setForm] = useState({
    full_name: user?.full_name || '',
    phone: user?.phone || '',
    address: user?.address || '',
    division: user?.division || 'Dhaka',
  })
  const [saving, setSaving] = useState(false)

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await api.put('/auth/profile', form)
      await refreshMe()
      pushToast('Profile Updated', 'Your personal profile has been saved.')
    } catch (err) {
      pushToast('Error', err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="max-w-xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-forest-950">Profile & Account Settings</h1>
        <p className="text-sm text-stone-600 mt-1">
          Role: <strong>{user?.role_display}</strong> · Email: <strong>{user?.email}</strong>
        </p>
      </div>

      <form onSubmit={handleSave} className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4 text-sm">
        <div>
          <label className="block text-xs font-semibold mb-1">Full Name</label>
          <input required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold mb-1">Phone</label>
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Division</label>
            <select value={form.division} onChange={(e) => setForm({ ...form, division: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 bg-white">
              {['Dhaka', 'Rajshahi', 'Khulna', 'Chattogram', 'Sylhet', 'Rangpur', 'Barishal', 'Mymensingh'].map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Delivery Address</label>
          <textarea rows={2} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300" />
        </div>
        <button type="submit" disabled={saving} className="px-5 py-2.5 rounded-xl bg-forest-700 hover:bg-forest-800 text-white font-bold flex items-center gap-2 cursor-pointer">
          <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </form>
    </div>
  )
}
