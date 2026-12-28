import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export const MAX_QUANTITY = 5 // tyle samo sprawdza serwer

interface CartState {
  items: Record<string, number> // id produktu → sztuki
  order: string | null // zamówienie złożone z tego koszyka; po opłaceniu koszyk się czyści
  add: (id: string) => void
  setQuantity: (id: string, quantity: number) => void
  ordered: (number: string) => void
  paid: (number: string) => void
}

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      items: {},
      order: null,
      add: (id) =>
        set((s) => ({ items: { ...s.items, [id]: Math.min(MAX_QUANTITY, (s.items[id] ?? 0) + 1) } })),
      setQuantity: (id, quantity) =>
        set((s) => {
          const items = { ...s.items }
          if (quantity > 0) items[id] = Math.min(MAX_QUANTITY, quantity)
          else delete items[id]
          return { items }
        }),
      ordered: (number) => set({ order: number }),
      paid: (number) => set((s) => (s.order === number ? { items: {}, order: null } : s)),
    }),
    { name: 'lapbox-cart' }
  )
)

export const useCartCount = () => useCart((s) => Object.values(s.items).reduce((a, b) => a + b, 0))
