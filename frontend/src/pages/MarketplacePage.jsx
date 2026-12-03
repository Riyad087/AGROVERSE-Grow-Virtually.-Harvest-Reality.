import { useCallback, useEffect, useState } from 'react'
import { Search, ShoppingCart, Star, ShieldCheck, Trash2, MapPin, CheckCircle2 } from 'lucide-react'
import { api } from '../services/api'
import { useAuth } from '../contexts/AuthContext'
import { useCart } from '../contexts/CartContext'
import Modal from '../components/Modal'
import ResponsiveTable from '../components/ResponsiveTable'

export default function MarketplacePage() {
  const { user, wallet, refreshMe, pushToast } = useAuth()
  const { items: cart, addItem, updateQty, removeItem, clearCart, subtotal, count } = useCart()
  const [listings, setListings] = useState([])
  const [orders, setOrders] = useState([])
  const [tab, setTab] = useState('browse')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [ownerType, setOwnerType] = useState('')
  const [cartOpen, setCartOpen] = useState(false)
  const [checkoutForm, setCheckoutForm] = useState({
    fulfillment_type: 'delivery',
    delivery_address: user?.address || '',
    payment_method: 'wallet',
  })
  const [busy, setBusy] = useState(false)

  const loadData = useCallback(async () => {
    const params = new URLSearchParams()
    if (search) params.set('search', search)
    if (category) params.set('category', category)
    if (ownerType) params.set('owner_type', ownerType)
    const lRes = await api.get(`/marketplace?${params.toString()}`)
    setListings(lRes.listings || [])
    if (user) {
      const oRes = await api.get('/orders')
      setOrders(oRes.orders || [])
    }
  }, [search, category, ownerType, user])

  useEffect(() => {
    loadData()
  }, [loadData])

  const handleCheckout = async (e) => {
    e.preventDefault()
    if (!user) {
      pushToast('Sign In Required', 'Please sign in to place a marketplace order.', 'error')
      return
    }
    setBusy(true)
    try {
      const res = await api.post('/orders', {
        items: cart.map((i) => ({ listing_id: i.listing_id, quantity_kg: i.quantity_kg })),
        ...checkoutForm,
      })
      clearCart()
      setCartOpen(false)
      pushToast('Order Placed!', `Order ${res.order.order_code} confirmed! Tracking: ${res.order.tracking_code}`)
      await Promise.all([loadData(), refreshMe()])
      setTab('orders')
    } catch (err) {
      pushToast('Checkout Failed', err.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  const updateOrderStatus = async (orderId, status) => {
    try {
      await api.put(`/admin/orders/${orderId}/status`, { status })
      pushToast('Order Updated', `Order status changed to ${status.replace(/_/g, ' ')}.`)
      loadData()
    } catch (err) {
      pushToast('Update Failed', err.message, 'error')
    }
  }

  const deliveryFee = checkoutForm.fulfillment_type === 'delivery' ? 80 : 0

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-forest-950">
            AgroVerse Fresh Marketplace
          </h1>
          <p className="text-sm text-stone-600 mt-1">
            Traceable farm-to-table produce from verified customer harvests and AgroVerse estates.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTab('browse')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold cursor-pointer ${
              tab === 'browse' ? 'bg-forest-700 text-white' : 'bg-white border border-stone-200 text-stone-700'
            }`}
          >
            Browse Produce
          </button>
          {user && (
            <button
              type="button"
              onClick={() => setTab('orders')}
              className={`px-4 py-2 rounded-xl text-sm font-semibold cursor-pointer ${
                tab === 'orders' ? 'bg-forest-700 text-white' : 'bg-white border border-stone-200 text-stone-700'
              }`}
            >
              {['admin', 'super_admin'].includes(user.role) ? 'All Orders' : 'My Orders'} ({orders.length})
            </button>
          )}
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="px-4 py-2 rounded-xl bg-harvest-400 hover:bg-harvest-500 text-forest-950 font-bold text-sm flex items-center gap-2 cursor-pointer"
          >
            <ShoppingCart className="w-4 h-4" /> Cart ({count})
          </button>
        </div>
      </div>

      {tab === 'browse' ? (
        <>
          <div className="flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-56">
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-3" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search fresh tomatoes, potatoes, rice, cucumbers..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-stone-200 text-sm"
              />
            </div>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="px-3.5 py-2.5 rounded-xl bg-white border border-stone-200 text-sm">
              <option value="">All Categories</option>
              {['Fruit Vegetable', 'Root & Tuber', 'Vine Vegetable', 'Leafy Green', 'Brassica', 'Spice Crop', 'Grain & Cereal'].map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <select value={ownerType} onChange={(e) => setOwnerType(e.target.value)} className="px-3.5 py-2.5 rounded-xl bg-white border border-stone-200 text-sm">
              <option value="">All Sellers</option>
              <option value="agroverse">AgroVerse Official Pool</option>
              <option value="customer">Customer Farm Harvests</option>
            </select>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {listings.map((item) => (
              <div key={item.id} className="bg-white rounded-2xl border border-stone-200 overflow-hidden flex flex-col">
                <div className="relative">
                  <img src={item.images?.[0]} alt={item.title} className="h-44 w-full object-cover" />
                  <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/95 text-forest-900 shadow">
                    Grade {item.quality_grade}
                  </span>
                  {item.is_agroverse_owned ? (
                    <span className="absolute top-3 right-3 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-forest-800 text-harvest-400 flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3" /> AgroVerse Direct
                    </span>
                  ) : (
                    <span className="absolute top-3 right-3 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-900">
                      Customer Harvest
                    </span>
                  )}
                </div>

                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-center justify-between text-xs text-stone-500">
                    <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-forest-600" /> {item.pickup_location}</span>
                    <span className="flex items-center gap-1 font-semibold text-amber-600">
                      <Star className="w-3.5 h-3.5 fill-amber-400" /> {item.avg_rating} ({item.review_count})
                    </span>
                  </div>
                  <h2 className="font-display font-bold text-lg text-forest-950 mt-1.5">{item.title}</h2>
                  <p className="text-xs text-stone-600 mt-1 line-clamp-2 flex-1">{item.description}</p>
                  <div className="text-xs text-stone-500 mt-2">
                    Seller: <strong className="text-stone-800">{item.seller_name}</strong> · Verified Stock: <strong className="text-forest-800">{item.available_quantity_kg} kg</strong>
                  </div>

                  <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between">
                    <div>
                      <span className="font-display font-extrabold text-xl text-forest-800">৳{item.price_per_kg}</span>
                      <span className="text-xs text-stone-500"> / kg</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        addItem(item, Math.min(2, Number(item.available_quantity_kg)))
                        pushToast('Added to Cart', `${item.crop_name} added to your marketplace cart.`)
                      }}
                      className="px-4 py-2 rounded-xl bg-forest-700 hover:bg-forest-800 text-white text-xs font-bold cursor-pointer"
                    >
                      Add to Cart
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      ) : (
        <ResponsiveTable
          caption="Marketplace orders"
          rows={orders}
          emptyMessage="No marketplace orders placed yet."
          columns={[
            { key: 'order_code', label: 'Order Code' },
            { key: 'buyer_name', label: 'Buyer' },
            {
              key: 'items',
              label: 'Items',
              render: (r) => (r.items || []).map((it) => `${it.quantity_kg}kg ${it.crop_name}`).join(', '),
            },
            { key: 'total_amount_bdt', label: 'Total', render: (r) => <strong>৳{Number(r.total_amount_bdt).toLocaleString()}</strong> },
            { key: 'tracking_code', label: 'Tracking', render: (r) => r.tracking_code || '—' },
            {
              key: 'status',
              label: 'Status',
              render: (r) =>
                ['admin', 'super_admin'].includes(user?.role) ? (
                  <select
                    value={r.status}
                    onChange={(e) => updateOrderStatus(r.id, e.target.value)}
                    className="px-2 py-1 rounded-lg border border-stone-300 text-xs bg-white"
                  >
                    {['pending', 'confirmed', 'processing', 'ready_for_pickup', 'out_for_delivery', 'delivered', 'cancelled'].map((s) => (
                      <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
                    ))}
                  </select>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-forest-100 text-forest-800 capitalize">
                    {r.status.replace(/_/g, ' ')}
                  </span>
                ),
            },
          ]}
        />
      )}

      {/* Cart & Checkout Modal */}
      <Modal open={cartOpen} onClose={() => setCartOpen(false)} title="Shopping Cart & Checkout">
        {cart.length === 0 ? (
          <p className="text-center text-stone-500 py-6 text-sm">Your marketplace cart is empty.</p>
        ) : (
          <form onSubmit={handleCheckout} className="space-y-4 text-sm">
            <div className="space-y-2.5">
              {cart.map((it) => (
                <div key={it.listing_id} className="p-3 rounded-xl bg-stone-50 border border-stone-200 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-bold text-stone-900 truncate">{it.title}</div>
                    <div className="text-xs text-stone-500">৳{it.price_per_kg}/kg · Max {it.available_quantity_kg} kg</div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <input
                      type="number"
                      min="0.5"
                      step="0.5"
                      max={it.available_quantity_kg}
                      value={it.quantity_kg}
                      onChange={(e) => updateQty(it.listing_id, Number(e.target.value))}
                      className="w-16 px-2 py-1 rounded-lg border border-stone-300 text-center text-xs bg-white"
                    />
                    <span className="text-xs font-bold w-16 text-right">৳{(it.price_per_kg * it.quantity_kg).toFixed(0)}</span>
                    <button type="button" onClick={() => removeItem(it.listing_id)} className="text-red-500 hover:text-red-700 cursor-pointer" aria-label="Remove item">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Fulfillment</label>
                <select value={checkoutForm.fulfillment_type} onChange={(e) => setCheckoutForm({ ...checkoutForm, fulfillment_type: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-white">
                  <option value="delivery">Home Delivery (+৳80)</option>
                  <option value="farm_pickup">Farm Pickup (Free)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Payment Method</label>
                <select value={checkoutForm.payment_method} onChange={(e) => setCheckoutForm({ ...checkoutForm, payment_method: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-white">
                  <option value="wallet">AgroVerse Wallet (৳{Number(wallet?.available_balance_bdt || 0).toLocaleString()})</option>
                  <option value="bkash">bKash</option>
                  <option value="nagad">Nagad</option>
                  <option value="sslcommerz">SSLCommerz</option>
                </select>
              </div>
            </div>

            {checkoutForm.fulfillment_type === 'delivery' && (
              <div>
                <label className="block text-xs font-semibold mb-1">Delivery Address</label>
                <input required value={checkoutForm.delivery_address} onChange={(e) => setCheckoutForm({ ...checkoutForm, delivery_address: e.target.value })} placeholder="House, Road, Area, City" className="w-full px-3 py-2 rounded-xl border border-stone-300" />
              </div>
            )}

            <div className="p-4 rounded-xl bg-forest-50 border border-forest-200 space-y-1 text-xs">
              <div className="flex justify-between"><span>Produce Subtotal</span><strong>৳{subtotal.toFixed(2)}</strong></div>
              <div className="flex justify-between"><span>Delivery Fee</span><strong>৳{deliveryFee.toFixed(2)}</strong></div>
              <div className="flex justify-between pt-2 border-t border-forest-200 text-sm font-bold text-forest-950">
                <span>Total Payable</span><span>৳{(subtotal + deliveryFee).toFixed(2)}</span>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setCartOpen(false)} className="px-4 py-2 rounded-xl border border-stone-300 cursor-pointer">Close</button>
              <button type="submit" disabled={busy} className="px-5 py-2 rounded-xl bg-forest-700 hover:bg-forest-800 text-white font-bold flex items-center gap-1.5 cursor-pointer">
                <CheckCircle2 className="w-4 h-4" /> {busy ? 'Processing...' : 'Confirm Order'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  )
}
