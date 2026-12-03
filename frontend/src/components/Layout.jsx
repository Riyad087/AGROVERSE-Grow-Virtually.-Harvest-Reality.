import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  Sprout, MapPin, Wheat, Gamepad2, PackageCheck, ShoppingBag, Wallet,
  ClipboardCheck, ShieldCheck, BarChart3, Settings, Bell, LogOut, Menu, X,
  User, Award, ShoppingCart, Stethoscope, CheckCheck,
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useCart } from '../contexts/CartContext'

export default function Layout() {
  const { user, wallet, gameProfile, unreadCount, notifications, toasts, dismissToast, logout, markNotificationRead, markAllRead } = useAuth()
  const { count: cartCount } = useCart()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const navigate = useNavigate()

  const role = user?.role

  const navItems =
    role === 'farmer'
      ? [
          { to: '/farmer', label: 'Field Dashboard', icon: ClipboardCheck },
          { to: '/farms', label: 'Farms & Plots', icon: MapPin },
          { to: '/crops', label: 'Crop Guide & AI Help', icon: Stethoscope },
          { to: '/harvests', label: 'Submit Harvests', icon: PackageCheck },
        ]
      : role === 'admin' || role === 'super_admin'
      ? [
          { to: '/admin', label: 'Analytics Overview', icon: BarChart3 },
          { to: '/admin/verifications', label: 'Verifications Queue', icon: ShieldCheck },
          { to: '/admin/operations', label: 'Farms, Plots & Cycles', icon: MapPin },
          { to: '/crops', label: 'Crop Catalog', icon: Wheat },
          { to: '/marketplace', label: 'Marketplace & Orders', icon: ShoppingBag },
          ...(role === 'super_admin'
            ? [{ to: '/admin/settings', label: 'System & Audit Logs', icon: Settings }]
            : [{ to: '/admin/settings', label: 'Audit Logs & Reports', icon: Settings }]),
        ]
      : [
          { to: '/dashboard', label: 'My Farm Hub', icon: Sprout },
          { to: '/virtual-farm', label: 'Virtual Farm (2D)', icon: Gamepad2 },
          { to: '/farms', label: 'Farms & Plots', icon: MapPin },
          { to: '/crops', label: 'Crop Catalog', icon: Wheat },
          { to: '/harvests', label: 'Harvests & Delivery', icon: PackageCheck },
          { to: '/marketplace', label: 'Marketplace', icon: ShoppingBag },
          { to: '/wallet', label: 'Wallet & Payments', icon: Wallet },
        ]

  const handleLogout = async () => {
    await logout()
    navigate('/')
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#f6f5ef]">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-forest-950/50 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-68 bg-forest-950 text-forest-50 flex flex-col transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex items-center justify-between px-5 py-5 border-b border-forest-800/70">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-forest-500 to-harvest-400 flex items-center justify-center text-forest-950 shadow-lg">
              <Sprout className="w-5 h-5" />
            </div>
            <div>
              <div className="font-display font-bold text-lg leading-none tracking-tight text-white">
                AgroVerse
              </div>
              <div className="text-[10px] uppercase tracking-wider text-forest-200/80 mt-0.5">
                Grow Virtually · Harvest Reality
              </div>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 text-forest-200 hover:text-white"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* User Role Badge */}
        {user && (
          <div className="mx-4 mt-4 p-3 rounded-xl bg-forest-900/80 border border-forest-800">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-forest-700 flex items-center justify-center text-harvest-400 font-bold text-sm">
                {user.full_name?.slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-white truncate">{user.full_name}</div>
                <div className="text-xs text-harvest-400 font-medium">{user.role_display}</div>
              </div>
            </div>
            {gameProfile && role === 'customer' && (
              <div className="mt-2.5 pt-2.5 border-t border-forest-800 flex items-center justify-between text-xs text-forest-200">
                <span className="flex items-center gap-1">
                  <Award className="w-3.5 h-3.5 text-harvest-400" />
                  Lvl {gameProfile.level} · {gameProfile.level_title}
                </span>
                <span className="font-semibold text-harvest-400">{gameProfile.xp} XP</span>
              </div>
            )}
          </div>
        )}

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Main Navigation">
          {navItems.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/admin' || item.to === '/farmer' || item.to === '/dashboard'}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                    isActive
                      ? 'bg-forest-600 text-white shadow-sm'
                      : 'text-forest-100/80 hover:bg-forest-900 hover:text-white'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            )
          })}
        </nav>

        <div className="p-4 border-t border-forest-800/70 space-y-2">
          <Link
            to="/profile"
            onClick={() => setSidebarOpen(false)}
            className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-forest-100/80 hover:bg-forest-900 hover:text-white transition"
          >
            <User className="w-4 h-4" />
            <span>Profile & Account</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-red-300 hover:bg-red-950/50 hover:text-red-200 transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="sticky top-0 z-20 bg-white/90 backdrop-blur border-b border-stone-200 px-4 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-stone-600 hover:bg-stone-100"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-forest-100 text-forest-800">
              <span className="w-2 h-2 rounded-full bg-forest-500 animate-pulse" />
              Bangladesh Agro Network Live
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            {wallet && role === 'customer' && (
              <Link
                to="/wallet"
                className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-forest-50 border border-forest-200 text-forest-900 text-sm font-semibold hover:bg-forest-100 transition"
              >
                <Wallet className="w-4 h-4 text-forest-700" />
                <span>৳{Number(wallet.available_balance_bdt || 0).toLocaleString()}</span>
              </Link>
            )}

            <Link
              to="/marketplace"
              className="relative p-2 rounded-xl text-stone-600 hover:bg-stone-100 transition"
              aria-label="Marketplace Cart"
            >
              <ShoppingCart className="w-5 h-5" />
              {cartCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-5 h-5 px-1 rounded-full bg-harvest-500 text-forest-950 text-[11px] font-bold flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </Link>

            {/* Notification Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                className="relative p-2 rounded-xl text-stone-600 hover:bg-stone-100 transition cursor-pointer"
                aria-label="Notifications"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-5 h-5 px-1 rounded-full bg-red-600 text-white text-[11px] font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white shadow-xl border border-stone-200 z-50 overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-stone-100 bg-forest-50/70">
                    <span className="font-semibold text-sm text-forest-950">Live Notifications</span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllRead}
                        className="text-xs font-medium text-forest-700 hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCheck className="w-3.5 h-3.5" /> Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-stone-100">
                    {notifications.length === 0 ? (
                      <p className="p-6 text-center text-sm text-stone-400">No notifications yet.</p>
                    ) : (
                      notifications.slice(0, 12).map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            if (!n.is_read) markNotificationRead(n.id)
                            setNotifOpen(false)
                            if (n.link) navigate(n.link)
                          }}
                          className={`w-full text-left px-4 py-3 hover:bg-forest-50/50 transition cursor-pointer ${
                            n.is_read ? 'opacity-70' : 'bg-forest-50/30'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-sm font-semibold text-stone-900">{n.title}</span>
                            {!n.is_read && <span className="w-2 h-2 rounded-full bg-forest-600 mt-1.5 shrink-0" />}
                          </div>
                          <p className="text-xs text-stone-600 mt-0.5 line-clamp-2">{n.message}</p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Live Toast Stack */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="pointer-events-auto rounded-xl bg-forest-950 text-white p-4 shadow-xl border border-forest-700 flex items-start justify-between gap-3"
          >
            <div>
              <div className="text-sm font-semibold text-harvest-400">{t.title}</div>
              <div className="text-xs text-forest-100 mt-0.5">{t.message}</div>
            </div>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              className="text-forest-300 hover:text-white cursor-pointer"
              aria-label="Dismiss alert"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
