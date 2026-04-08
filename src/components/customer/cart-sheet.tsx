'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { X, Plus, Minus, Trash2, ShoppingBag, ChevronRight } from 'lucide-react'
import { Button, Textarea } from '@/components/ui'
import { useCartStore } from '@/hooks/use-cart'
import { formatCurrency, cn } from '@/lib/utils'
import { useTranslations } from 'next-intl'

interface CartSheetProps {
  isOpen: boolean
  onClose: () => void
  restaurant: {
    id: string
    name: string
    currency: string
    taxRate: number
    estimatedPrepTime: number
  }
}

export function CartSheet({ isOpen, onClose, restaurant }: CartSheetProps) {
  const router = useRouter()
  const t = useTranslations()
  const {
    items,
    tableNumber,
    orderType,
    specialInstructions,
    setOrderInstructions,
    updateQuantity,
    removeItem,
    getSubtotal,
    clearCart,
  } = useCartStore()

  const subtotal = getSubtotal()
  const tax = subtotal * restaurant.taxRate
  const total = subtotal + tax

  const handleCheckout = () => {
    onClose()
    router.push('/checkout')
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />

      {/* Sheet */}
      <div className="absolute bottom-0 left-0 right-0 max-h-[85vh] overflow-hidden rounded-t-2xl bg-white animate-slide-in">
        {/* Header */}
        <div className="flex items-center justify-between border-b px-4 py-3">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-primary" />
            <h2 className="text-lg font-semibold">{t('cart.title')}</h2>
          </div>
          <button onClick={onClose} className="rounded-full p-2 hover:bg-gray-100">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Table info */}
        <div className="border-b bg-gray-50 px-4 py-2 text-sm text-gray-600">
          {t('restaurant.table', { number: tableNumber })} • {orderType === 'DINE_IN' ? t('checkout.dineIn') : t('checkout.takeaway')}
        </div>

        {/* Cart Items */}
        <div className="max-h-[40vh] overflow-y-auto px-4 py-3">
          {items.length === 0 ? (
            <div className="py-8 text-center text-gray-500">
              <ShoppingBag className="mx-auto h-12 w-12 text-gray-300" />
              <p className="mt-2">{t('cart.empty')}</p>
            </div>
          ) : (
            <div className="space-y-3">
              {items.map((item) => (
                <div key={item.id} className="flex gap-3 rounded-lg border p-3">
                  {/* Image */}
                  {item.menuItem.image && (
                    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-md">
                      <Image
                        src={item.menuItem.image}
                        alt={item.menuItem.name}
                        fill
                        className="object-cover"
                      />
                    </div>
                  )}

                  {/* Details */}
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium text-gray-900 truncate">
                      {item.menuItem.name}
                    </h3>

                    {/* Selected modifiers */}
                    {item.selectedModifiers.length > 0 && (
                      <p className="text-xs text-gray-500 truncate">
                        {item.selectedModifiers.map((m) => m.optionName).join(', ')}
                      </p>
                    )}

                    {/* Special instructions */}
                    {item.specialInstructions && (
                      <p className="text-xs text-gray-400 italic truncate">
                        Note: {item.specialInstructions}
                      </p>
                    )}

                    <div className="mt-2 flex items-center justify-between">
                      <span className="font-semibold text-primary">
                        {formatCurrency(item.totalPrice, restaurant.currency)}
                      </span>

                      {/* Quantity controls */}
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-7 w-7 p-0"
                          onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        >
                          {item.quantity === 1 ? (
                            <Trash2 className="h-3 w-3 text-red-500" />
                          ) : (
                            <Minus className="h-3 w-3" />
                          )}
                        </Button>
                        <span className="w-5 text-center text-sm font-medium">
                          {item.quantity}
                        </span>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-7 w-7 p-0"
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        >
                          <Plus className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {items.length > 0 && (
          <>
            {/* Special Instructions for Order */}
            <div className="border-t px-4 py-3">
              <label className="text-sm font-medium text-gray-700">
                {t('cart.specialInstructions')}
              </label>
              <Textarea
                placeholder={t('cart.specialInstructionsPlaceholder')}
                value={specialInstructions}
                onChange={(e) => setOrderInstructions(e.target.value)}
                rows={2}
                className="mt-1"
              />
            </div>

            {/* Order Summary */}
            <div className="border-t bg-gray-50 px-4 py-3">
              <div className="space-y-1 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">{t('cart.subtotal')}</span>
                  <span>{formatCurrency(subtotal, restaurant.currency)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">{t('cart.tax')} ({(restaurant.taxRate * 100).toFixed(0)}%)</span>
                  <span>{formatCurrency(tax, restaurant.currency)}</span>
                </div>
                <div className="flex justify-between text-base font-semibold pt-2 border-t">
                  <span>{t('cart.total')}</span>
                  <span>{formatCurrency(total, restaurant.currency)}</span>
                </div>
              </div>

              <p className="mt-2 text-xs text-gray-500">
                {t('menu.prepTime', { minutes: restaurant.estimatedPrepTime })}
              </p>
            </div>

            {/* Checkout Button */}
            <div className="border-t p-4">
              <Button onClick={handleCheckout} className="w-full h-12 text-base">
                {t('cart.proceedToCheckout')}
                <ChevronRight className="ml-2 h-5 w-5" />
              </Button>

              <button
                onClick={clearCart}
                className="mt-2 w-full text-center text-sm text-gray-500 hover:text-red-500"
              >
                {t('cart.clearCart')}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
