import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import Stripe from 'stripe'
import { z } from 'zod'

const stripeSecretKey = process.env.STRIPE_SECRET_KEY
const stripeConfigured =
  !!stripeSecretKey &&
  stripeSecretKey.startsWith('sk_') &&
  !stripeSecretKey.includes('placeholder')

function getStripeClient() {
  if (!stripeConfigured) return null

  return new Stripe(stripeSecretKey as string, {
    apiVersion: '2024-04-10',
  })
}

// Validation schema for order creation
const createOrderSchema = z.object({
  restaurantId: z.string(),
  tableId: z.string().nullable(),
  orderType: z.enum(['DINE_IN', 'TAKEAWAY']),
  items: z.array(
    z.object({
      menuItemId: z.string(),
      quantity: z.number().min(1),
      unitPrice: z.number(),
      selectedModifiers: z.array(
        z.object({
          modifierId: z.string(),
          modifierName: z.string(),
          optionId: z.string(),
          optionName: z.string(),
          priceAdjust: z.number(),
        })
      ),
      specialInstructions: z.string().optional(),
    })
  ),
  customerName: z.string().nullable(),
  customerPhone: z.string().nullable(),
  customerEmail: z.string().email().nullable(),
  specialInstructions: z.string().optional(),
  subtotal: z.number(),
  taxAmount: z.number(),
  total: z.number(),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const validatedData = createOrderSchema.parse(body)

    // Get restaurant info
    const restaurant = await prisma.restaurant.findUnique({
      where: { id: validatedData.restaurantId },
    })

    if (!restaurant) {
      return NextResponse.json({ error: 'Restaurant not found' }, { status: 404 })
    }

    if (!restaurant.isOpen || !restaurant.acceptingOrders) {
      return NextResponse.json(
        { error: 'Restaurant is not accepting orders at this time' },
        { status: 400 }
      )
    }

    // Get today's order count for order number
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const orderCount = await prisma.order.count({
      where: {
        restaurantId: validatedData.restaurantId,
        createdAt: { gte: today },
      },
    })

    // Create the order
    const order = await prisma.order.create({
      data: {
        orderNumber: orderCount + 1,
        restaurantId: validatedData.restaurantId,
        tableId: validatedData.tableId,
        orderType: validatedData.orderType,
        customerName: validatedData.customerName,
        customerPhone: validatedData.customerPhone,
        customerEmail: validatedData.customerEmail,
        status: 'PENDING',
        subtotal: validatedData.subtotal,
        taxAmount: validatedData.taxAmount,
        total: validatedData.total,
        specialInstructions: validatedData.specialInstructions,
        paymentStatus: 'UNPAID',
        items: {
          create: validatedData.items.map((item) => ({
            menuItemId: item.menuItemId,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            totalPrice: item.unitPrice * item.quantity,
            selectedModifiers: item.selectedModifiers,
            specialInstructions: item.specialInstructions,
            status: 'PENDING',
          })),
        },
        statusHistory: {
          create: {
            status: 'PENDING',
            note: 'Order created',
            changedBy: 'customer',
          },
        },
      },
      include: {
        items: {
          include: {
            menuItem: true,
          },
        },
        table: true,
      },
    })

    const debugBypassRequested = process.env.DEBUG_BYPASS_PAYMENT === 'true'
    const shouldBypassPayment =
      process.env.NODE_ENV !== 'production' &&
      (debugBypassRequested || !stripeConfigured)

    if (shouldBypassPayment) {
      await prisma.order.update({
        where: { id: order.id },
        data: {
          paymentStatus: 'PAID',
          status: 'CONFIRMED',
          paymentMethod: 'debug-bypass',
        },
      })

      await prisma.orderStatusHistory.create({
        data: {
          orderId: order.id,
          status: 'CONFIRMED',
          note: 'Payment bypassed in debug mode',
          changedBy: 'system',
        },
      })

      return NextResponse.json({
        success: true,
        orderId: order.id,
        checkoutUrl: null,
        paymentBypassed: true,
      })
    }

    const stripe = getStripeClient()
    if (!stripe) {
      return NextResponse.json(
        { error: 'Payment provider is not configured' },
        { status: 500 }
      )
    }

    // Create Stripe checkout session
    const lineItems = order.items.map((item) => ({
      price_data: {
        currency: restaurant.currency.toLowerCase(),
        product_data: {
          name: item.menuItem.name,
          description: item.specialInstructions || undefined,
        },
        unit_amount: Math.round(Number(item.unitPrice) * 100), // Stripe uses cents
      },
      quantity: item.quantity,
    }))

    // Add tax as a line item
    if (Number(validatedData.taxAmount) > 0) {
      lineItems.push({
        price_data: {
          currency: restaurant.currency.toLowerCase(),
          product_data: {
            name: 'Tax',
            description: undefined,
          },
          unit_amount: Math.round(Number(validatedData.taxAmount) * 100),
        },
        quantity: 1,
      })
    }

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: lineItems,
      mode: 'payment',
      success_url: `${baseUrl}/order-status/${order.id}?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl}/checkout?cancelled=true`,
      metadata: {
        orderId: order.id,
        restaurantId: restaurant.id,
      },
      customer_email: validatedData.customerEmail || undefined,
    })

    // Update order with Stripe session ID
    await prisma.order.update({
      where: { id: order.id },
      data: { stripeSessionId: session.id },
    })

    return NextResponse.json({
      success: true,
      orderId: order.id,
      checkoutUrl: session.url,
    })
  } catch (error) {
    console.error('Order creation error:', error)

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid order data', details: error.errors },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: 'Failed to create order' },
      { status: 500 }
    )
  }
}

// Get orders (for kitchen/admin)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const restaurantId = searchParams.get('restaurantId')
    const status = searchParams.get('status')
    const limit = parseInt(searchParams.get('limit') || '50')

    if (!restaurantId) {
      return NextResponse.json({ error: 'Restaurant ID required' }, { status: 400 })
    }

    const where: Record<string, unknown> = { restaurantId }
    if (status) {
      where.status = status
    }

    const orders = await prisma.order.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: limit,
      include: {
        items: {
          include: {
            menuItem: true,
          },
        },
        table: true,
      },
    })

    return NextResponse.json({ success: true, data: orders })
  } catch (error) {
    console.error('Failed to fetch orders:', error)
    return NextResponse.json({ error: 'Failed to fetch orders' }, { status: 500 })
  }
}
