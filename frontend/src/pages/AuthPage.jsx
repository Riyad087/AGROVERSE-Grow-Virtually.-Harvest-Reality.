import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Sprout, ArrowRight, ShieldCheck, Tractor, User, Crown } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'

const DEMO_ACCOUNTS = [
  { label: 'Customer (Tanvir)', role: 'Customer', email: 'tanvir@agroverse.bd', password: 'Password123!', icon: User },
  { label: 'Field Farmer (Karim)', role: 'Farmer', email: 'karim.farmer@agroverse.bd', password: 'Password123!', icon: Tractor },
  { label: 'Farm Admin (Farhana)', role: 'Admin', email: 'admin@agroverse.bd', password: 'Password123!', icon: ShieldCheck },
  { label: 'Super Admin (Rafiqul)', role: 'Super Admin', email: 'superadmin@agroverse.bd', password: 'Password123!', icon: Crown },
]

export default function AuthPage() {
  const [params] = useSearchParams()
  const [mode, setMode] = useState(params.get('mode') === 'register' ? 'register' : 'login')
  const [form, setForm] = useState({
    full_name: '',
    email: 'tanvir@agroverse.bd',
    password: 'Password123!',
    phone: '',
    address: '',
    division: 'Dhaka',
  })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const { login, register } = useAuth()
  const navigate = useNavigate()

  const redirectByRole = (role) => {
    if (role === 'farmer') navigate('/farmer')
    else if (role === 'admin' || role === 'super_admin') navigate('/admin')
    else navigate('/dashboard')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const user =
        mode === 'login'
          ? await login(form.email, form.password)
          : await register(form)
      redirectByRole(user.role)
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  const quickLogin = async (acc) => {
    setError('')
    setSubmitting(true)
    try {
      const user = await login(acc.email, acc.password)
      redirectByRole(user.role)
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#f6f5ef] grid lg:grid-cols-2">
      <div className="hidden lg:flex flex-col justify-between p-12 bg-gradient-to-br from-forest-950 via-forest-900 to-forest-800 text-white">
        <Link to="/" className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-harvest-400 text-forest-950 flex items-center justify-center">
            <Sprout className="w-6 h-6" />
          </div>
          <div>
            <div className="font-display font-bold text-2xl leading-none">AgroVerse</div>
            <div className="text-xs text-forest-200 mt-1">Grow Virtually. Harvest Reality.</div>
          </div>
        </Link>

        <div>
          <h2 className="font-display text-4xl font-bold leading-tight">
            One platform uniting Customers, Field Farmers, and Farm Administrators.
          </h2>
          <p className="mt-4 text-forest-100/90 text-base max-w-lg">
            Sign in with any role below to test real MySQL-backed plot reservations, Phaser 2D virtual farm sync, field evidence verification, harvest buyback, and marketplace trading.
          </p>
        </div>

        <div className="text-xs text-forest-300">
          Secured with JWT · bcryptjs · Zod Validation · MySQL Transactions
        </div>
      </div>

      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md bg-white rounded-3xl p-8 border border-stone-200 shadow-lg">
          <div className="flex items-center justify-between mb-6">
            <h1 className="font-display text-2xl font-bold text-forest-950">
              {mode === 'login' ? 'Sign in to AgroVerse' : 'Create Customer Account'}
            </h1>
            <Link to="/" className="text-xs font-semibold text-forest-700 hover:underline">Home</Link>
          </div>

          <div className="grid grid-cols-2 p-1 rounded-xl bg-stone-100 mb-6">
            <button
              type="button"
              onClick={() => { setMode('login'); setError('') }}
              className={`py-2 text-sm font-semibold rounded-lg transition cursor-pointer ${
                mode === 'login' ? 'bg-white text-forest-950 shadow-sm' : 'text-stone-500'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => { setMode('register'); setError(''); setForm((f) => ({ ...f, email: '', password: '' })) }}
              className={`py-2 text-sm font-semibold rounded-lg transition cursor-pointer ${
                mode === 'register' ? 'bg-white text-forest-950 shadow-sm' : 'text-stone-500'
              }`}
            >
              Register
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Full Name</label>
                <input
                  required
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  placeholder="e.g., Mahmudul Hasan"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:border-forest-600"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Email Address</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@agroverse.bd"
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:border-forest-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:border-forest-600"
              />
            </div>

            {mode === 'register' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">Phone</label>
                  <input
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="+8801..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:border-forest-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">Division</label>
                  <select
                    value={form.division}
                    onChange={(e) => setForm({ ...form, division: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm bg-white"
                  >
                    {['Dhaka', 'Rajshahi', 'Khulna', 'Chattogram', 'Sylhet', 'Rangpur', 'Barishal', 'Mymensingh'].map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-forest-700 hover:bg-forest-800 text-white font-semibold text-sm transition flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {mode === 'login' && (
            <div className="mt-6 pt-6 border-t border-stone-200">
              <div className="text-xs font-semibold uppercase tracking-wider text-stone-500 mb-3">
                Quick Role Login (Seeded Accounts)
              </div>
              <div className="grid grid-cols-2 gap-2">
                {DEMO_ACCOUNTS.map((acc) => {
                  const Icon = acc.icon
                  return (
                    <button
                      key={acc.email}
                      type="button"
                      disabled={submitting}
                      onClick={() => quickLogin(acc)}
                      className="flex items-center gap-2 p-2.5 rounded-xl border border-stone-200 hover:border-forest-500 hover:bg-forest-50/70 text-left transition cursor-pointer"
                    >
                      <Icon className="w-4 h-4 text-forest-700 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-stone-900 truncate">{acc.role}</div>
                        <div className="text-[11px] text-stone-500 truncate">{acc.label.split('(')[1]?.replace(')', '')}</div>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
