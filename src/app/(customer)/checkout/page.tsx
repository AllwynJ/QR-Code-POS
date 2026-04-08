'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, CreditCard, Loader2, Check, Store, ShoppingBag } from 'lucide-react'
import { Button, Card, CardContent, Input, Label } from '@/components/ui'
import { useCartStore } from '@/hooks/use-cart'
import { formatCurrency, cn } from '@/lib/utils'
import { toast } from 'sonner'
import { useTranslations } from 'next-intl'

export default function CheckoutPage() {
  const router = useRouter()
  const t = useTranslations()
  const {
    items,
    tableId,
    tableNumber,
    restaurantId,
    orderType,
    specialInstructions,
    setOrderType,
    getSubtotal,
    clearCart,
  } = useCartStore()

  const [isLoading, setIsLoading] = useState(false)
  const [customerInfo, setCustomerInfo] = useState({
    name: '',
    phone: '',
    email: '',
  })

  // Redirect if cart is empty
  useEffect(() => {
    if (items.length === 0) {
      router.push('/')
    }
  }, [items.length, router])

  // Restaurant info (would be fetched in real app)
  const restaurant = {
    currency: 'USD',
    taxRate: 0.08,
    estimatedPrepTime: 15,
  }

  const subtotal = getSubtotal()
  const tax = subtotal * restaurant.taxRate
  const total = subtotal + tax

  const handleSubmitOrder = async () => {
    // Validate takeaway customer info
    if (orderType === 'TAKEAWAY' && (!customerInfo.name || !customerInfo.phone)) {
      toast.error('Please enter your name and phone number for takeaway orders')
      return
    }

    setIsLoading(true)

    try {
      // Create order in the database
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          restaurantId,
          tableId: orderType === 'DINE_IN' ? tableId : null,
          orderType,
          items: items.map((item) => ({
            menuItemId: item.menuItem.id,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            selectedModifiers: item.selectedModifiers,
            specialInstructions: item.specialInstructions,
          })),
          customerName: orderType === 'TAKEAWAY' ? customerInfo.name : null,
          customerPhone: orderType === 'TAKEAWAY' ? customerInfo.phone : null,
          customerEmail: customerInfo.email || null,
          specialInstructions,
          subtotal,
          taxAmount: tax,
          total,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to create order')
      }

      // Redirect to Stripe checkout
      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl
      } else {
        if (data.paymentBypassed) {
          toast.success('Payment bypassed in debug mode. Order confirmed.')
        }

        // If no payment required (debug bypass or pay at counter)
        clearCart()
        router.push(`/order-status/${data.orderId}`)
      }
    } catch (error) {
      console.error('Checkout error:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to process order')
    } finally {
      setIsLoading(false)
    }
  }

  if (items.length === 0) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-32">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white shadow-sm">
        <div className="flex items-center gap-3 px-4 py-3">
          <button
            onClick={() => router.back()}
            className="rounded-full p-2 hover:bg-gray-100"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <h1 className="text-lg font-semibold">{t('checkout.title')}</h1>
        </div>
      </header>

      <main className="px-4 py-4 space-y-4">
        {/* Order Type Selection */}
        <Card>
          <CardContent className="p-4">
            <h2 className="font-medium text-gray-900 mb-3">{t('checkout.orderType')}</h2>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => setOrderType('DINE_IN')}
                className={cn(
                  'flex flex-col items-center gap-2 rounded-lg border-2 p-4 transition-colors',
                  orderType === 'DINE_IN'
                    ? 'border-primary bg-primary/5'
                    : 'border-gray-200 hover:border-gray-300'
                )}
              >
                <Store className={cn('h-6 w-6', orderType === 'DINE_IN' ? 'text-primary' : 'text-gray-400')} />
                <span className={cn('font-medium', orderType === 'DINE_IN' ? 'text-primary' : 'text-gray-600')}>
                  {t('checkout.dineIn')}
                </span>
                {orderType === 'DINE_IN' && tableNumber && (
                  <span className="text-xs text-gray-500">{t('checkout.table', { number: tableNumber })}</span>
                )}
              </button>

              <button
                onClick={() => setOrderType('TAKEAWAY')}
                className={cn(
                  'flex flex-col items-center gap-2 rounded-lg border-2 p-4 transition-colors',
                  orderType === 'TAKEAWAY'
                    ? 'border-primary bg-primary/5'
                    : 'border-gray-200 hover:border-gray-300'
                )}
              >
                <ShoppingBag className={cn('h-6 w-6', orderType === 'TAKEAWAY' ? 'text-primary' : 'text-gray-400')} />
                <span className={cn('font-medium', orderType === 'TAKEAWAY' ? 'text-primary' : 'text-gray-600')}>
                  {t('checkout.takeaway')}
                </span>
              </button>
            </div>
          </CardContent>
        </Card>

        {/* Customer Info (for takeaway) */}
        {orderType === 'TAKEAWAY' && (
          <Card>
            <CardContent className="p-4 space-y-4">
              <h2 className="font-medium text-gray-900">{t('checkout.yourDetails')}</h2>

              <div className="space-y-2">
                <Label htmlFor="name">{t('checkout.name')} *</Label>
                <Input
                  id="name"
                  placeholder={t('checkout.namePlaceholder')}
                  value={customerInfo.name}
                  onChange={(e) => setCustomerInfo((prev) => ({ ...prev, name: e.target.value }))}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">{t('checkout.phone')} *</Label>
                <Input
                  id="phone"
                  type="tel"
                  placeholder={t('checkout.phonePlaceholder')}
                  value={customerInfo.phone}
                  onChange={(e) => setCustomerInfo((prev) => ({ ...prev, phone: e.target.value }))}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">{t('checkout.email')}</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder={t('checkout.emailPlaceholder')}
                  value={customerInfo.email}
                  onChange={(e) => setCustomerInfo((prev) => ({ ...prev, email: e.target.value }))}
                />
              </div>
            </CardContent>
          </Card>
        )}

        {/* Order Summary */}
        <Card>
          <CardContent className="p-4">
            <h2 className="font-medium text-gray-900 mb-3">{t('checkout.orderSummary')}</h2>

            <div className="space-y-3">
              {items.map((item) => (
                <div key={item.id} className="flex justify-between text-sm">
                  <div>
                    <span className="font-medium">{item.quantity}x</span>{' '}
                    <span className="text-gray-700">{item.menuItem.name}</span>
                    {item.selectedModifiers.length > 0 && (
                      <p className="text-xs text-gray-500 ml-4">
                        {item.selectedModifiers.map((m) => m.optionName).join(', ')}
                      </p>
                    )}
                  </div>
                  <span className="text-gray-900">
                    {formatCurrency(item.totalPrice, restaurant.currency)}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-4 space-y-2 border-t pt-4 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">{t('cart.subtotal')}</span>
                <span>{formatCurrency(subtotal, restaurant.currency)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">{t('cart.tax')}</span>
                <span>{formatCurrency(tax, restaurant.currency)}</span>
              </div>
              <div className="flex justify-between text-base font-semibold">
                <span>{t('cart.total')}</span>
                <span className="text-primary">{formatCurrency(total, restaurant.currency)}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Special Instructions */}
        {specialInstructions && (
          <Card>
            <CardContent className="p-4">
              <h2 className="font-medium text-gray-900 mb-2">{t('cart.specialInstructions')}</h2>
              <p className="text-sm text-gray-600">{specialInstructions}</p>
            </CardContent>
          </Card>
        )}
      </main>

      {/* Fixed Footer */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-gray-600">{t('checkout.totalToPay')}</span>
          <span className="text-xl font-bold text-primary">
            {formatCurrency(total, restaurant.currency)}
          </span>
        </div>

        <Button
          onClick={handleSubmitOrder}
          disabled={isLoading}
          className="w-full h-12 text-base"
        >
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              {t('checkout.processing')}
            </>
          ) : (
            <>
              <CreditCard className="mr-2 h-5 w-5" />
              {t('checkout.payWithCard')}
            </>
          )}
        </Button>

        <p className="text-xs text-center text-gray-500">
          {t('checkout.securePayment')}
        </p>
      </div>
    </div>
  )
}
