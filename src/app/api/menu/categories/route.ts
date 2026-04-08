import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// Get all categories
export async function GET() {
  try {
    const categories = await prisma.category.findMany({
      orderBy: { displayOrder: 'asc' },
      include: {
        menuItems: {
          orderBy: { displayOrder: 'asc' },
        },
      },
    })

    return NextResponse.json({ success: true, data: categories })
  } catch (error) {
    console.error('Failed to fetch categories:', error)
    return NextResponse.json({ error: 'Failed to fetch categories' }, { status: 500 })
  }
}

// Create category
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, description, displayOrder, isActive, restaurantId } = body

    // For now using a default restaurant - in production get from session
    const restaurant = await prisma.restaurant.findFirst()
    
    if (!restaurant) {
      return NextResponse.json({ error: 'Restaurant not found' }, { status: 404 })
    }

    const category = await prisma.category.create({
      data: {
        restaurantId: restaurant.id,
        name,
        description,
        displayOrder: displayOrder || 0,
        isActive: isActive ?? true,
      },
    })

    return NextResponse.json({ success: true, data: category })
  } catch (error) {
    console.error('Failed to create category:', error)
    return NextResponse.json({ error: 'Failed to create category' }, { status: 500 })
  }
}
