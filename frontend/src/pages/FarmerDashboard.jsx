import { useCallback, useEffect, useState } from 'react'
import {
  ClipboardCheck, Camera, CheckCircle2, Clock, MapPin, AlertTriangle,
  Wifi, WifiOff, UploadCloud, Play,
} from 'lucide-react'
import { api } from '../services/api'
import { useAuth } from '../contexts/AuthContext'
import Modal from '../components/Modal'

const DRAFTS_KEY = 'agroverse_farmer_offline_drafts'

export default function FarmerDashboard() {
  const { pushToast } = useAuth()
  const [data, setData] = useState(null)
  const [activeTask, setActiveTask] = useState(null)
  const [form, setForm] = useState({
    description: '',
    used_materials: '',
    input_quantity: '',
    notes: '',
    media_urls: '',
    has_issue: false,
    issue_type: '',
    issue_severity: 'medium',
  })
  const [files, setFiles] = useState([])
  const [drafts, setDrafts] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(DRAFTS_KEY) || '[]')
    } catch {
      return []
    }
  })
  const [online, setOnline] = useState(navigator.onLine)
  const [busy, setBusy] = useState(false)

  const loadData = useCallback(async () => {
    const res = await api.get('/farmer/dashboard')
    setData(res)
  }, [])

  useEffect(() => {
    loadData()
    const onOnline = () => setOnline(true)
    const onOffline = () => setOnline(false)
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    return () => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
    }
  }, [loadData])

  const saveDrafts = (next) => {
    setDrafts(next)
    localStorage.setItem(DRAFTS_KEY, JSON.stringify(next))
  }

  const startTask = async (task) => {
    try {
      await api.put(`/farmer/tasks/${task.id}/status`, { status: 'in_progress' })
      pushToast('Task Started', `"${task.title}" marked In Progress.`)
      loadData()
    } catch (err) {
      pushToast('Error', err.message, 'error')
    }
  }

  const submitEvidence = async (e) => {
    e.preventDefault()
    if (!online) {
      const draft = {
        offline_draft_id: `draft-${Date.now()}`,
        task_id: activeTask.id,
        task_title: activeTask.title,
        ...form,
      }
      saveDrafts([...drafts, draft])
      setActiveTask(null)
      pushToast('Saved Offline Draft', 'Connection offline — draft queued locally for sync when back online.')
      return
    }

    setBusy(true)
    try {
      const fd = new FormData()
      fd.append('description', form.description)
      if (form.used_materials) fd.append('used_materials', form.used_materials)
      if (form.input_quantity) fd.append('input_quantity', form.input_quantity)
      if (form.notes) fd.append('notes', form.notes)
      if (form.media_urls) fd.append('media_urls', form.media_urls)
      fd.append('has_issue', String(form.has_issue))
      if (form.has_issue) {
        fd.append('issue_type', form.issue_type || 'Pest / Weather')
        fd.append('issue_severity', form.issue_severity)
      }
      for (const f of files) fd.append('media', f)

      await api.upload(`/farmer/tasks/${activeTask.id}/evidence`, fd)
      pushToast('Evidence Submitted!', 'Sent to Farm Admin for verification. Virtual farm updates after approval.')
      setActiveTask(null)
      setFiles([])
      setForm({ description: '', used_materials: '', input_quantity: '', notes: '', media_urls: '', has_issue: false, issue_type: '', issue_severity: 'medium' })
      await loadData()
    } catch (err) {
      pushToast('Submission Error', err.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  const syncOfflineDrafts = async () => {
    if (!drafts.length) return
    setBusy(true)
    const remaining = []
    for (const d of drafts) {
      try {
        await api.post(`/farmer/tasks/${d.task_id}/evidence`, d)
      } catch {
        remaining.push(d)
      }
    }
    saveDrafts(remaining)
    setBusy(false)
    pushToast('Drafts Synced', `${drafts.length - remaining.length} offline draft(s) uploaded for review.`)
    loadData()
  }

  if (!data) return <div className="p-12 text-center text-stone-500">Loading Field Farmer Dashboard...</div>

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-forest-950">
            Field Farmer Operations
          </h1>
          <p className="text-sm text-stone-600 mt-0.5">
            Mobile-first daily field tasks, evidence photo/video uploads, and offline draft sync.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold ${online ? 'bg-forest-100 text-forest-800' : 'bg-amber-100 text-amber-800'}`}>
            {online ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
            {online ? 'Online' : 'Offline Mode'}
          </span>
          {drafts.length > 0 && (
            <button
              type="button"
              onClick={syncOfflineDrafts}
              disabled={!online || busy}
              className="px-3.5 py-1.5 rounded-xl bg-amber-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <UploadCloud className="w-4 h-4" /> Sync {drafts.length} Draft(s)
            </button>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: "Today's Due", val: data.stats.today_tasks, icon: Clock, color: 'text-amber-600' },
          { label: 'Pending / Active', val: data.stats.pending_tasks, icon: ClipboardCheck, color: 'text-blue-600' },
          { label: 'Awaiting Admin Review', val: data.stats.awaiting_review, icon: Camera, color: 'text-purple-600' },
          { label: 'Verified Completed', val: data.stats.completed_tasks, icon: CheckCircle2, color: 'text-forest-600' },
        ].map((k) => {
          const Icon = k.icon
          return (
            <div key={k.label} className="bg-white rounded-2xl p-4 border border-stone-200">
              <div className="flex items-center justify-between text-xs font-semibold text-stone-500">
                <span>{k.label}</span>
                <Icon className={`w-4 h-4 ${k.color}`} />
              </div>
              <div className="font-display text-2xl font-bold text-forest-950 mt-1.5">{k.val}</div>
            </div>
          )
        })}
      </div>

      {/* Assigned Farms */}
      <div className="grid sm:grid-cols-2 gap-3">
        {data.farms.map((f) => (
          <div key={f.id} className="bg-forest-900 text-white rounded-2xl p-4 flex items-start gap-3">
            <MapPin className="w-5 h-5 text-harvest-400 shrink-0 mt-0.5" />
            <div>
              <div className="font-display font-bold">{f.name}</div>
              <div className="text-xs text-forest-200">{f.address}</div>
              <div className="text-[11px] text-harvest-400 mt-1">Soil: {f.soil_info}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Assigned Tasks (Mobile-friendly Card Stack) */}
      <div className="space-y-3">
        <h2 className="font-display text-xl font-bold text-forest-950">Assigned Field Tasks ({data.tasks.length})</h2>
        <div className="grid md:grid-cols-2 gap-4">
          {data.tasks.map((t) => (
            <div key={t.id} className="bg-white rounded-2xl border border-stone-200 p-4 flex flex-col justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-forest-900 text-white">
                    {t.plot_code} · Stage {t.stage_order}
                  </span>
                  <span
                    className={`text-xs font-bold px-2.5 py-0.5 rounded-full capitalize ${
                      t.status === 'completed'
                        ? 'bg-forest-100 text-forest-800'
                        : t.status === 'needs_review'
                        ? 'bg-purple-100 text-purple-800'
                        : t.status === 'rejected'
                        ? 'bg-red-100 text-red-700'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {t.status.replace(/_/g, ' ')}
                  </span>
                </div>
                <h3 className="font-display font-bold text-base text-forest-950 mt-2">{t.title}</h3>
                <div className="text-xs text-stone-500">
                  {t.crop_name} ({t.cycle_code}) · {t.farm_name} · Due {new Date(t.scheduled_date).toLocaleDateString()}
                </div>
                <p className="text-xs text-stone-600 mt-2 bg-[#f6f5ef] p-2.5 rounded-xl border border-stone-200">
                  {t.instructions}
                </p>
                {t.rejection_reason && (
                  <div className="mt-2 p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-1.5">
                    <AlertTriangle className="w-4 h-4 shrink-0" /> Admin feedback: {t.rejection_reason}
                  </div>
                )}
              </div>

              {t.status !== 'completed' && t.status !== 'needs_review' && (
                <div className="flex gap-2 pt-2 border-t border-stone-100">
                  {t.status === 'pending' && (
                    <button
                      type="button"
                      onClick={() => startTask(t)}
                      className="px-3.5 py-2 rounded-xl border border-forest-300 text-forest-800 hover:bg-forest-50 text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" /> Start Task
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setActiveTask(t)}
                    className="flex-1 py-2 rounded-xl bg-forest-700 hover:bg-forest-800 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Camera className="w-4 h-4" /> Submit Field Evidence
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Submit Evidence Modal */}
      <Modal
        open={Boolean(activeTask)}
        onClose={() => setActiveTask(null)}
        title={activeTask ? `Submit Evidence — ${activeTask.plot_code}` : 'Submit Field Evidence'}
      >
        {activeTask && (
          <form onSubmit={submitEvidence} className="space-y-4 text-sm">
            <div className="p-3 rounded-xl bg-forest-50 border border-forest-200 text-xs">
              <strong>{activeTask.title}</strong> ({activeTask.crop_name} · {activeTask.cycle_code})
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Work Completed Description *</label>
              <textarea
                required
                minLength={5}
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Describe exact field work completed, plant condition, and moisture level..."
                className="w-full px-3 py-2 rounded-xl border border-stone-300"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Materials Used (comma-separated)</label>
                <input
                  value={form.used_materials}
                  onChange={(e) => setForm({ ...form, used_materials: e.target.value })}
                  placeholder="Vermicompost, Neem Spray"
                  className="w-full px-3 py-2 rounded-xl border border-stone-300"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Input Quantity</label>
                <input
                  value={form.input_quantity}
                  onChange={(e) => setForm({ ...form, input_quantity: e.target.value })}
                  placeholder="e.g., 3 kg compost + 15L water"
                  className="w-full px-3 py-2 rounded-xl border border-stone-300"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Upload Field Photos / Videos (JPG, PNG, MP4)</label>
              <input
                type="file"
                multiple
                accept="image/*,video/mp4,video/webm"
                onChange={(e) => setFiles(Array.from(e.target.files || []))}
                className="w-full text-xs file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-forest-100 file:text-forest-800 file:font-semibold"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Or Paste Cloudinary / Image URL (Optional)</label>
              <input
                value={form.media_urls}
                onChange={(e) => setForm({ ...form, media_urls: e.target.value })}
                placeholder="https://..."
                className="w-full px-3 py-2 rounded-xl border border-stone-300"
              />
            </div>

            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 space-y-2">
              <label className="flex items-center gap-2 text-xs font-bold text-amber-950 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.has_issue}
                  onChange={(e) => setForm({ ...form, has_issue: e.target.checked })}
                  className="accent-amber-600"
                />
                Report Crop Disease, Pest, or Weather Damage
              </label>
              {form.has_issue && (
                <div className="grid grid-cols-2 gap-2">
                  <input
                    value={form.issue_type}
                    onChange={(e) => setForm({ ...form, issue_type: e.target.value })}
                    placeholder="e.g., Early Blight / Heavy Rain"
                    className="px-3 py-1.5 rounded-lg border border-amber-300 bg-white text-xs"
                  />
                  <select
                    value={form.issue_severity}
                    onChange={(e) => setForm({ ...form, issue_severity: e.target.value })}
                    className="px-3 py-1.5 rounded-lg border border-amber-300 bg-white text-xs"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setActiveTask(null)} className="px-4 py-2 rounded-xl border border-stone-300 cursor-pointer">Cancel</button>
              <button type="submit" disabled={busy} className="px-5 py-2 rounded-xl bg-forest-700 hover:bg-forest-800 text-white font-bold cursor-pointer">
                {busy ? 'Uploading...' : online ? 'Submit for Admin Review' : 'Save Offline Draft'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  )
}
