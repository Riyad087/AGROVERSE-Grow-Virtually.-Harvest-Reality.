import { useEffect, useState } from 'react'
import { Settings, Shield, Save } from 'lucide-react'
import { api } from '../services/api'
import { useAuth } from '../contexts/AuthContext'
import ResponsiveTable from '../components/ResponsiveTable'

export default function AdminSettingsPage() {
  const { user, pushToast } = useAuth()
  const [settings, setSettings] = useState([])
  const [logs, setLogs] = useState([])
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    Promise.all([api.get('/admin/settings'), api.get('/admin/audit-logs')]).then(([sRes, lRes]) => {
      setSettings(sRes.settings || [])
      setLogs(lRes.logs || [])
    })
  }, [])

  const updateVal = (key, val) => {
    setSettings((prev) => prev.map((s) => (s.setting_key === key ? { ...s, setting_value: val } : s)))
  }

  const saveSettings = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await api.put('/admin/settings', {
        settings: settings.map((s) => ({ setting_key: s.setting_key, setting_value: s.setting_value })),
      })
      pushToast('Settings Saved!', 'Platform business rules and gateway settings updated.')
    } catch (err) {
      pushToast('Save Failed', err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-forest-950">
          Platform Settings & Security Audit Trail
        </h1>
        <p className="text-sm text-stone-600 mt-1">
          Configure platform commissions, delivery fees, payment gateways, and inspect complete operational audit logs.
        </p>
      </div>

      {/* System Settings */}
      <form onSubmit={saveSettings} className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-forest-950 flex items-center gap-2">
            <Settings className="w-5 h-5 text-forest-700" /> Configurable Platform Rules
          </h2>
          {user?.role === 'super_admin' ? (
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-forest-700 hover:bg-forest-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save All Settings'}
            </button>
          ) : (
            <span className="text-xs font-semibold text-amber-700 bg-amber-50 px-3 py-1 rounded-full">
              Read-only (Super Admin required to modify)
            </span>
          )}
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          {settings.map((s) => (
            <div key={s.setting_key} className="p-3.5 rounded-xl bg-[#faf9f5] border border-stone-200">
              <label className="block text-xs font-bold text-forest-950 uppercase tracking-wide">
                {s.setting_key.replace(/_/g, ' ')}
              </label>
              <p className="text-[11px] text-stone-500 mt-0.5 mb-2">{s.description}</p>
              <input
                disabled={user?.role !== 'super_admin'}
                value={s.setting_value}
                onChange={(e) => updateVal(s.setting_key, e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white text-sm disabled:opacity-70"
              />
            </div>
          ))}
        </div>
      </form>

      {/* Audit Logs */}
      <div className="space-y-3">
        <h2 className="font-display text-lg font-bold text-forest-950 flex items-center gap-2">
          <Shield className="w-5 h-5 text-forest-700" /> Financial & Operational Audit Logs
        </h2>
        <ResponsiveTable
          caption="System audit log history"
          rows={logs}
          columns={[
            { key: 'action', label: 'Action', render: (r) => <span className="font-mono text-xs font-bold text-forest-900">{r.action}</span> },
            { key: 'actor_name', label: 'Actor', render: (r) => `${r.actor_name || 'System'} (${r.actor_role || 'system'})` },
            { key: 'entity_type', label: 'Entity', render: (r) => `${r.entity_type} #${r.entity_id || '—'}` },
            { key: 'created_at', label: 'Timestamp', render: (r) => new Date(r.created_at).toLocaleString() },
          ]}
        />
      </div>
    </div>
  )
}
