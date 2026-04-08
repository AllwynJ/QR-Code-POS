import { prisma } from '@/lib/prisma'
import { notFound } from 'next/navigation'
import { OrderStatusPage } from '@/components/customer/order-status-page'

interface Props {
  params: { orderId: string }
  searchParams: { session_id?: string }
}

async function getOrder(orderId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      items: {
        include: {
          menuItem: true,
        },
      },
      table: true,
      restaurant: true,
      statusHistory: {
        orderBy: { createdAt: 'desc' },
      },
    },
  })

  return order
}

export default async function OrderStatusPageWrapper({ params, searchParams }: Props) {
  const order = await getOrder(params.orderId)

  if (!order) {
    notFound()
  }

  // Transform the order data
  const orderData = {
    id: order.id,
    orderNumber: order.orderNumber,
    status: order.status,
    orderType: order.orderType,
    tableNumber: order.table?.number,
    tableSection: order.table?.section,
    subtotal: Number(order.subtotal),
    taxAmount: Number(order.taxAmount),
    total: Number(order.total),
    paymentStatus: order.paymentStatus,
    estimatedReadyAt: order.estimatedReadyAt?.toISOString(),
    createdAt: order.createdAt.toISOString(),
    items: order.items.map((item) => ({
      id: item.id,
      name: item.menuItem.name,
      quantity: item.quantity,
      unitPrice: Number(item.unitPrice),
      totalPrice: Number(item.totalPrice),
      status: item.status,
      selectedModifiers: item.selectedModifiers as Array<{
        modifierName: string
        optionName: string
        priceAdjust: number
      }>,
      specialInstructions: item.specialInstructions,
    })),
    statusHistory: order.statusHistory.map((h) => ({
      status: h.status,
      note: h.note,
      createdAt: h.createdAt.toISOString(),
    })),
    restaurant: {
      name: order.restaurant.name,
      currency: order.restaurant.currency,
      estimatedPrepTime: order.restaurant.estimatedPrepTime,
    },
  }

  return <OrderStatusPage order={orderData} />
}

export async function generateMetadata({ params }: Props) {
  const order = await getOrder(params.orderId)

  if (!order) {
    return { title: 'Order Not Found' }
  }

  return {
    title: `Order #${order.orderNumber} - ${order.restaurant.name}`,
  }
}
