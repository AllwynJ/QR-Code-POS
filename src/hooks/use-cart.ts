'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { CartItem, MenuItem, OrderType, SelectedModifier } from '@/types'

interface CartState {
  items: CartItem[]
  tableId: string | null
  tableNumber: string | null
  restaurantId: string | null
  orderType: OrderType
  specialInstructions: string

  // Actions
  addItem: (menuItem: MenuItem, quantity: number, modifiers?: SelectedModifier[], instructions?: string) => void
  removeItem: (cartItemId: string) => void
  updateQuantity: (cartItemId: string, quantity: number) => void
  updateInstructions: (cartItemId: string, instructions: string) => void
  setOrderInstructions: (instructions: string) => void
  setTableInfo: (tableId: string, tableNumber: string) => void
  setRestaurantId: (restaurantId: string) => void
  setOrderType: (orderType: OrderType) => void
  clearCart: () => void
  
  // Computed (as functions since zustand doesn't support getters)
  getSubtotal: () => number
  getItemCount: () => number
}

// Generate a unique ID for a cart item based on menu item + selected modifiers
function generateCartItemId(menuItemId: string, modifiers: SelectedModifier[]): string {
  const modifierKey = modifiers
    .map((m) => `${m.modifierId}:${m.optionId}`)
    .sort()
    .join('|')
  return `${menuItemId}-${modifierKey || 'none'}`
}

// Calculate the unit price including modifiers
function calculateUnitPrice(basePrice: number, modifiers: SelectedModifier[]): number {
  const modifierTotal = modifiers.reduce((sum, m) => sum + m.priceAdjust, 0)
  return basePrice + modifierTotal
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      tableId: null,
      tableNumber: null,
      restaurantId: null,
      orderType: 'DINE_IN',
      specialInstructions: '',

      addItem: (menuItem, quantity, modifiers = [], instructions = '') => {
        const cartItemId = generateCartItemId(menuItem.id, modifiers)
        const unitPrice = calculateUnitPrice(Number(menuItem.price), modifiers)

        set((state) => {
          const existingIndex = state.items.findIndex((item) => item.id === cartItemId)

          if (existingIndex >= 0) {
            // Update existing item quantity
            const newItems = [...state.items]
            const existingItem = newItems[existingIndex]
            const newQuantity = existingItem.quantity + quantity
            newItems[existingIndex] = {
              ...existingItem,
              quantity: newQuantity,
              totalPrice: unitPrice * newQuantity,
              specialInstructions: instructions || existingItem.specialInstructions,
            }
            return { items: newItems }
          }

          // Add new item
          const newItem: CartItem = {
            id: cartItemId,
            menuItem,
            quantity,
            selectedModifiers: modifiers,
            specialInstructions: instructions,
            unitPrice,
            totalPrice: unitPrice * quantity,
          }
          return { items: [...state.items, newItem] }
        })
      },

      removeItem: (cartItemId) => {
        set((state) => ({
          items: state.items.filter((item) => item.id !== cartItemId),
        }))
      },

      updateQuantity: (cartItemId, quantity) => {
        if (quantity <= 0) {
          get().removeItem(cartItemId)
          return
        }

        set((state) => ({
          items: state.items.map((item) =>
            item.id === cartItemId
              ? { ...item, quantity, totalPrice: item.unitPrice * quantity }
              : item
          ),
        }))
      },

      updateInstructions: (cartItemId, instructions) => {
        set((state) => ({
          items: state.items.map((item) =>
            item.id === cartItemId ? { ...item, specialInstructions: instructions } : item
          ),
        }))
      },

      setOrderInstructions: (instructions) => {
        set({ specialInstructions: instructions })
      },

      setTableInfo: (tableId, tableNumber) => {
        set({ tableId, tableNumber })
      },

      setRestaurantId: (restaurantId) => {
        set({ restaurantId })
      },

      setOrderType: (orderType) => {
        set({ orderType })
      },

      clearCart: () => {
        set({
          items: [],
          specialInstructions: '',
        })
      },

      getSubtotal: () => {
        return get().items.reduce((sum, item) => sum + item.totalPrice, 0)
      },

      getItemCount: () => {
        return get().items.reduce((sum, item) => sum + item.quantity, 0)
      },
    }),
    {
      name: 'restaurant-cart',
      partialize: (state) => ({
        items: state.items,
        tableId: state.tableId,
        tableNumber: state.tableNumber,
        restaurantId: state.restaurantId,
        orderType: state.orderType,
        specialInstructions: state.specialInstructions,
      }),
    }
  )
)
