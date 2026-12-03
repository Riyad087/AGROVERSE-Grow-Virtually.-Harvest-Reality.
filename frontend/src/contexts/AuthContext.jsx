import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { io } from 'socket.io-client'
import { api, getToken, setToken } from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [wallet, setWallet] = useState(null)
  const [gameProfile, setGameProfile] = useState(null)
  const [unreadCount, setUnreadCount] = useState(0)
  const [notifications, setNotifications] = useState([])
  const [toasts, setToasts] = useState([])
  const [loading, setLoading] = useState(true)
  const [farmTick, setFarmTick] = useState(0)
  const socketRef = useRef(null)

  const pushToast = useCallback((title, message, type = 'success') => {
    const id = `${Date.now()}-${Math.random()}`
    setToasts((prev) => [...prev.slice(-3), { id, title, message, type }])
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 5000)
  }, [])

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const refreshMe = useCallback(async () => {
    const token = getToken()
    if (!token) {
      setUser(null)
      setWallet(null)
      setGameProfile(null)
      setLoading(false)
      return null
    }
    try {
      const data = await api.get('/auth/me')
      setUser(data.user)
      setWallet(data.wallet)
      setGameProfile(data.gameProfile)
      setUnreadCount(data.unreadNotifications || 0)
      const notifRes = await api.get('/notifications')
      setNotifications(notifRes.notifications || [])
      return data.user
    } catch {
      setToken(null)
      setUser(null)
      setWallet(null)
      setGameProfile(null)
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refreshMe()
  }, [refreshMe])

  // Real-time Socket.IO on Node server + clean polling fallback on shared hosting
  useEffect(() => {
    const token = getToken()
    if (!user || !token) {
      if (socketRef.current) {
        socketRef.current.disconnect()
        socketRef.current = null
      }
      return
    }

    const isLocalNode = ['localhost', '127.0.0.1'].includes(window.location.hostname)
    if (!isLocalNode) {
      const timer = setInterval(() => {
        api.get('/notifications').then((res) => {
          const list = res.notifications || []
          setNotifications(list)
          setUnreadCount(list.filter((n) => !n.is_read).length)
        }).catch(() => {})
      }, 25000)
      return () => clearInterval(timer)
    }

    const socket = io('/', { auth: { token }, transports: ['websocket', 'polling'] })
    socketRef.current = socket

    socket.on('notification', (notif) => {
      setNotifications((prev) => [notif, ...prev])
      setUnreadCount((c) => c + 1)
      pushToast(notif.title, notif.message, 'info')
    })

    socket.on('farm:updated', () => {
      setFarmTick((t) => t + 1)
      refreshMe()
    })

    return () => {
      socket.disconnect()
    }
  }, [user?.id, pushToast, refreshMe])

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password })
    setToken(res.token)
    await refreshMe()
    pushToast('Welcome back!', `Signed in as ${res.user.full_name}`, 'success')
    return res.user
  }

  const register = async (payload) => {
    const res = await api.post('/auth/register', payload)
    setToken(res.token)
    await refreshMe()
    pushToast('Account Created!', 'Welcome to AgroVerse — Grow Virtually. Harvest Reality.', 'success')
    return res.user
  }

  const logout = async () => {
    try {
      await api.post('/auth/logout')
    } catch {
      // ignore
    }
    setToken(null)
    setUser(null)
    setWallet(null)
    setGameProfile(null)
    setNotifications([])
    setUnreadCount(0)
  }

  const markNotificationRead = async (id) => {
    await api.put(`/notifications/${id}/read`)
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: 1 } : n)))
    setUnreadCount((c) => Math.max(0, c - 1))
  }

  const markAllRead = async () => {
    await api.put('/notifications/read-all')
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: 1 })))
    setUnreadCount(0)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        wallet,
        gameProfile,
        unreadCount,
        notifications,
        toasts,
        loading,
        farmTick,
        login,
        register,
        logout,
        refreshMe,
        pushToast,
        dismissToast,
        markNotificationRead,
        markAllRead,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
