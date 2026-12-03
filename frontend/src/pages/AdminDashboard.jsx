import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid,
  BarChart, Bar, Legend,
} from 'recharts'
import {
  Users, MapPin, Sprout, ShieldCheck, Wallet, Download, PackageCheck, ShoppingBag,
} from 'lucide-react'
import { api, getToken } from '../services/api'
import ResponsiveTable from '../components/ResponsiveTable'

export default function AdminDashboard() {
  const [data, setData] = useState(null)

  useEffect(() => {
    api.get('/admin/dashboard').then(setData)
  }, [])

  const downloadCsv = async () => {
    const res = await fetch('/api/admin/reports?format=csv', {
      headers: { Authorization: `Bearer ${getToken()}` },
    })
    const blob = await res.blob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'agroverse-financial-report.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  if (!data) return <div className="p-12 text-center text-stone-500">Loading AgroVerse Analytics...</div>

  const o = data.overview

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-forest-950">
            Admin Command & Analytics
          </h1>
          <p className="text-sm text-stone-600 mt-1">
            Real-time visibility across farms, plots, active cycles, verifications, harvests, and revenue.
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            to="/admin/verifications"
            className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-sm font-bold flex items-center gap-2"
          >
            <ShieldCheck className="w-4 h-4" />
            Verifications ({Number(o.pending_verifications) + Number(o.pending_payments)})
          </Link>
          <button
            type="button"
            onClick={downloadCsv}
            className="px-4 py-2.5 rounded-xl bg-forest-700 hover:bg-forest-800 text-white text-sm font-bold flex items-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" /> Export CSV
          </button>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Revenue', val: `৳${Number(o.total_revenue_bdt).toLocaleString()}`, sub: `Expenses: ৳${Number(o.total_expenses_bdt).toLocaleString()}`, icon: Wallet },
          { label: 'Active Cycles', val: o.active_cycles, sub: `${o.harvest_ready_cycles} harvest-ready`, icon: Sprout },
          { label: 'Farms & Plots', val: `${o.available_plots} / ${o.total_plots} free`, sub: `${o.total_farms} physical farms`, icon: MapPin },
          { label: 'Users', val: `${o.total_customers} Customers`, sub: `${o.total_farmers} Field Farmers`, icon: Users },
          { label: 'Verified Harvested', val: `${Number(o.total_harvested_kg).toFixed(1)} kg`, sub: 'Approved produce', icon: PackageCheck },
          { label: 'Marketplace Orders', val: o.total_orders, sub: 'Completed & active', icon: ShoppingBag },
          { label: 'Pending Verifications', val: o.pending_verifications, sub: 'Cycles, tasks & harvests', icon: ShieldCheck },
          { label: 'Pending Payments', val: o.pending_payments, sub: 'Manual bKash / Nagad', icon: Wallet },
        ].map((k) => {
          const Icon = k.icon
          return (
            <div key={k.label} className="bg-white rounded-2xl p-4 border border-stone-200">
              <div className="flex items-center justify-between text-xs font-semibold text-stone-500">
                <span>{k.label}</span>
                <Icon className="w-4 h-4 text-forest-600" />
              </div>
              <div className="font-display text-xl sm:text-2xl font-bold text-forest-950 mt-2">{k.val}</div>
              <div className="text-xs text-stone-500 mt-0.5">{k.sub}</div>
            </div>
          )
        })}
      </div>

      {/* Charts Row */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-stone-200 p-5">
          <h2 className="font-display font-bold text-lg text-forest-950 mb-4">
            Monthly Revenue vs Farming Expenses (BDT)
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.charts.monthlyTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                <XAxis dataKey="month" fontSize={12} />
                <YAxis fontSize={12} />
                <Tooltip />
                <Legend />
                <Area type="monotone" dataKey="revenue" name="Revenue (৳)" stroke="#15803d" fill="#bbf7d0" strokeWidth={2} />
                <Area type="monotone" dataKey="expenses" name="Expenses (৳)" stroke="#d97706" fill="#fef3c7" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 p-5">
          <h2 className="font-display font-bold text-lg text-forest-950 mb-4">
            Farm Plot Utilization & Crop Demand
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.charts.farmUtilization}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                <XAxis dataKey="farm" fontSize={11} tickFormatter={(v) => v.split(' ')[0]} />
                <YAxis fontSize={12} />
                <Tooltip />
                <Legend />
                <Bar dataKey="used_plots" name="Occupied Plots" fill="#15803d" radius={[6, 6, 0, 0]} />
                <Bar dataKey="free_plots" name="Available Plots" fill="#eab308" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Farmer Performance Table */}
      <div className="space-y-3">
        <h2 className="font-display text-xl font-bold text-forest-950">Field Farmer Performance</h2>
        <ResponsiveTable
          caption="Field farmer task completion metrics"
          rows={data.charts.farmerPerformance}
          columns={[
            { key: 'farmer', label: 'Farmer Name' },
            { key: 'total_tasks', label: 'Assigned Tasks' },
            { key: 'completed_tasks', label: 'Verified Completed' },
            { key: 'awaiting_review', label: 'Pending Review' },
            {
              key: 'rate',
              label: 'Completion Rate',
              render: (r) => {
                const pct = r.total_tasks ? Math.round((r.completed_tasks / r.total_tasks) * 100) : 0
                return <span className="font-bold text-forest-700">{pct}%</span>
              },
            },
          ]}
        />
      </div>
    </div>
  )
}
