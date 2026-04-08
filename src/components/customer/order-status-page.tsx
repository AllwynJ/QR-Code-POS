'use client'

import { useEffect, useState } from 'react'
import { CheckCircle2, Clock, ChefHat, UtensilsCrossed, Package, XCircle, RefreshCw } from 'lucide-react'
import { Card, CardContent, Badge, Button } from '@/components/ui'
import { formatCurrency, cn } from '@/lib/utils'
import { useTranslations } from 'next-intl'

interface OrderStatusPageProps {
  order: {
    id: string
    orderNumber: number
    status: string
    orderType: string
    tableNumber?: string
    tableSection?: string
    subtotal: number
    taxAmount: number
    total: number
    paymentStatus: string
    estimatedReadyAt?: string
    createdAt: string
    items: Array<{
      id: string
      name: string
      quantity: number
      unitPrice: number
      totalPrice: number
      status: string
      selectedModifiers: Array<{
        modifierName: string
        optionName: string
        priceAdjust: number
      }>
      specialInstructions?: string | null
    }>
    statusHistory: Array<{
      status: string
      note?: string | null
      createdAt: string
    }>
    restaurant: {
      name: string
      currency: string
      estimatedPrepTime: number
    }
  }
}

const statusOrder = ['PENDING', 'CONFIRMED', 'PREPARING', 'READY', 'SERVED', 'COMPLETED']

export function OrderStatusPage({ order }: OrderStatusPageProps) {
  const t = useTranslations()
  const [currentOrder, setCurrentOrder] = useState(order)
  const [isRefreshing, setIsRefreshing] = useState(false)

  // Status configuration using translations
  const getStatusConfig = (status: string) => {
    const configs: Record<
      string,
      { icon: React.ElementType; color: string; bgColor: string; labelKey: string; descKey: string }
    > = {
      PENDING: {
        icon: Clock,
        color: 'text-yellow-600',
        bgColor: 'bg-yellow-100',
        labelKey: 'pending',
        descKey: 'pending',
      },
      CONFIRMED: {
        icon: CheckCircle2,
        color: 'text-blue-600',
        bgColor: 'bg-blue-100',
        labelKey: 'confirmed',
        descKey: 'confirmed',
      },
      PREPARING: {
        icon: ChefHat,
        color: 'text-orange-600',
        bgColor: 'bg-orange-100',
        labelKey: 'preparing',
        descKey: 'preparing',
      },
      READY: {
        icon: UtensilsCrossed,
        color: 'text-green-600',
        bgColor: 'bg-green-100',
        labelKey: 'ready',
        descKey: 'ready',
      },
      SERVED: {
        icon: CheckCircle2,
        color: 'text-green-600',
        bgColor: 'bg-green-100',
        labelKey: 'served',
        descKey: 'served',
      },
      COMPLETED: {
        icon: CheckCircle2,
        color: 'text-gray-600',
        bgColor: 'bg-gray-100',
        labelKey: 'completed',
        descKey: 'completed',
      },
      CANCELLED: {
        icon: XCircle,
        color: 'text-red-600',
        bgColor: 'bg-red-100',
        labelKey: 'cancelled',
        descKey: 'cancelled',
      },
    }
    return configs[status] || configs.PENDING
  }

  const statusConfig = getStatusConfig(currentOrder.status)
  const StatusIcon = statusConfig.icon

  // Auto-refresh order status every 10 seconds
  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const response = await fetch(`/api/orders/${currentOrder.id}`)
        if (response.ok) {
          const data = await response.json()
          if (data.data) {
            setCurrentOrder(data.data)
          }
        }
      } catch (error) {
        console.error('Failed to refresh order status:', error)
      }
    }, 10000)

    return () => clearInterval(interval)
  }, [currentOrder.id])

  const handleRefresh = async () => {
    setIsRefreshing(true)
    try {
      const response = await fetch(`/api/orders/${currentOrder.id}`)
      if (response.ok) {
        const data = await response.json()
        if (data.data) {
          setCurrentOrder(data.data)
        }
      }
    } catch (error) {
      console.error('Failed to refresh:', error)
    } finally {
      setIsRefreshing(false)
    }
  }

  const currentStatusIndex = statusOrder.indexOf(currentOrder.status)

  return (
    <div className="min-h-screen bg-gray-50 pb-8">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold text-gray-900">
                {t('order.title', { number: currentOrder.orderNumber })}
              </h1>
              <p className="text-sm text-gray-500">{currentOrder.restaurant.name}</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefresh}
              disabled={isRefreshing}
            >
              <RefreshCw className={cn('h-4 w-4', isRefreshing && 'animate-spin')} />
            </Button>
          </div>
        </div>
      </header>

      <main className="px-4 py-4 space-y-4">
        {/* Current Status */}
        <Card>
          <CardContent className="p-6">
            <div className="flex flex-col items-center text-center">
              <div className={cn('rounded-full p-4', statusConfig.bgColor)}>
                <StatusIcon className={cn('h-12 w-12', statusConfig.color)} />
              </div>
              <h2 className={cn('mt-4 text-2xl font-bold', statusConfig.color)}>
                {t(`order.status.${statusConfig.labelKey}`)}
              </h2>
              <p className="mt-1 text-gray-600">{t(`order.statusDescription.${statusConfig.descKey}`)}</p>

              {currentOrder.status === 'PREPARING' && currentOrder.estimatedReadyAt && (
                <p className="mt-2 text-sm text-gray-500">
                  {t('order.estimatedReady', { time: new Date(currentOrder.estimatedReadyAt).toLocaleTimeString() })}
                </p>
              )}

              {currentOrder.status === 'READY' && currentOrder.orderType === 'TAKEAWAY' && (
                <div className="mt-4 p-4 bg-green-50 rounded-lg border border-green-200">
                  <Package className="h-8 w-8 text-green-600 mx-auto" />
                  <p className="mt-2 font-medium text-green-800">
                    {t('order.pickupAtCounter')}
                  </p>
                </div>
              )}

              {currentOrder.status === 'READY' && currentOrder.orderType === 'DINE_IN' && (
                <div className="mt-4 p-4 bg-green-50 rounded-lg border border-green-200">
                  <p className="font-medium text-green-800">
                    {t('order.willBeServed', { table: currentOrder.tableNumber })}
                  </p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Progress Steps */}
        {currentOrder.status !== 'CANCELLED' && (
          <Card>
            <CardContent className="p-4">
              <div className="flex justify-between">
                {statusOrder.slice(0, 4).map((s, index) => {
                  const stepConfig = getStatusConfig(s)
                  const isCompleted = index <= currentStatusIndex
                  const isCurrent = index === currentStatusIndex
                  const StepIcon = stepConfig.icon

                  return (
                    <div key={s} className="flex flex-col items-center">
                      <div
                        className={cn(
                          'flex h-10 w-10 items-center justify-center rounded-full',
                          isCompleted ? stepConfig.bgColor : 'bg-gray-100',
                          isCurrent && 'ring-2 ring-offset-2 ring-primary'
                        )}
                      >
                        <StepIcon
                          className={cn(
                            'h-5 w-5',
                            isCompleted ? stepConfig.color : 'text-gray-400'
                          )}
                        />
                      </div>
                      <span
                        className={cn(
                          'mt-2 text-xs',
                          isCompleted ? 'text-gray-900' : 'text-gray-400'
                        )}
                      >
                        {t(`order.status.${stepConfig.labelKey}`)}
                      </span>
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Order Details */}
        <Card>
          <CardContent className="p-4">
            <h3 className="font-medium text-gray-900 mb-3">{t('order.orderDetails')}</h3>

            {currentOrder.orderType === 'DINE_IN' && currentOrder.tableNumber && (
              <div className="mb-3 flex items-center gap-2 text-sm text-gray-600">
                <Badge variant="secondary">
                  {t('restaurant.table', { number: currentOrder.tableNumber })} • {currentOrder.tableSection}
                </Badge>
              </div>
            )}

            {currentOrder.orderType === 'TAKEAWAY' && (
              <div className="mb-3">
                <Badge variant="secondary">{t('checkout.takeaway')}</Badge>
              </div>
            )}

            <div className="space-y-3">
              {currentOrder.items.map((item) => (
                <div key={item.id} className="flex justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{item.quantity}x</span>
                      <span className="text-gray-700">{item.name}</span>
                      {item.status === 'READY' && (
                        <Badge variant="success" className="text-xs">{t('order.status.ready')}</Badge>
                      )}
                      {item.status === 'PREPARING' && (
                        <Badge variant="warning" className="text-xs">{t('order.status.preparing')}</Badge>
                      )}
                    </div>
                    {item.selectedModifiers.length > 0 && (
                      <p className="text-xs text-gray-500 ml-6">
                        {item.selectedModifiers.map((m) => m.optionName).join(', ')}
                      </p>
                    )}
                    {item.specialInstructions && (
                      <p className="text-xs text-gray-400 italic ml-6">
                        Note: {item.specialInstructions}
                      </p>
                    )}
                  </div>
                  <span className="text-gray-900">
                    {formatCurrency(item.totalPrice, currentOrder.restaurant.currency)}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-4 space-y-1 border-t pt-4 text-sm">
              <div className="flex justify-between text-gray-600">
                <span>{t('cart.subtotal')}</span>
                <span>{formatCurrency(currentOrder.subtotal, currentOrder.restaurant.currency)}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>{t('cart.tax')}</span>
                <span>{formatCurrency(currentOrder.taxAmount, currentOrder.restaurant.currency)}</span>
              </div>
              <div className="flex justify-between font-semibold text-base pt-2 border-t">
                <span>{t('cart.total')}</span>
                <span>{formatCurrency(currentOrder.total, currentOrder.restaurant.currency)}</span>
              </div>
            </div>

            {currentOrder.paymentStatus === 'PAID' && (
              <div className="mt-3 flex items-center gap-2 text-sm text-green-600">
                <CheckCircle2 className="h-4 w-4" />
                {t('order.paymentConfirmed')}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Order Timeline */}
        <Card>
          <CardContent className="p-4">
            <h3 className="font-medium text-gray-900 mb-3">{t('order.orderTimeline')}</h3>
            <div className="space-y-3">
              {currentOrder.statusHistory.map((history, index) => {
                const historyConfig = getStatusConfig(history.status)
                return (
                  <div key={index} className="flex gap-3">
                    <div
                      className={cn(
                        'h-2 w-2 mt-2 rounded-full shrink-0',
                        historyConfig?.bgColor || 'bg-gray-200'
                      )}
                    />
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        {t(`order.status.${historyConfig?.labelKey || 'pending'}`)}
                      </p>
                      {history.note && (
                        <p className="text-xs text-gray-500">{history.note}</p>
                      )}
                      <p className="text-xs text-gray-400">
                        {new Date(history.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
