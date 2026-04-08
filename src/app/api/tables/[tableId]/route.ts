import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

interface Props {
  params: { tableId: string }
}

// Update table
export async function PATCH(request: NextRequest, { params }: Props) {
  try {
    const body = await request.json()

    const table = await prisma.table.update({
      where: { id: params.tableId },
      data: {
        ...(body.number !== undefined && { number: body.number }),
        ...(body.section !== undefined && { section: body.section }),
        ...(body.capacity !== undefined && { capacity: body.capacity }),
        ...(body.isActive !== undefined && { isActive: body.isActive }),
      },
    })

    return NextResponse.json({ success: true, data: table })
  } catch (error) {
    console.error('Failed to update table:', error)
    return NextResponse.json({ error: 'Failed to update table' }, { status: 500 })
  }
}

// Delete table
export async function DELETE(request: NextRequest, { params }: Props) {
  try {
    await prisma.table.delete({
      where: { id: params.tableId },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Failed to delete table:', error)
    return NextResponse.json({ error: 'Failed to delete table' }, { status: 500 })
  }
}
