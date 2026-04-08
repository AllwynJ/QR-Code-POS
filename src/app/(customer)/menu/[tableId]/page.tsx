import { prisma } from '@/lib/prisma'
import { notFound, redirect } from 'next/navigation'
import { MenuPage } from '@/components/customer/menu-page'

interface Props {
  params: { tableId: string }
}

async function getTableAndMenu(tableToken: string) {
  const table = await prisma.table.findUnique({
    where: { qrToken: tableToken, isActive: true },
    include: {
      restaurant: {
        include: {
          categories: {
            where: { isActive: true },
            orderBy: { displayOrder: 'asc' },
            include: {
              menuItems: {
                where: { isAvailable: true },
                orderBy: { displayOrder: 'asc' },
              },
            },
          },
        },
      },
    },
  })

  return table
}

export default async function TableMenuPage({ params }: Props) {
  const table = await getTableAndMenu(params.tableId)

  if (!table) {
    notFound()
  }

  if (!table.restaurant.isOpen || !table.restaurant.acceptingOrders) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900">
            {table.restaurant.name}
          </h1>
          <p className="mt-4 text-gray-600">
            We&apos;re currently not accepting orders. Please check back later.
          </p>
        </div>
      </div>
    )
  }

  // Transform Prisma types to our app types
  const restaurant = {
    id: table.restaurant.id,
    name: table.restaurant.name,
    slug: table.restaurant.slug,
    description: table.restaurant.description,
    logo: table.restaurant.logo,
    currency: table.restaurant.currency,
    taxRate: Number(table.restaurant.taxRate),
    estimatedPrepTime: table.restaurant.estimatedPrepTime,
  }

  const categories = table.restaurant.categories.map((cat) => ({
    id: cat.id,
    name: cat.name,
    description: cat.description,
    image: cat.image,
    displayOrder: cat.displayOrder,
    translations: cat.translations as Record<string, string>,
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
      calories: item.calories,
      displayOrder: item.displayOrder,
      maxQuantity: item.maxQuantity,
      translations: item.translations as Record<string, { name?: string; description?: string }>,
      modifiers: item.modifiers as Array<{
        id: string
        name: string
        required: boolean
        maxSelections?: number
        options: Array<{ id: string; name: string; priceAdjust: number }>
      }>,
    })),
  }))

  const tableInfo = {
    id: table.id,
    number: table.number,
    section: table.section,
  }

  return (
    <MenuPage
      restaurant={restaurant}
      categories={categories}
      table={tableInfo}
    />
  )
}

export async function generateMetadata({ params }: Props) {
  const table = await getTableAndMenu(params.tableId)

  if (!table) {
    return { title: 'Table Not Found' }
  }

  return {
    title: `${table.restaurant.name} - Table ${table.number}`,
    description: `Order from ${table.restaurant.name}`,
  }
}
