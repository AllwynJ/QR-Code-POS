import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

interface Props {
  params: { itemId: string }
}

// Update menu item
export async function PATCH(request: NextRequest, { params }: Props) {
  try {
    const body = await request.json()

    const item = await prisma.menuItem.update({
      where: { id: params.itemId },
      data: {
        ...(body.name !== undefined && { name: body.name }),
        ...(body.description !== undefined && { description: body.description }),
        ...(body.price !== undefined && { price: body.price }),
        ...(body.image !== undefined && { image: body.image }),
        ...(body.isAvailable !== undefined && { isAvailable: body.isAvailable }),
        ...(body.isFeatured !== undefined && { isFeatured: body.isFeatured }),
        ...(body.allergens !== undefined && { allergens: body.allergens }),
        ...(body.dietaryTags !== undefined && { dietaryTags: body.dietaryTags }),
        ...(body.preparationTime !== undefined && { preparationTime: body.preparationTime }),
        ...(body.calories !== undefined && { calories: body.calories }),
        ...(body.displayOrder !== undefined && { displayOrder: body.displayOrder }),
        ...(body.modifiers !== undefined && { modifiers: body.modifiers }),
        ...(body.categoryId !== undefined && { categoryId: body.categoryId }),
      },
    })

    return NextResponse.json({ success: true, data: item })
  } catch (error) {
    console.error('Failed to update menu item:', error)
    return NextResponse.json({ error: 'Failed to update menu item' }, { status: 500 })
  }
}

// Delete menu item
export async function DELETE(request: NextRequest, { params }: Props) {
  try {
    await prisma.menuItem.delete({
      where: { id: params.itemId },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Failed to delete menu item:', error)
    return NextResponse.json({ error: 'Failed to delete menu item' }, { status: 500 })
  }
}
