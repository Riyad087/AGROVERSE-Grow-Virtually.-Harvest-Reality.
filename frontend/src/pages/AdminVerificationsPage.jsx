import { useCallback, useEffect, useState } from 'react'
import { CheckCircle2, XCircle, Sprout, Camera, PackageCheck, Wallet } from 'lucide-react'
import { api } from '../services/api'
import { useAuth } from '../contexts/AuthContext'

export default function AdminVerificationsPage() {
  const { pushToast } = useAuth()
  const [queue, setQueue] = useState(null)
  const [busyId, setBusyId] = useState(null)

  const loadQueue = useCallback(async () => {
    const res = await api.get('/admin/verification-requests')
    setQueue(res)
  }, [])

  useEffect(() => {
    loadQueue()
  }, [loadQueue])

  const approveCycle = async (id) => {
    setBusyId(`cyc-${id}`)
    try {
      await api.post(`/farming-cycles/${id}/approve`, {})
      pushToast('Cycle Approved!', '9 real-world farmer tasks generated and dispatched.')
      await loadQueue()
    } catch (err) {
      pushToast('Error', err.message, 'error')
    } finally {
      setBusyId(null)
    }
  }

  const verifyTask = async (id, decision) => {
    setBusyId(`task-${id}`)
    try {
      await api.post(`/admin/tasks/${id}/verify`, {
        decision,
        rejection_reason: decision === 'rejected' ? 'Please re-upload a clearer daylight photo with plot marker.' : undefined,
      })
      pushToast(
        decision === 'approved' ? 'Evidence Verified!' : 'Task Rejected',
        decision === 'approved'
          ? 'Customer’s Phaser Virtual Farm stage advanced in real time!'
          : 'Farmer notified to re-submit field evidence.'
      )
      await loadQueue()
    } catch (err) {
      pushToast('Error', err.message, 'error')
    } finally {
      setBusyId(null)
    }
  }

  const verifyHarvest = async (id, decision) => {
    setBusyId(`hrv-${id}`)
    try {
      await api.post(`/admin/harvests/${id}/verify`, { decision })
      pushToast('Harvest Processed', `Harvest ${decision}. Customer notified to pick delivery/buyback/listing.`)
      await loadQueue()
    } catch (err) {
      pushToast('Error', err.message, 'error')
    } finally {
      setBusyId(null)
    }
  }

  const verifyPayment = async (id, decision) => {
    setBusyId(`pay-${id}`)
    try {
      await api.post(`/admin/payments/${id}/verify`, { decision })
      pushToast('Payment Processed', decision === 'verified' ? 'Customer wallet credited atomically.' : 'Payment rejected.')
      await loadQueue()
    } catch (err) {
      pushToast('Error', err.message, 'error')
    } finally {
      setBusyId(null)
    }
  }

  if (!queue) return <div className="p-12 text-center text-stone-500">Loading verification queue...</div>

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-forest-950">
          Verification & Approval Console
        </h1>
        <p className="text-sm text-stone-600 mt-1">
          Every approval directly updates the real MySQL ledger, physical task schedule, or customer&apos;s synchronized 2D virtual farm.
        </p>
      </div>

      {/* 1. Pending Task Evidence */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-bold text-forest-950 flex items-center gap-2">
          <Camera className="w-5 h-5 text-forest-700" /> Farmer Evidence Awaiting Verification ({queue.pendingTasks.length})
        </h2>
        {queue.pendingTasks.length === 0 ? (
          <div className="p-6 rounded-2xl bg-white border border-stone-200 text-sm text-stone-500">All farmer task submissions are verified!</div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {queue.pendingTasks.map((t) => (
              <div key={t.id} className="bg-white rounded-2xl border border-stone-200 p-5 space-y-3">
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-forest-900 text-white">
                      {t.cycle_code} · Stage {t.stage_order}
                    </span>
                    <h3 className="font-display font-bold text-base text-forest-950 mt-1.5">{t.title}</h3>
                    <div className="text-xs text-stone-500">
                      Farmer: <strong>{t.farmer_name}</strong> · Plot {t.plot_code} ({t.farm_name})
                    </div>
                  </div>
                </div>
                <p className="text-sm text-stone-700 bg-[#f6f5ef] p-3 rounded-xl">{t.evidence_description || 'Completed field task'}</p>
                {t.input_quantity && <div className="text-xs text-forest-800">Inputs: {t.input_quantity}</div>}
                {t.media_urls?.length > 0 && (
                  <div className="flex gap-2 overflow-x-auto">
                    {t.media_urls.map((u, idx) => (
                      <img key={idx} src={u} alt="Farmer proof" className="h-28 w-40 object-cover rounded-xl border border-stone-200" />
                    ))}
                  </div>
                )}
                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    disabled={busyId === `task-${t.id}`}
                    onClick={() => verifyTask(t.id, 'approved')}
                    className="flex-1 py-2 rounded-xl bg-forest-700 hover:bg-forest-800 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" /> Approve & Sync Virtual Farm
                  </button>
                  <button
                    type="button"
                    disabled={busyId === `task-${t.id}`}
                    onClick={() => verifyTask(t.id, 'rejected')}
                    className="px-4 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <XCircle className="w-4 h-4" /> Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 2. Pending Manual Payments */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-bold text-forest-950 flex items-center gap-2">
          <Wallet className="w-5 h-5 text-forest-700" /> Manual bKash / Nagad Deposits ({queue.pendingPayments.length})
        </h2>
        {queue.pendingPayments.length === 0 ? (
          <div className="p-6 rounded-2xl bg-white border border-stone-200 text-sm text-stone-500">No pending manual wallet deposits.</div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {queue.pendingPayments.map((p) => (
              <div key={p.id} className="bg-white rounded-2xl border border-stone-200 p-5 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold uppercase px-2.5 py-0.5 rounded-full bg-pink-100 text-pink-800">
                      {p.gateway}
                    </span>
                    <span className="font-display font-extrabold text-xl text-forest-800">
                      ৳{Number(p.amount_bdt).toLocaleString()}
                    </span>
                  </div>
                  <div className="text-sm font-bold text-stone-900 mt-2">{p.customer_name} ({p.customer_email})</div>
                  <div className="text-xs text-stone-600 mt-1">
                    TrxID: <strong className="font-mono">{p.external_tx_id}</strong> · Sender: {p.sender_account}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={busyId === `pay-${p.id}`}
                    onClick={() => verifyPayment(p.id, 'verified')}
                    className="flex-1 py-2 rounded-xl bg-forest-700 hover:bg-forest-800 text-white text-xs font-bold cursor-pointer"
                  >
                    Verify & Credit Wallet
                  </button>
                  <button
                    type="button"
                    disabled={busyId === `pay-${p.id}`}
                    onClick={() => verifyPayment(p.id, 'rejected')}
                    className="px-4 py-2 rounded-xl bg-red-50 text-red-700 text-xs font-bold cursor-pointer"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 3. Pending Farming Cycles */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-bold text-forest-950 flex items-center gap-2">
          <Sprout className="w-5 h-5 text-forest-700" /> New Farming Cycles Awaiting Approval ({queue.pendingCycles.length})
        </h2>
        {queue.pendingCycles.length === 0 ? (
          <div className="p-6 rounded-2xl bg-white border border-stone-200 text-sm text-stone-500">No new cycles waiting for approval.</div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {queue.pendingCycles.map((c) => (
              <div key={c.id} className="bg-white rounded-2xl border border-stone-200 p-5 flex items-center justify-between gap-4">
                <div>
                  <div className="font-bold text-forest-950">{c.cycle_code} · {c.crop_name}</div>
                  <div className="text-xs text-stone-500">
                    Customer: {c.customer_name} · Plot {c.plot_code} ({c.farm_name})
                  </div>
                </div>
                <button
                  type="button"
                  disabled={busyId === `cyc-${c.id}`}
                  onClick={() => approveCycle(c.id)}
                  className="px-4 py-2 rounded-xl bg-forest-700 hover:bg-forest-800 text-white text-xs font-bold cursor-pointer shrink-0"
                >
                  Approve & Generate Tasks
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 4. Pending Harvest Verifications */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-bold text-forest-950 flex items-center gap-2">
          <PackageCheck className="w-5 h-5 text-forest-700" /> Harvest Yields Awaiting Approval ({queue.pendingHarvests.length})
        </h2>
        {queue.pendingHarvests.length === 0 ? (
          <div className="p-6 rounded-2xl bg-white border border-stone-200 text-sm text-stone-500">No harvest records waiting for verification.</div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {queue.pendingHarvests.map((h) => (
              <div key={h.id} className="bg-white rounded-2xl border border-stone-200 p-5 space-y-3">
                <div className="font-bold text-forest-950">
                  {h.harvest_code}: {h.harvested_quantity_kg} kg {h.crop_name} (Grade {h.quality_grade})
                </div>
                <div className="text-xs text-stone-500">
                  Customer: {h.customer_name} · Farmer: {h.farmer_name} · {h.farm_name}
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => verifyHarvest(h.id, 'approved')} className="flex-1 py-2 rounded-xl bg-forest-700 text-white text-xs font-bold cursor-pointer">
                    Approve Harvest
                  </button>
                  <button type="button" onClick={() => verifyHarvest(h.id, 'rejected')} className="px-4 py-2 rounded-xl bg-red-50 text-red-700 text-xs font-bold cursor-pointer">
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
