import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// Create menu item
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      categoryId,
      name,
      description,
      price,
      image,
      isAvailable,
      isFeatured,
      allergens,
      dietaryTags,
      preparationTime,
      calories,
      displayOrder,
      modifiers,
    } = body

    const item = await prisma.menuItem.create({
      data: {
        categoryId,
        name,
        description,
        price,
        image,
        isAvailable: isAvailable ?? true,
        isFeatured: isFeatured ?? false,
        allergens: allergens || [],
        dietaryTags: dietaryTags || [],
        preparationTime,
        calories,
        displayOrder: displayOrder || 0,
        modifiers: modifiers || [],
      },
    })

    return NextResponse.json({ success: true, data: item })
  } catch (error) {
    console.error('Failed to create menu item:', error)
    return NextResponse.json({ error: 'Failed to create menu item' }, { status: 500 })
  }
}
