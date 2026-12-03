import { useCallback, useEffect, useState } from 'react'
import { Wallet, PlusCircle, ArrowDownLeft, ArrowUpRight, Clock, ShieldCheck } from 'lucide-react'
import { api } from '../services/api'
import { useAuth } from '../contexts/AuthContext'
import Modal from '../components/Modal'
import ResponsiveTable from '../components/ResponsiveTable'

export default function WalletPage() {
  const { refreshMe, pushToast } = useAuth()
  const [walletData, setWalletData] = useState(null)
  const [transactions, setTransactions] = useState([])
  const [depositOpen, setDepositOpen] = useState(false)
  const [form, setForm] = useState({
    amount_bdt: 5000,
    gateway: 'sslcommerz',
    external_tx_id: '',
    sender_account: '',
  })
  const [busy, setBusy] = useState(false)

  const loadData = useCallback(async () => {
    const [wRes, tRes] = await Promise.all([api.get('/wallet'), api.get('/wallet/transactions')])
    setWalletData(wRes)
    setTransactions(tRes.transactions || [])
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  const handleDeposit = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      const res = await api.post('/wallet/deposit', {
        ...form,
        amount_bdt: Number(form.amount_bdt),
      })
      if (res.payment.status === 'completed') {
        pushToast('Wallet Credited!', `৳${res.payment.amount_bdt} deposited instantly via SSLCommerz Sandbox.`)
      } else {
        pushToast('Deposit Submitted!', `৳${res.payment.amount_bdt} via ${form.gateway.toUpperCase()} is pending Admin verification.`)
      }
      setDepositOpen(false)
      setForm({ amount_bdt: 5000, gateway: 'sslcommerz', external_tx_id: '', sender_account: '' })
      await Promise.all([loadData(), refreshMe()])
    } catch (err) {
      pushToast('Deposit Failed', err.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  const w = walletData?.wallet || {}
  const cfg = walletData?.paymentConfig || {}

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-forest-950">
            Wallet & Financial Ledger
          </h1>
          <p className="text-sm text-stone-600 mt-1">
            Backend-validated BDT balances with idempotent bKash, Nagad, SSLCommerz, and Manual deposits.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setDepositOpen(true)}
          className="px-5 py-2.5 rounded-xl bg-forest-700 hover:bg-forest-800 text-white font-bold text-sm flex items-center gap-2 cursor-pointer"
        >
          <PlusCircle className="w-4 h-4" /> Add Money to Wallet
        </button>
      </div>

      {/* Balance Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-gradient-to-br from-forest-900 to-forest-700 text-white p-5 shadow">
          <div className="text-xs font-semibold uppercase text-forest-200 flex items-center gap-1.5">
            <Wallet className="w-4 h-4 text-harvest-400" /> Available Balance
          </div>
          <div className="font-display text-3xl font-extrabold mt-2">
            ৳{Number(w.available_balance_bdt || 0).toLocaleString()}
          </div>
          <div className="text-[11px] text-forest-200 mt-1">Ready for plots, cycles & orders</div>
        </div>

        <div className="rounded-2xl bg-white border border-amber-200 p-5">
          <div className="text-xs font-semibold uppercase text-amber-700 flex items-center gap-1.5">
            <Clock className="w-4 h-4" /> Pending Verification
          </div>
          <div className="font-display text-2xl font-bold text-amber-950 mt-2">
            ৳{Number(w.pending_balance_bdt || 0).toLocaleString()}
          </div>
          <div className="text-[11px] text-stone-500 mt-1">Manual bKash / Nagad awaiting Admin</div>
        </div>

        <div className="rounded-2xl bg-white border border-stone-200 p-5">
          <div className="text-xs font-semibold uppercase text-stone-500">Total Earned (Buyback + Sales)</div>
          <div className="font-display text-2xl font-bold text-forest-800 mt-2">
            ৳{Number(w.total_earned_bdt || 0).toLocaleString()}
          </div>
          <div className="text-[11px] text-stone-500 mt-1">Verified harvest payouts</div>
        </div>

        <div className="rounded-2xl bg-white border border-stone-200 p-5">
          <div className="text-xs font-semibold uppercase text-stone-500">Total Spent</div>
          <div className="font-display text-2xl font-bold text-stone-900 mt-2">
            ৳{Number(w.total_spent_bdt || 0).toLocaleString()}
          </div>
          <div className="text-[11px] text-stone-500 mt-1">Plots, cultivation & marketplace</div>
        </div>
      </div>

      {/* Transaction Ledger */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-forest-950">Auditable Transaction Ledger</h2>
          <span className="text-xs text-forest-700 font-semibold flex items-center gap-1">
            <ShieldCheck className="w-4 h-4" /> ACID MySQL Verified
          </span>
        </div>

        <ResponsiveTable
          caption="Wallet transaction ledger"
          rows={transactions}
          emptyMessage="No wallet transactions recorded yet."
          columns={[
            { key: 'reference_code', label: 'Reference' },
            {
              key: 'tx_type',
              label: 'Type',
              render: (r) => <span className="capitalize text-xs font-semibold">{r.tx_type.replace(/_/g, ' ')}</span>,
            },
            { key: 'description', label: 'Description' },
            {
              key: 'amount_bdt',
              label: 'Amount',
              render: (r) => (
                <span className={`font-bold inline-flex items-center gap-1 ${r.direction === 'credit' ? 'text-forest-700' : 'text-red-700'}`}>
                  {r.direction === 'credit' ? <ArrowDownLeft className="w-3.5 h-3.5" /> : <ArrowUpRight className="w-3.5 h-3.5" />}
                  {r.direction === 'credit' ? '+' : '-'}৳{Number(r.amount_bdt).toLocaleString()}
                </span>
              ),
            },
            {
              key: 'balance_after_bdt',
              label: 'Balance After',
              render: (r) => `৳${Number(r.balance_after_bdt).toLocaleString()}`,
            },
            {
              key: 'created_at',
              label: 'Date',
              render: (r) => new Date(r.created_at).toLocaleDateString(),
            },
          ]}
        />
      </div>

      {/* Deposit Modal */}
      <Modal open={depositOpen} onClose={() => setDepositOpen(false)} title="Add Money to AgroVerse Wallet">
        <form onSubmit={handleDeposit} className="space-y-4 text-sm">
          <div>
            <label className="block text-xs font-semibold mb-1">Select Payment Gateway</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { id: 'sslcommerz', label: 'SSLCommerz', note: 'Instant Sandbox' },
                { id: 'bkash', label: 'bKash', note: 'Manual Verify' },
                { id: 'nagad', label: 'Nagad', note: 'Manual Verify' },
                { id: 'manual', label: 'Bank / Cash', note: 'Manual Verify' },
              ].map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setForm({ ...form, gateway: g.id })}
                  className={`p-2.5 rounded-xl border text-center cursor-pointer transition ${
                    form.gateway === g.id ? 'border-forest-600 bg-forest-50 ring-2 ring-forest-500/20' : 'border-stone-200'
                  }`}
                >
                  <div className="font-bold text-xs text-forest-950">{g.label}</div>
                  <div className="text-[10px] text-stone-500">{g.note}</div>
                </button>
              ))}
            </div>
          </div>

          {form.gateway === 'bkash' && (
            <div className="p-3 rounded-xl bg-pink-50 border border-pink-200 text-xs text-pink-950">
              Send Money / Payment to AgroVerse bKash Merchant: <strong>{cfg.bkash_merchant_number || '01700-000888'}</strong>, then enter your TrxID below for Admin verification.
            </div>
          )}
          {form.gateway === 'nagad' && (
            <div className="p-3 rounded-xl bg-orange-50 border border-orange-200 text-xs text-orange-950">
              Send Money to AgroVerse Nagad Merchant: <strong>{cfg.nagad_merchant_number || '01800-000999'}</strong>, then enter your TrxID below for Admin verification.
            </div>
          )}
          {form.gateway === 'sslcommerz' && (
            <div className="p-3 rounded-xl bg-forest-50 border border-forest-200 text-xs text-forest-900">
              SSLCommerz Sandbox mode is enabled — deposits credit your available balance immediately with full ledger auditing.
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold mb-1">Amount (BDT ৳)</label>
            <input
              type="number"
              min="100"
              max="500000"
              required
              value={form.amount_bdt}
              onChange={(e) => setForm({ ...form, amount_bdt: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 font-bold"
            />
          </div>

          {form.gateway !== 'sslcommerz' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Transaction ID (TrxID)</label>
                <input
                  required
                  value={form.external_tx_id}
                  onChange={(e) => setForm({ ...form, external_tx_id: e.target.value })}
                  placeholder="e.g., BKS987654"
                  className="w-full px-3 py-2 rounded-xl border border-stone-300"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Sender Number / Account</label>
                <input
                  required
                  value={form.sender_account}
                  onChange={(e) => setForm({ ...form, sender_account: e.target.value })}
                  placeholder="01XXXXXXXXX"
                  className="w-full px-3 py-2 rounded-xl border border-stone-300"
                />
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setDepositOpen(false)} className="px-4 py-2 rounded-xl border border-stone-300 cursor-pointer">Cancel</button>
            <button type="submit" disabled={busy} className="px-5 py-2 rounded-xl bg-forest-700 hover:bg-forest-800 text-white font-bold cursor-pointer">
              {busy ? 'Submitting...' : 'Confirm Deposit'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
