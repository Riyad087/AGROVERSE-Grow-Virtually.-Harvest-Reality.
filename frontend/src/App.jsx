import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { CartProvider } from './contexts/CartContext'
import Layout from './components/Layout'

const LandingPage = lazy(() => import('./pages/LandingPage'))
const AuthPage = lazy(() => import('./pages/AuthPage'))
const CustomerDashboard = lazy(() => import('./pages/CustomerDashboard'))
const VirtualFarmPage = lazy(() => import('./pages/VirtualFarmPage'))
const FarmsPlotsPage = lazy(() => import('./pages/FarmsPlotsPage'))
const CropsCatalogPage = lazy(() => import('./pages/CropsCatalogPage'))
const CycleMonitorPage = lazy(() => import('./pages/CycleMonitorPage'))
const HarvestsPage = lazy(() => import('./pages/HarvestsPage'))
const MarketplacePage = lazy(() => import('./pages/MarketplacePage'))
const WalletPage = lazy(() => import('./pages/WalletPage'))
const FarmerDashboard = lazy(() => import('./pages/FarmerDashboard'))
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'))
const AdminVerificationsPage = lazy(() => import('./pages/AdminVerificationsPage'))
const AdminOperationsPage = lazy(() => import('./pages/AdminOperationsPage'))
const AdminSettingsPage = lazy(() => import('./pages/AdminSettingsPage'))
const ProfilePage = lazy(() => import('./pages/ProfilePage'))

function PageFallback() {
  return <div className="min-h-[40vh] flex items-center justify-center text-sm text-stone-500">Loading AgroVerse...</div>
}

function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth()
  if (loading) return <PageFallback />
  if (!user) return <Navigate to="/auth" replace />
  if (roles && !roles.includes(user.role)) {
    if (user.role === 'farmer') return <Navigate to="/farmer" replace />
    if (user.role === 'admin' || user.role === 'super_admin') return <Navigate to="/admin" replace />
    return <Navigate to="/dashboard" replace />
  }
  return children
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <Suspense fallback={<PageFallback />}>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/auth" element={<AuthPage />} />

              <Route
                element={
                  <ProtectedRoute>
                    <Layout />
                  </ProtectedRoute>
                }
              >
                <Route path="/dashboard" element={<CustomerDashboard />} />
                <Route path="/virtual-farm" element={<VirtualFarmPage />} />
                <Route path="/farms" element={<FarmsPlotsPage />} />
                <Route path="/crops" element={<CropsCatalogPage />} />
                <Route path="/cycles/:id" element={<CycleMonitorPage />} />
                <Route path="/harvests" element={<HarvestsPage />} />
                <Route path="/marketplace" element={<MarketplacePage />} />
                <Route path="/wallet" element={<WalletPage />} />
                <Route path="/profile" element={<ProfilePage />} />

                <Route
                  path="/farmer"
                  element={
                    <ProtectedRoute roles={['farmer', 'admin', 'super_admin']}>
                      <FarmerDashboard />
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute roles={['admin', 'super_admin']}>
                      <AdminDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/verifications"
                  element={
                    <ProtectedRoute roles={['admin', 'super_admin']}>
                      <AdminVerificationsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/operations"
                  element={
                    <ProtectedRoute roles={['admin', 'super_admin']}>
                      <AdminOperationsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/settings"
                  element={
                    <ProtectedRoute roles={['admin', 'super_admin']}>
                      <AdminSettingsPage />
                    </ProtectedRoute>
                  }
                />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
