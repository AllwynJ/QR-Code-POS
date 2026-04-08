import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

interface Props {
  params: { orderId: string }
}

// Get single order
export async function GET(request: NextRequest, { params }: Props) {
  try {
    const order = await prisma.order.findUnique({
      where: { id: params.orderId },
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

    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 })
    }

    // Transform for frontend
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
        selectedModifiers: item.selectedModifiers,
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

    return NextResponse.json({ success: true, data: orderData })
  } catch (error) {
    console.error('Failed to fetch order:', error)
    return NextResponse.json({ error: 'Failed to fetch order' }, { status: 500 })
  }
}

// Update order status (for kitchen/admin)
export async function PATCH(request: NextRequest, { params }: Props) {
  try {
    const body = await request.json()
    const { status, note, itemId, itemStatus } = body

    // Update specific item status
    if (itemId && itemStatus) {
      await prisma.orderItem.update({
        where: { id: itemId },
        data: { status: itemStatus },
      })

      // Check if all items are ready
      const order = await prisma.order.findUnique({
        where: { id: params.orderId },
        include: { items: true },
      })

      if (order) {
        const allReady = order.items.every((item) => item.status === 'READY')
        if (allReady && order.status === 'PREPARING') {
          await prisma.order.update({
            where: { id: params.orderId },
            data: { status: 'READY' },
          })

          await prisma.orderStatusHistory.create({
            data: {
              orderId: params.orderId,
              status: 'READY',
              note: 'All items ready',
              changedBy: 'system',
            },
          })
        }
      }

      return NextResponse.json({ success: true })
    }

    // Update order status
    if (status) {
      const order = await prisma.order.update({
        where: { id: params.orderId },
        data: {
          status,
          ...(status === 'PREPARING' && {
            estimatedReadyAt: new Date(Date.now() + 15 * 60 * 1000), // 15 mins from now
          }),
          ...(status === 'COMPLETED' && {
            completedAt: new Date(),
          }),
        },
      })

      await prisma.orderStatusHistory.create({
        data: {
          orderId: params.orderId,
          status,
          note: note || null,
          changedBy: 'staff', // TODO: Get from auth
        },
      })

      // If marking as preparing, update all items
      if (status === 'PREPARING') {
        await prisma.orderItem.updateMany({
          where: { orderId: params.orderId, status: 'PENDING' },
          data: { status: 'PREPARING' },
        })
      }

      return NextResponse.json({ success: true, data: order })
    }

    return NextResponse.json({ error: 'No update provided' }, { status: 400 })
  } catch (error) {
    console.error('Failed to update order:', error)
    return NextResponse.json({ error: 'Failed to update order' }, { status: 500 })
  }
}
