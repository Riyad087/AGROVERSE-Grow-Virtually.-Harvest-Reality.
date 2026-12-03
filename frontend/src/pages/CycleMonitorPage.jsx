import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft, CheckCircle2, Clock, Camera, ShieldCheck, AlertTriangle, Calendar, Sprout,
} from 'lucide-react'
import { api } from '../services/api'

export default function CycleMonitorPage() {
  const { id } = useParams()
  const [cycle, setCycle] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api
      .get(`/farming-cycles/${id}`)
      .then((res) => setCycle(res.cycle))
      .finally(() => setLoading(false))
  }, [id])

  if (loading) return <div className="p-12 text-center text-stone-500">Loading crop monitoring data...</div>
  if (!cycle) return <div className="p-12 text-center text-red-600">Farming cycle not found.</div>

  return (
    <div className="space-y-6">
      <Link to="/dashboard" className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest-700 hover:underline">
        <ArrowLeft className="w-4 h-4" /> Back to My Farm Hub
      </Link>

      {/* Top Hero Summary */}
      <div className="bg-white rounded-3xl border border-stone-200 p-6 flex flex-col lg:flex-row gap-6 items-start lg:items-center justify-between">
        <div className="flex items-center gap-4">
          <img src={cycle.crop_image} alt={cycle.crop_name} className="w-20 h-20 rounded-2xl object-cover shrink-0" />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-forest-900 text-white">{cycle.cycle_code}</span>
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-forest-100 text-forest-800 capitalize">
                {cycle.status.replace(/_/g, ' ')}
              </span>
              <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full capitalize ${cycle.health_status === 'healthy' ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'}`}>
                Health: {cycle.health_status}
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-forest-950 mt-1">
              {cycle.crop_name} {cycle.variety_name ? `(${cycle.variety_name})` : ''}
            </h1>
            <p className="text-xs text-stone-500 mt-0.5">
              Plot {cycle.plot_code} ({cycle.size_sqft} sqft · {cycle.allocation_model}) · {cycle.farm_name}, {cycle.farm_location} · Farmer: <strong>{cycle.farmer_name || 'Pending assignment'}</strong>
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 w-full lg:w-auto text-center">
          <div className="p-3 rounded-xl bg-[#f6f5ef] border border-stone-200">
            <div className="text-[11px] text-stone-500">Days Planted</div>
            <div className="font-display font-bold text-xl text-forest-950">{cycle.days_since_planting}d</div>
          </div>
          <div className="p-3 rounded-xl bg-[#f6f5ef] border border-stone-200">
            <div className="text-[11px] text-stone-500">Expected Yield</div>
            <div className="font-display font-bold text-xl text-forest-950">{cycle.expected_yield_kg} kg</div>
          </div>
          <div className="p-3 rounded-xl bg-[#f6f5ef] border border-stone-200">
            <div className="text-[11px] text-stone-500">Est. Harvest</div>
            <div className="font-display font-bold text-sm text-forest-950 mt-1">
              {cycle.estimated_harvest_date ? new Date(cycle.estimated_harvest_date).toLocaleDateString() : 'TBD'}
            </div>
          </div>
        </div>
      </div>

      {/* Verified Real-World vs Estimated Schedule */}
      <div className="grid md:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl border border-forest-200 p-5">
          <div className="flex items-center justify-between text-xs font-bold text-forest-800 mb-2">
            <span className="flex items-center gap-1.5"><ShieldCheck className="w-4 h-4" /> VERIFIED REAL-WORLD PROGRESS (Primary)</span>
            <span>{cycle.verified_progress}%</span>
          </div>
          <div className="h-3 rounded-full bg-stone-200 overflow-hidden">
            <div className="h-full bg-forest-600 rounded-full" style={{ width: `${cycle.verified_progress}%` }} />
          </div>
          <p className="text-xs text-stone-500 mt-2">
            Current verified stage: <strong>Stage {cycle.current_stage_order}/9 — {cycle.current_stage_name}</strong>. Updated strictly from admin-approved farmer evidence.
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 p-5">
          <div className="flex items-center justify-between text-xs font-bold text-stone-600 mb-2">
            <span className="flex items-center gap-1.5"><Calendar className="w-4 h-4" /> ESTIMATED CALENDAR SCHEDULE (Reference Only)</span>
            <span>{cycle.estimated_schedule_progress}%</span>
          </div>
          <div className="h-3 rounded-full bg-stone-200 overflow-hidden">
            <div className="h-full bg-amber-400 rounded-full" style={{ width: `${cycle.estimated_schedule_progress}%` }} />
          </div>
          <p className="text-xs text-stone-500 mt-2">
            Calendar estimate based on {cycle.estimated_growing_days}-day agronomic curve. Actual maturity varies with field conditions.
          </p>
        </div>
      </div>

      {/* 9-Stage Growth Progress Track */}
      <div className="bg-white rounded-2xl border border-stone-200 p-6">
        <h2 className="font-display text-lg font-bold text-forest-950 mb-4 flex items-center gap-2">
          <Sprout className="w-5 h-5 text-forest-600" /> Verified Crop Growth Stages
        </h2>
        <div className="grid sm:grid-cols-3 lg:grid-cols-9 gap-2">
          {(cycle.stages || []).map((st) => {
            const done = st.stage_order <= cycle.current_stage_order
            const current = st.stage_order === cycle.current_stage_order
            return (
              <div
                key={st.id}
                className={`p-3 rounded-xl border text-center transition ${
                  current
                    ? 'bg-forest-700 text-white border-forest-800 shadow'
                    : done
                    ? 'bg-forest-50 text-forest-900 border-forest-200'
                    : 'bg-stone-50 text-stone-400 border-stone-200'
                }`}
              >
                <div className="text-[11px] font-bold">Stage {st.stage_order}</div>
                <div className="text-xs font-semibold mt-1 leading-tight">{st.name}</div>
                <div className="text-[10px] opacity-75 mt-1">Day {st.day_start}–{st.day_end}</div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Field Photos Gallery + Growth Logs & Tasks */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Verified Field Photos & Evidence */}
        <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-forest-950 flex items-center gap-2">
            <Camera className="w-5 h-5 text-forest-600" /> Real Farmer Evidence & Field Photos
          </h2>
          {cycle.evidence?.length === 0 ? (
            <p className="text-sm text-stone-500">No farmer evidence uploaded yet for this cycle.</p>
          ) : (
            <div className="space-y-4">
              {cycle.evidence.map((ev) => (
                <div key={ev.id} className="p-4 rounded-xl bg-[#faf9f5] border border-stone-200 space-y-2.5">
                  <div className="flex justify-between text-xs text-stone-500">
                    <span className="font-bold text-forest-900">Farmer: {ev.farmer_name}</span>
                    <span>{new Date(ev.submitted_at).toLocaleString()}</span>
                  </div>
                  <p className="text-sm text-stone-700">{ev.description}</p>
                  {ev.input_quantity && (
                    <div className="text-xs text-forest-800 font-medium">Inputs used: {ev.input_quantity}</div>
                  )}
                  {ev.media_urls?.length > 0 && (
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      {ev.media_urls.map((url, idx) => (
                        <img
                          key={idx}
                          src={url}
                          alt="Field evidence"
                          className="h-32 w-full object-cover rounded-lg border border-stone-200"
                        />
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Chronological Growth Logs & Tasks */}
        <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-forest-950 flex items-center gap-2">
            <Clock className="w-5 h-5 text-forest-600" /> Growth & Operations Audit Log
          </h2>
          <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
            {(cycle.growth_logs || []).map((log) => (
              <div key={log.id} className="p-3.5 rounded-xl border border-stone-200 bg-white flex items-start gap-3">
                {log.observation_type === 'issue_report' ? (
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-1" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-forest-600 shrink-0 mt-1" />
                )}
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-stone-900">{log.title}</span>
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-forest-50 text-forest-800">
                      {log.stage_name}
                    </span>
                  </div>
                  <p className="text-xs text-stone-600 mt-0.5">{log.summary}</p>
                  <div className="text-[11px] text-stone-400 mt-1">
                    {new Date(log.recorded_at).toLocaleString()} {log.recorder_name ? `· ${log.recorder_name}` : ''}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
