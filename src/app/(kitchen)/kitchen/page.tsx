'use client'

import { useState, useEffect, useCallback } from 'react'
import { Clock, ChefHat, Check, Bell, Volume2, VolumeX, RefreshCw } from 'lucide-react'
import { Button, Card, Badge } from '@/components/ui'
import { cn, formatCurrency } from '@/lib/utils'
import { toast } from 'sonner'

interface OrderItem {
  id: string
  name: string
  quantity: number
  status: string
  selectedModifiers: Array<{ optionName: string }>
  specialInstructions?: string | null
}

interface Order {
  id: string
  orderNumber: number
  status: string
  orderType: string
  tableNumber?: string
  tableSection?: string
  createdAt: string
  items: OrderItem[]
}

export default function KitchenPage() {
  const [orders, setOrders] = useState<Order[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [soundEnabled, setSoundEnabled] = useState(true)
  const [lastOrderCount, setLastOrderCount] = useState(0)

  const fetchOrders = useCallback(async () => {
    try {
      const response = await fetch('/api/kitchen/orders')
      if (response.ok) {
        const data = await response.json()
        const newOrders = data.data || []
        
        // Play sound for new orders
        if (soundEnabled && newOrders.length > lastOrderCount && lastOrderCount > 0) {
          playNotificationSound()
        }
        
        setOrders(newOrders)
        setLastOrderCount(newOrders.length)
      }
    } catch (error) {
      console.error('Failed to fetch orders:', error)
    } finally {
      setIsLoading(false)
    }
  }, [soundEnabled, lastOrderCount])

  useEffect(() => {
    fetchOrders()
    
    // Poll for new orders every 5 seconds
    const interval = setInterval(fetchOrders, 5000)
    return () => clearInterval(interval)
  }, [fetchOrders])

  const playNotificationSound = () => {
    try {
      const audio = new Audio('/sounds/notification.mp3')
      audio.play().catch(() => {
        // Audio play failed, likely due to browser autoplay policy
      })
    } catch {
      // Audio not supported
    }
  }

  const updateOrderStatus = async (orderId: string, status: string) => {
    try {
      const response = await fetch(`/api/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      })

      if (!response.ok) throw new Error('Failed to update')

      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status } : o))
      )

      toast.success(`Order #${orders.find((o) => o.id === orderId)?.orderNumber} marked as ${status.toLowerCase()}`)
    } catch {
      toast.error('Failed to update order')
    }
  }

  const updateItemStatus = async (orderId: string, itemId: string, status: string) => {
    try {
      const response = await fetch(`/api/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ itemId, itemStatus: status }),
      })

      if (!response.ok) throw new Error('Failed to update')

      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? {
                ...o,
                items: o.items.map((i) =>
                  i.id === itemId ? { ...i, status } : i
                ),
              }
            : o
        )
      )
    } catch {
      toast.error('Failed to update item')
    }
  }

  const getTimeSince = (dateString: string) => {
    const diff = Date.now() - new Date(dateString).getTime()
    const mins = Math.floor(diff / 60000)
    if (mins < 1) return 'Just now'
    if (mins === 1) return '1 min ago'
    return `${mins} mins ago`
  }

  const getTimeColor = (dateString: string) => {
    const mins = Math.floor((Date.now() - new Date(dateString).getTime()) / 60000)
    if (mins < 5) return 'text-green-600'
    if (mins < 10) return 'text-yellow-600'
    return 'text-red-600'
  }

  // Group orders by status
  const pendingOrders = orders.filter((o) => o.status === 'CONFIRMED')
  const preparingOrders = orders.filter((o) => o.status === 'PREPARING')
  const readyOrders = orders.filter((o) => o.status === 'READY')

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <RefreshCw className="h-8 w-8 animate-spin text-white" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-gray-800 border-b border-gray-700 px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <ChefHat className="h-6 w-6 text-orange-400" />
            <h1 className="text-xl font-bold">Kitchen Display</h1>
          </div>
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSoundEnabled(!soundEnabled)}
              className="text-white hover:bg-gray-700"
            >
              {soundEnabled ? (
                <Volume2 className="h-5 w-5" />
              ) : (
                <VolumeX className="h-5 w-5 text-gray-500" />
              )}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => fetchOrders()}
              className="text-white hover:bg-gray-700"
            >
              <RefreshCw className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </header>

      {/* Main Grid */}
      <main className="p-4">
        <div className="grid grid-cols-3 gap-4 h-[calc(100vh-80px)]">
          {/* New Orders Column */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 px-2">
              <Bell className="h-5 w-5 text-blue-400" />
              <h2 className="font-semibold text-lg">New Orders</h2>
              <Badge variant="default" className="bg-blue-500">
                {pendingOrders.length}
              </Badge>
            </div>
            <div className="space-y-3 overflow-y-auto max-h-[calc(100vh-140px)]">
              {pendingOrders.map((order) => (
                <OrderCard
                  key={order.id}
                  order={order}
                  onStatusChange={(status) => updateOrderStatus(order.id, status)}
                  onItemStatusChange={(itemId, status) =>
                    updateItemStatus(order.id, itemId, status)
                  }
                  getTimeSince={getTimeSince}
                  getTimeColor={getTimeColor}
                />
              ))}
              {pendingOrders.length === 0 && (
                <p className="text-center text-gray-500 py-8">No new orders</p>
              )}
            </div>
          </div>

          {/* Preparing Column */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 px-2">
              <ChefHat className="h-5 w-5 text-orange-400" />
              <h2 className="font-semibold text-lg">Preparing</h2>
              <Badge variant="warning">{preparingOrders.length}</Badge>
            </div>
            <div className="space-y-3 overflow-y-auto max-h-[calc(100vh-140px)]">
              {preparingOrders.map((order) => (
                <OrderCard
                  key={order.id}
                  order={order}
                  onStatusChange={(status) => updateOrderStatus(order.id, status)}
                  onItemStatusChange={(itemId, status) =>
                    updateItemStatus(order.id, itemId, status)
                  }
                  getTimeSince={getTimeSince}
                  getTimeColor={getTimeColor}
                />
              ))}
              {preparingOrders.length === 0 && (
                <p className="text-center text-gray-500 py-8">Nothing cooking</p>
              )}
            </div>
          </div>

          {/* Ready Column */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 px-2">
              <Check className="h-5 w-5 text-green-400" />
              <h2 className="font-semibold text-lg">Ready</h2>
              <Badge variant="success">{readyOrders.length}</Badge>
            </div>
            <div className="space-y-3 overflow-y-auto max-h-[calc(100vh-140px)]">
              {readyOrders.map((order) => (
                <OrderCard
                  key={order.id}
                  order={order}
                  onStatusChange={(status) => updateOrderStatus(order.id, status)}
                  onItemStatusChange={(itemId, status) =>
                    updateItemStatus(order.id, itemId, status)
                  }
                  getTimeSince={getTimeSince}
                  getTimeColor={getTimeColor}
                />
              ))}
              {readyOrders.length === 0 && (
                <p className="text-center text-gray-500 py-8">No orders ready</p>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}

function OrderCard({
  order,
  onStatusChange,
  onItemStatusChange,
  getTimeSince,
  getTimeColor,
}: {
  order: Order
  onStatusChange: (status: string) => void
  onItemStatusChange: (itemId: string, status: string) => void
  getTimeSince: (date: string) => string
  getTimeColor: (date: string) => string
}) {
  const allItemsReady = order.items.every((item) => item.status === 'READY')

  return (
    <Card
      className={cn(
        'bg-gray-800 border-gray-700',
        order.status === 'CONFIRMED' && 'animate-order-pulse border-blue-500'
      )}
    >
      <div className="p-4">
        {/* Header */}
        <div className="flex items-start justify-between mb-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-2xl font-bold">#{order.orderNumber}</span>
              {order.orderType === 'TAKEAWAY' ? (
                <Badge variant="secondary">Takeaway</Badge>
              ) : (
                <Badge variant="outline" className="border-gray-600">
                  Table {order.tableNumber}
                </Badge>
              )}
            </div>
          </div>
          <div className={cn('flex items-center gap-1 text-sm', getTimeColor(order.createdAt))}>
            <Clock className="h-4 w-4" />
            {getTimeSince(order.createdAt)}
          </div>
        </div>

        {/* Items */}
        <div className="space-y-2 mb-4">
          {order.items.map((item) => (
            <div
              key={item.id}
              className={cn(
                'flex items-start justify-between p-2 rounded',
                item.status === 'READY'
                  ? 'bg-green-900/30'
                  : item.status === 'PREPARING'
                  ? 'bg-orange-900/30'
                  : 'bg-gray-700/50'
              )}
            >
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-lg">{item.quantity}x</span>
                  <span className="font-medium">{item.name}</span>
                </div>
                {item.selectedModifiers.length > 0 && (
                  <p className="text-sm text-gray-400 ml-7">
                    {item.selectedModifiers.map((m) => m.optionName).join(', ')}
                  </p>
                )}
                {item.specialInstructions && (
                  <p className="text-sm text-yellow-400 ml-7 mt-1">
                    Note: {item.specialInstructions}
                  </p>
                )}
              </div>
              <Button
                size="sm"
                variant={item.status === 'READY' ? 'success' : 'outline'}
                onClick={() =>
                  onItemStatusChange(
                    item.id,
                    item.status === 'READY' ? 'PREPARING' : 'READY'
                  )
                }
                className="shrink-0"
              >
                {item.status === 'READY' ? (
                  <Check className="h-4 w-4" />
                ) : (
                  'Done'
                )}
              </Button>
            </div>
          ))}
        </div>

        {/* Action Button */}
        <div className="flex gap-2">
          {order.status === 'CONFIRMED' && (
            <Button
              className="flex-1 bg-orange-500 hover:bg-orange-600"
              onClick={() => onStatusChange('PREPARING')}
            >
              <ChefHat className="mr-2 h-4 w-4" />
              Start Preparing
            </Button>
          )}
          {order.status === 'PREPARING' && (
            <Button
              className="flex-1 bg-green-500 hover:bg-green-600"
              onClick={() => onStatusChange('READY')}
              disabled={!allItemsReady}
            >
              <Check className="mr-2 h-4 w-4" />
              {allItemsReady ? 'Mark Ready' : 'Complete all items first'}
            </Button>
          )}
          {order.status === 'READY' && (
            <Button
              className="flex-1"
              variant="outline"
              onClick={() => onStatusChange('SERVED')}
            >
              <Check className="mr-2 h-4 w-4" />
              Mark Served
            </Button>
          )}
        </div>
      </div>
    </Card>
  )
}
