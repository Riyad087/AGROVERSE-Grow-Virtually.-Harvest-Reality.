import { createContext, useContext, useEffect, useState } from 'react'

const CartContext = createContext(null)
const CART_KEY = 'agroverse_cart'

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(CART_KEY) || '[]')
    } catch {
      return []
    }
  })

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(items))
  }, [items])

  const addItem = (listing, quantityKg = 1) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.listing_id === listing.id)
      const maxAvail = Number(listing.available_quantity_kg)
      if (existing) {
        return prev.map((i) =>
          i.listing_id === listing.id
            ? { ...i, quantity_kg: Math.min(maxAvail, Number((i.quantity_kg + quantityKg).toFixed(2))) }
            : i
        )
      }
      return [
        ...prev,
        {
          listing_id: listing.id,
          title: listing.title,
          crop_name: listing.crop_name,
          price_per_kg: Number(listing.price_per_kg),
          available_quantity_kg: maxAvail,
          image: listing.images?.[0] || '',
          pickup_location: listing.pickup_location,
          quantity_kg: Math.min(maxAvail, quantityKg),
        },
      ]
    })
  }

  const updateQty = (listingId, qty) => {
    if (qty <= 0) {
      setItems((prev) => prev.filter((i) => i.listing_id !== listingId))
      return
    }
    setItems((prev) =>
      prev.map((i) =>
        i.listing_id === listingId
          ? { ...i, quantity_kg: Math.min(i.available_quantity_kg, Number(qty)) }
          : i
      )
    )
  }

  const removeItem = (listingId) => {
    setItems((prev) => prev.filter((i) => i.listing_id !== listingId))
  }

  const clearCart = () => setItems([])

  const subtotal = items.reduce((sum, i) => sum + i.price_per_kg * i.quantity_kg, 0)
  const count = items.length

  return (
    <CartContext.Provider value={{ items, addItem, updateQty, removeItem, clearCart, subtotal, count }}>
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  return useContext(CartContext)
}
