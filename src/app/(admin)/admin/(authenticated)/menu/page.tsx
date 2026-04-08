import { prisma } from '@/lib/prisma'
import { MenuManagement } from '@/components/admin/menu-management'

async function getMenuData() {
  const categories = await prisma.category.findMany({
    orderBy: { displayOrder: 'asc' },
    include: {
      menuItems: {
        orderBy: { displayOrder: 'asc' },
      },
    },
  })

  return categories.map((cat) => ({
    id: cat.id,
    name: cat.name,
    description: cat.description,
    displayOrder: cat.displayOrder,
    isActive: cat.isActive,
    menuItems: cat.menuItems.map((item) => ({
      id: item.id,
      categoryId: item.categoryId,
      name: item.name,
      description: item.description,
      price: Number(item.price),
      image: item.image,
      isAvailable: item.isAvailable,
      isFeatured: item.isFeatured,
      allergens: item.allergens,
      dietaryTags: item.dietaryTags,
      preparationTime: item.preparationTime,
      displayOrder: item.displayOrder,
      modifiers: item.modifiers as Array<{
        id: string
        name: string
        required: boolean
        maxSelections?: number
        options: Array<{ id: string; name: string; priceAdjust: number }>
      }>,
    })),
  }))
}

export default async function MenuPage() {
  const categories = await getMenuData()

  return <MenuManagement initialCategories={categories} />
}
