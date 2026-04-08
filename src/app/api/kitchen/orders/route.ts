import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    // Get orders that are confirmed, preparing, or ready (not completed/cancelled)
    const orders = await prisma.order.findMany({
      where: {
        status: {
          in: ['CONFIRMED', 'PREPARING', 'READY'],
        },
        paymentStatus: 'PAID',
      },
      orderBy: { createdAt: 'asc' },
      include: {
        table: true,
        items: {
          include: {
            menuItem: true,
          },
        },
      },
    })

    const formattedOrders = orders.map((order) => ({
      id: order.id,
      orderNumber: order.orderNumber,
      status: order.status,
      orderType: order.orderType,
      tableNumber: order.table?.number,
      tableSection: order.table?.section,
      createdAt: order.createdAt.toISOString(),
      items: order.items.map((item) => ({
        id: item.id,
        name: item.menuItem.name,
        quantity: item.quantity,
        status: item.status,
        selectedModifiers: item.selectedModifiers as Array<{ optionName: string }>,
        specialInstructions: item.specialInstructions,
      })),
    }))

    return NextResponse.json({ success: true, data: formattedOrders })
  } catch (error) {
    console.error('Failed to fetch kitchen orders:', error)
    return NextResponse.json({ error: 'Failed to fetch orders' }, { status: 500 })
  }
}
