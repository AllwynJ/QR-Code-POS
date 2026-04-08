import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { generateToken } from '@/lib/utils'

// Get all tables
export async function GET() {
  try {
    const tables = await prisma.table.findMany({
      orderBy: [{ section: 'asc' }, { number: 'asc' }],
    })

    return NextResponse.json({ success: true, data: tables })
  } catch (error) {
    console.error('Failed to fetch tables:', error)
    return NextResponse.json({ error: 'Failed to fetch tables' }, { status: 500 })
  }
}

// Create table
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { number, section, capacity, isActive } = body

    // Get restaurant (for now using first one)
    const restaurant = await prisma.restaurant.findFirst()
    
    if (!restaurant) {
      return NextResponse.json({ error: 'Restaurant not found' }, { status: 404 })
    }

    // Check if table number already exists in this restaurant
    const existing = await prisma.table.findFirst({
      where: {
        restaurantId: restaurant.id,
        number,
      },
    })

    if (existing) {
      return NextResponse.json(
        { error: 'Table number already exists' },
        { status: 400 }
      )
    }

    const table = await prisma.table.create({
      data: {
        restaurantId: restaurant.id,
        number,
        section: section || 'Main',
        capacity: capacity || 4,
        qrToken: generateToken(12),
        isActive: isActive ?? true,
      },
    })

    return NextResponse.json({ success: true, data: table })
  } catch (error) {
    console.error('Failed to create table:', error)
    return NextResponse.json({ error: 'Failed to create table' }, { status: 500 })
  }
}
