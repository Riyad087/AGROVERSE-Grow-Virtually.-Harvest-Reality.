import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Award,
  Droplets,
  Sparkles,
  ShieldCheck,
  Trophy,
  Flame,
  ArrowRight,
  Sprout,
  Sun,
  Sunset,
  CloudRain,
  Sunrise,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  ScanEye,
  CheckCircle2,
  Camera,
  MapPin,
  UserCheck,
  PackageCheck,
} from 'lucide-react'
import { api } from '../services/api'
import { useAuth } from '../contexts/AuthContext'
import PhaserFarmCanvas from '../game/PhaserFarmCanvas'

const GROWTH_STAGES = [
  'Land Prep',
  'Planting',
  'Germination',
  'Seedling',
  'Vegetative',
  'Flowering',
  'Fruiting',
  'Harvest Ready',
  'Completed',
]

const ATMOSPHERE_OPTIONS = [
  { id: 'morning', label: 'Morning', icon: Sunrise },
  { id: 'daylight', label: 'Daylight', icon: Sun },
  { id: 'golden', label: 'Golden Hour', icon: Sunset },
  { id: 'monsoon', label: 'Monsoon', icon: CloudRain },
]

export default function VirtualFarmPage() {
  const { farmTick } = useAuth()
  const [data, setData] = useState(null)
  const [selectedCycle, setSelectedCycle] = useState(null)
  const [cycleDetail, setCycleDetail] = useState(null)
  const [effectTrigger, setEffectTrigger] = useState(null)
  const [atmosphere, setAtmosphere] = useState('daylight')
  const [zoomLevel, setZoomLevel] = useState(1)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api
      .get('/game/profile')
      .then((res) => {
        setData(res)
        if (res.virtualPlots?.length) {
          setSelectedCycle((prev) =>
            prev ? res.virtualPlots.find((p) => p.id === prev.id) || res.virtualPlots[0] : res.virtualPlots[0]
          )
        }
      })
      .finally(() => setLoading(false))
  }, [farmTick])

  // Fetch verified real-world tasks/evidence for the selected virtual plot
  useEffect(() => {
    if (!selectedCycle?.id) {
      setCycleDetail(null)
      return
    }
    let active = true
    api
      .get(`/farming-cycles/${selectedCycle.id}`)
      .then((res) => {
        if (active) setCycleDetail(res)
      })
      .catch(() => {
        if (active) setCycleDetail(null)
      })
    return () => {
      active = false
    }
  }, [selectedCycle?.id, farmTick])

  if (loading || !data) {
    return <div className="p-12 text-center text-stone-500">Initializing your 2D Phaser Virtual Farm...</div>
  }

  const { profile, nextLevel, achievements, leaderboard, seasonalChallenges, virtualPlots } = data
  const xpProgress = nextLevel
    ? Math.min(100, Math.round(((profile?.xp || 0) / nextLevel.minXp) * 100))
    : 100

  const verifiedTasks = (cycleDetail?.tasks || []).filter(
    (t) => t.status === 'verified' || t.status === 'completed' || t.evidence_url
  )

  return (
    <div className="space-y-6">
      {/* Header & Integrity Notice */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-forest-950">
            Interactive 2D Virtual Farm
          </h1>
          <p className="text-sm text-stone-600 mt-0.5">
            Explore your living isometric Bangladesh plots, inspect verified field evidence, and replay real farm activities.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-forest-100 border border-forest-300 text-forest-900 text-xs font-semibold">
          <ShieldCheck className="w-4 h-4 text-forest-700 shrink-0" />
          Verified Real-World Sync Only (No Artificial Growth Acceleration)
        </div>
      </div>

      {/* Quick Plot Switcher + Environment & Camera HUD */}
      <div className="bg-white rounded-2xl border border-stone-200 p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 shadow-sm">
        {/* Plot Selector Pills */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wide text-stone-500 mr-1">Your Plots:</span>
          {virtualPlots.length ? (
            virtualPlots.map((p) => {
              const isActive = selectedCycle?.id === p.id
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedCycle(p)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer border ${
                    isActive
                      ? 'bg-forest-800 text-white border-forest-900 shadow-sm'
                      : 'bg-[#f6f5ef] text-stone-700 border-stone-200 hover:bg-forest-50 hover:border-forest-300'
                  }`}
                >
                  <Sprout className={`w-3.5 h-3.5 ${isActive ? 'text-harvest-400' : 'text-forest-600'}`} />
                  {p.plot_code} · {p.crop_name}
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[10px] ${
                      isActive ? 'bg-white/15 text-harvest-400' : 'bg-white text-forest-800'
                    }`}
                  >
                    {p.progress_percent}%
                  </span>
                </button>
              )
            })
          ) : (
            <span className="text-xs text-stone-500">No active plots yet</span>
          )}
        </div>

        {/* Atmosphere & Zoom Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl bg-stone-100 p-1 border border-stone-200">
            {ATMOSPHERE_OPTIONS.map((opt) => {
              const Icon = opt.icon
              const active = atmosphere === opt.id
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setAtmosphere(opt.id)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 transition cursor-pointer ${
                    active ? 'bg-white text-forest-900 shadow-sm' : 'text-stone-600 hover:text-stone-900'
                  }`}
                  title={`Switch farm sky to ${opt.label}`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{opt.label}</span>
                </button>
              )
            })}
          </div>

          <div className="inline-flex items-center rounded-xl bg-stone-100 p-1 border border-stone-200 gap-0.5">
            <button
              type="button"
              onClick={() => setZoomLevel((z) => Math.max(0.85, Number((z - 0.15).toFixed(2))))}
              className="p-1.5 rounded-lg hover:bg-white text-stone-700 cursor-pointer"
              aria-label="Zoom out farm view"
              title="Zoom Out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="px-1.5 text-[11px] font-bold text-stone-700 min-w-[40px] text-center">
              {Math.round(zoomLevel * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoomLevel((z) => Math.min(1.35, Number((z + 0.15).toFixed(2))))}
              className="p-1.5 rounded-lg hover:bg-white text-stone-700 cursor-pointer"
              aria-label="Zoom in farm view"
              title="Zoom In"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoomLevel(1)}
              className="p-1.5 rounded-lg hover:bg-white text-stone-600 cursor-pointer"
              aria-label="Reset camera zoom"
              title="Reset Zoom"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Phaser Canvas + Plot Inspector */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-3">
          <PhaserFarmCanvas
            plots={virtualPlots}
            selectedCycleId={selectedCycle?.id}
            onSelectCycle={(cycle) => setSelectedCycle(cycle)}
            effectTrigger={effectTrigger}
            atmosphere={atmosphere}
            zoomLevel={zoomLevel}
          />

          {/* Verified Activity Replay Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-white rounded-xl p-3.5 border border-stone-200 text-xs shadow-sm">
            <span className="text-stone-600 font-medium">
              Replay verified field activities on{' '}
              <strong className="text-forest-900">{selectedCycle?.plot_code || 'selected plot'}</strong>:
            </span>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setEffectTrigger({ type: 'water', ts: Date.now() })}
                className="px-3 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-800 font-semibold flex items-center gap-1.5 cursor-pointer transition"
              >
                <Droplets className="w-3.5 h-3.5" /> Watering
              </button>
              <button
                type="button"
                onClick={() => setEffectTrigger({ type: 'fertilize', ts: Date.now() })}
                className="px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 font-semibold flex items-center gap-1.5 cursor-pointer transition"
              >
                <Sparkles className="w-3.5 h-3.5" /> Nutrients
              </button>
              <button
                type="button"
                onClick={() => setEffectTrigger({ type: 'scan', ts: Date.now() })}
                className="px-3 py-1.5 rounded-lg bg-forest-50 hover:bg-forest-100 border border-forest-200 text-forest-800 font-semibold flex items-center gap-1.5 cursor-pointer transition"
              >
                <ScanEye className="w-3.5 h-3.5" /> Health Scan
              </button>
              {selectedCycle?.current_stage_order >= 8 && (
                <button
                  type="button"
                  onClick={() => setEffectTrigger({ type: 'harvest', ts: Date.now() })}
                  className="px-3 py-1.5 rounded-lg bg-harvest-400 hover:bg-harvest-500 text-forest-950 font-bold flex items-center gap-1.5 cursor-pointer transition"
                >
                  <PackageCheck className="w-3.5 h-3.5" /> Harvest Sparkle
                </button>
              )}
            </div>
          </div>

          {/* 9-Stage Verified Real-World Growth Strip */}
          {selectedCycle && (
            <div className="bg-white rounded-2xl border border-stone-200 p-4 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold uppercase tracking-wide text-forest-800">
                  9-Stage Verified Growth Progression · {selectedCycle.crop_name}
                </span>
                <span className="text-xs font-semibold text-stone-500">
                  Stage {selectedCycle.current_stage_order} of 9 ({selectedCycle.current_stage_name})
                </span>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-9 gap-1.5">
                {GROWTH_STAGES.map((stageName, idx) => {
                  const stageNum = idx + 1
                  const cur = selectedCycle.current_stage_order || 1
                  const done = stageNum < cur
                  const active = stageNum === cur
                  return (
                    <div
                      key={stageName}
                      className={`p-2 rounded-xl border text-center transition ${
                        active
                          ? 'bg-forest-800 border-forest-900 text-white shadow-sm'
                          : done
                          ? 'bg-forest-50 border-forest-200 text-forest-800'
                          : 'bg-stone-50 border-stone-200 text-stone-400'
                      }`}
                    >
                      <div className="text-[10px] font-extrabold">
                        {done ? '✓' : `S${stageNum}`}
                      </div>
                      <div className="text-[10px] font-semibold leading-tight mt-0.5 truncate" title={stageName}>
                        {stageName}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>

        {/* Selected Plot Inspector + Live Verified Evidence */}
        <div className="bg-white rounded-2xl border border-stone-200 p-5 flex flex-col justify-between shadow-sm">
          {selectedCycle ? (
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-forest-700">
                    {selectedCycle.plot_code} · {selectedCycle.size_sqft} sqft
                  </span>
                  <span
                    className={`text-xs font-bold px-2.5 py-0.5 rounded-full capitalize ${
                      selectedCycle.status === 'harvest_ready'
                        ? 'bg-harvest-400 text-forest-950'
                        : 'bg-forest-100 text-forest-800'
                    }`}
                  >
                    {selectedCycle.status.replace(/_/g, ' ')}
                  </span>
                </div>
                <h2 className="font-display text-2xl font-bold text-forest-950 mt-1">
                  {selectedCycle.crop_name}
                </h2>
                <p className="text-xs text-stone-500 flex items-center gap-1 mt-0.5">
                  <MapPin className="w-3.5 h-3.5 text-forest-600 shrink-0" />
                  {selectedCycle.farm_name} · {selectedCycle.farm_location}
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-[#f6f5ef] border border-stone-200 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-stone-500">Verified Stage</span>
                  <span className="font-bold text-forest-900">
                    {selectedCycle.current_stage_order}/9 · {selectedCycle.current_stage_name}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-stone-500">Assigned Farmer</span>
                  <span className="font-semibold text-stone-800 inline-flex items-center gap-1">
                    <UserCheck className="w-3.5 h-3.5 text-forest-700" />
                    {selectedCycle.farmer_name || 'Assigned soon'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-500">Crop Health</span>
                  <span className="font-semibold text-forest-700 capitalize">
                    {selectedCycle.health_status || 'Healthy'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-500">Est. Yield Range</span>
                  <span className="font-semibold text-stone-800">~{selectedCycle.expected_yield_kg} kg</span>
                </div>
                {selectedCycle.actual_yield_kg && (
                  <div className="flex justify-between text-forest-800 pt-1 border-t border-stone-200">
                    <span className="font-semibold">Actual Harvested</span>
                    <span className="font-bold">{selectedCycle.actual_yield_kg} kg</span>
                  </div>
                )}
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold mb-1.5">
                  <span className="text-stone-600">Verified Field Progress</span>
                  <span className="text-forest-800 font-bold">{selectedCycle.progress_percent}%</span>
                </div>
                <div className="h-2.5 rounded-full bg-stone-200 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-forest-600 to-harvest-400 transition-all duration-500"
                    style={{ width: `${selectedCycle.progress_percent}%` }}
                  />
                </div>
              </div>

              {/* Latest Verified Field Logs / Photo Evidence */}
              <div className="pt-3 border-t border-stone-100">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold uppercase tracking-wide text-stone-500 flex items-center gap-1.5">
                    <Camera className="w-3.5 h-3.5 text-forest-700" /> Recent Verified Field Logs
                  </span>
                  <span className="text-[11px] font-semibold text-forest-700">
                    {verifiedTasks.length} logged
                  </span>
                </div>
                {verifiedTasks.length ? (
                  <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                    {verifiedTasks.slice(0, 3).map((t) => (
                      <div
                        key={t.id}
                        className="p-2.5 rounded-xl bg-forest-50/60 border border-forest-100 flex items-start gap-2.5 text-xs"
                      >
                        <CheckCircle2 className="w-4 h-4 text-forest-600 shrink-0 mt-0.5" />
                        <div className="min-w-0 flex-1">
                          <div className="font-bold text-stone-900 truncate">{t.title}</div>
                          <div className="text-[11px] text-stone-500 capitalize">
                            {t.task_type?.replace(/_/g, ' ')} · {t.status}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-3 rounded-xl bg-stone-50 border border-stone-200 text-xs text-stone-500">
                    Farmer field updates and photo proofs appear here as each real-world milestone is verified.
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="text-center py-8 text-stone-500 text-sm">
              <Sprout className="w-8 h-8 mx-auto text-forest-600 mb-2" />
              Book a physical plot to populate your virtual farm!
            </div>
          )}

          <div className="mt-5 pt-4 border-t border-stone-100 space-y-2">
            {selectedCycle?.status === 'harvest_ready' && (
              <Link
                to="/harvests"
                className="w-full py-2.5 rounded-xl bg-harvest-400 hover:bg-harvest-500 text-forest-950 text-sm font-extrabold flex items-center justify-center gap-2 transition shadow-sm"
              >
                <PackageCheck className="w-4 h-4" /> Choose Harvest Delivery / Sell
              </Link>
            )}
            {selectedCycle && (
              <Link
                to={`/cycles/${selectedCycle.id}`}
                className="w-full py-2.5 rounded-xl bg-forest-700 hover:bg-forest-800 text-white text-sm font-semibold flex items-center justify-center gap-2 transition"
              >
                Inspect Real Photos &amp; Logs <ArrowRight className="w-4 h-4" />
              </Link>
            )}
            <Link
              to="/farms"
              className="w-full py-2.5 rounded-xl border border-stone-300 hover:bg-stone-50 text-stone-800 text-sm font-semibold flex items-center justify-center gap-2 transition"
            >
              Add Another Physical Plot
            </Link>
          </div>
        </div>
      </div>

      {/* Gamification Row: XP Progress, Seasonal Challenges, Achievements, Leaderboard */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* XP & Challenges */}
        <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-bold uppercase text-forest-700">Farmer Progression</div>
              <h3 className="font-display text-xl font-bold text-forest-950">
                Level {profile?.level}: {profile?.level_title}
              </h3>
            </div>
            <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-orange-50 text-orange-700 text-xs font-bold">
              <Flame className="w-3.5 h-3.5" /> {profile?.streak_days || 1}d streak
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold text-stone-600 mb-1.5">
              <span>{profile?.xp || 0} XP earned</span>
              <span>{nextLevel ? `${nextLevel.minXp} XP → ${nextLevel.title}` : 'Max Level Reached!'}</span>
            </div>
            <div className="h-3 rounded-full bg-stone-200 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-forest-600 to-harvest-400"
                style={{ width: `${xpProgress}%` }}
              />
            </div>
            <p className="text-[11px] text-stone-500 mt-2">
              Note: Farming XP, levels, and badges reward engagement and traceability — they do not represent guaranteed agricultural yields or financial returns.
            </p>
          </div>

          <div className="space-y-3 pt-3 border-t border-stone-100">
            <div className="text-xs font-bold uppercase text-stone-500">Seasonal Challenges</div>
            {seasonalChallenges.map((ch) => (
              <div key={ch.id} className="p-3 rounded-xl bg-[#f6f5ef] border border-stone-200">
                <div className="flex justify-between items-start gap-2">
                  <div className="text-sm font-bold text-forest-950">{ch.title}</div>
                  <span className="text-xs font-bold text-forest-700">{ch.progress}%</span>
                </div>
                <p className="text-xs text-stone-600 mt-1">{ch.description}</p>
                <div className="text-[11px] font-semibold text-amber-700 mt-1.5">{ch.reward}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Achievements */}
        <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <Award className="w-5 h-5 text-harvest-500" />
            <h3 className="font-display text-lg font-bold text-forest-950">Achievement Badges</h3>
          </div>
          <div className="space-y-2.5">
            {achievements.map((a) => (
              <div
                key={a.id}
                className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${
                  a.unlocked
                    ? 'bg-forest-50/70 border-forest-200'
                    : 'bg-stone-50 border-stone-200 opacity-65'
                }`}
              >
                <div>
                  <div className="text-sm font-bold text-stone-900">{a.name}</div>
                  <div className="text-xs text-stone-600">{a.description}</div>
                </div>
                <span
                  className={`text-xs font-bold px-2.5 py-1 rounded-full shrink-0 ${
                    a.unlocked ? 'bg-forest-700 text-white' : 'bg-stone-200 text-stone-600'
                  }`}
                >
                  {a.unlocked ? 'Unlocked' : `+${a.xp_reward} XP`}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Community Leaderboard */}
        <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <Trophy className="w-5 h-5 text-harvest-500" />
            <h3 className="font-display text-lg font-bold text-forest-950">Community Leaderboard</h3>
          </div>
          <div className="space-y-2.5">
            {leaderboard.map((row, idx) => (
              <div
                key={row.user_id}
                className="p-3 rounded-xl bg-[#faf9f5] border border-stone-200 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                      idx === 0
                        ? 'bg-harvest-400 text-forest-950'
                        : idx === 1
                        ? 'bg-stone-300 text-stone-800'
                        : 'bg-forest-100 text-forest-800'
                    }`}
                  >
                    #{idx + 1}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-stone-900 truncate">{row.full_name}</div>
                    <div className="text-[11px] text-stone-500">
                      Lvl {row.level} · {row.level_title} · {Number(row.total_harvested_kg).toFixed(0)} kg harvested
                    </div>
                  </div>
                </div>
                <span className="text-sm font-extrabold text-forest-700 shrink-0">{row.xp} XP</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
