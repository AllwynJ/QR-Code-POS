import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding database...')

  // Create restaurant
  const restaurant = await prisma.restaurant.upsert({
    where: { slug: 'demo-restaurant' },
    update: {},
    create: {
      name: 'Demo Restaurant & Cafe',
      slug: 'demo-restaurant',
      description: 'A cozy restaurant with delicious food',
      currency: 'USD',
      timezone: 'America/New_York',
      taxRate: 0.08,
      isOpen: true,
      acceptingOrders: true,
      estimatedPrepTime: 15,
    },
  })

  console.log('Created restaurant:', restaurant.name)

  // Create admin user
  const hashedPassword = await bcrypt.hash('admin123', 10)
  const admin = await prisma.user.upsert({
    where: { email: 'admin@demo.com' },
    update: {},
    create: {
      email: 'admin@demo.com',
      name: 'Admin User',
      password: hashedPassword,
      role: 'ADMIN',
    },
  })

  console.log('Created admin user:', admin.email)

  // Create categories
  const categories = await Promise.all([
    prisma.category.upsert({
      where: { id: 'cat-appetizers' },
      update: {},
      create: {
        id: 'cat-appetizers',
        restaurantId: restaurant.id,
        name: 'Appetizers',
        description: 'Start your meal with these delicious bites',
        displayOrder: 1,
        isActive: true,
      },
    }),
    prisma.category.upsert({
      where: { id: 'cat-mains' },
      update: {},
      create: {
        id: 'cat-mains',
        restaurantId: restaurant.id,
        name: 'Main Courses',
        description: 'Hearty dishes to satisfy your hunger',
        displayOrder: 2,
        isActive: true,
      },
    }),
    prisma.category.upsert({
      where: { id: 'cat-drinks' },
      update: {},
      create: {
        id: 'cat-drinks',
        restaurantId: restaurant.id,
        name: 'Beverages',
        description: 'Refreshing drinks',
        displayOrder: 3,
        isActive: true,
      },
    }),
    prisma.category.upsert({
      where: { id: 'cat-desserts' },
      update: {},
      create: {
        id: 'cat-desserts',
        restaurantId: restaurant.id,
        name: 'Desserts',
        description: 'Sweet treats to end your meal',
        displayOrder: 4,
        isActive: true,
      },
    }),
  ])

  console.log('Created categories:', categories.length)

  // Create menu items
  const menuItems = await Promise.all([
    // Appetizers
    prisma.menuItem.upsert({
      where: { id: 'item-bruschetta' },
      update: {},
      create: {
        id: 'item-bruschetta',
        categoryId: 'cat-appetizers',
        name: 'Bruschetta',
        description: 'Toasted bread topped with fresh tomatoes, basil, and garlic',
        price: 8.99,
        isAvailable: true,
        dietaryTags: ['vegetarian'],
        allergens: ['gluten'],
        preparationTime: 10,
        displayOrder: 1,
      },
    }),
    prisma.menuItem.upsert({
      where: { id: 'item-wings' },
      update: {},
      create: {
        id: 'item-wings',
        categoryId: 'cat-appetizers',
        name: 'Chicken Wings',
        description: 'Crispy wings with your choice of sauce',
        price: 12.99,
        isAvailable: true,
        preparationTime: 15,
        displayOrder: 2,
        modifiers: [
          {
            id: 'mod-wings-sauce',
            name: 'Sauce',
            required: true,
            maxSelections: 1,
            options: [
              { id: 'opt-buffalo', name: 'Buffalo', priceAdjust: 0 },
              { id: 'opt-bbq', name: 'BBQ', priceAdjust: 0 },
              { id: 'opt-honey-garlic', name: 'Honey Garlic', priceAdjust: 0 },
            ],
          },
        ],
      },
    }),
    // Main Courses
    prisma.menuItem.upsert({
      where: { id: 'item-burger' },
      update: {},
      create: {
        id: 'item-burger',
        categoryId: 'cat-mains',
        name: 'Classic Burger',
        description: 'Juicy beef patty with lettuce, tomato, and special sauce',
        price: 14.99,
        isAvailable: true,
        allergens: ['gluten', 'dairy'],
        preparationTime: 15,
        displayOrder: 1,
        modifiers: [
          {
            id: 'mod-burger-cheese',
            name: 'Add Cheese',
            required: false,
            maxSelections: 1,
            options: [
              { id: 'opt-cheddar', name: 'Cheddar', priceAdjust: 1.5 },
              { id: 'opt-swiss', name: 'Swiss', priceAdjust: 1.5 },
              { id: 'opt-blue', name: 'Blue Cheese', priceAdjust: 2 },
            ],
          },
          {
            id: 'mod-burger-extras',
            name: 'Extras',
            required: false,
            maxSelections: 3,
            options: [
              { id: 'opt-bacon', name: 'Bacon', priceAdjust: 2 },
              { id: 'opt-egg', name: 'Fried Egg', priceAdjust: 1.5 },
              { id: 'opt-avocado', name: 'Avocado', priceAdjust: 2 },
            ],
          },
        ],
      },
    }),
    prisma.menuItem.upsert({
      where: { id: 'item-pasta' },
      update: {},
      create: {
        id: 'item-pasta',
        categoryId: 'cat-mains',
        name: 'Spaghetti Carbonara',
        description: 'Classic Italian pasta with creamy egg sauce and pancetta',
        price: 16.99,
        isAvailable: true,
        allergens: ['gluten', 'dairy', 'eggs'],
        preparationTime: 20,
        displayOrder: 2,
      },
    }),
    prisma.menuItem.upsert({
      where: { id: 'item-salmon' },
      update: {},
      create: {
        id: 'item-salmon',
        categoryId: 'cat-mains',
        name: 'Grilled Salmon',
        description: 'Fresh Atlantic salmon with seasonal vegetables',
        price: 22.99,
        isAvailable: true,
        dietaryTags: ['gluten-free'],
        allergens: ['fish'],
        preparationTime: 25,
        displayOrder: 3,
        isFeatured: true,
      },
    }),
    // Beverages
    prisma.menuItem.upsert({
      where: { id: 'item-coffee' },
      update: {},
      create: {
        id: 'item-coffee',
        categoryId: 'cat-drinks',
        name: 'Coffee',
        description: 'Freshly brewed coffee',
        price: 3.49,
        isAvailable: true,
        dietaryTags: ['vegan'],
        preparationTime: 5,
        displayOrder: 1,
        modifiers: [
          {
            id: 'mod-coffee-size',
            name: 'Size',
            required: true,
            maxSelections: 1,
            options: [
              { id: 'opt-small', name: 'Small', priceAdjust: 0 },
              { id: 'opt-medium', name: 'Medium', priceAdjust: 0.5 },
              { id: 'opt-large', name: 'Large', priceAdjust: 1 },
            ],
          },
        ],
      },
    }),
    prisma.menuItem.upsert({
      where: { id: 'item-soda' },
      update: {},
      create: {
        id: 'item-soda',
        categoryId: 'cat-drinks',
        name: 'Soft Drinks',
        description: 'Cola, Sprite, or Fanta',
        price: 2.99,
        isAvailable: true,
        dietaryTags: ['vegan'],
        preparationTime: 2,
        displayOrder: 2,
      },
    }),
    // Desserts
    prisma.menuItem.upsert({
      where: { id: 'item-cheesecake' },
      update: {},
      create: {
        id: 'item-cheesecake',
        categoryId: 'cat-desserts',
        name: 'New York Cheesecake',
        description: 'Creamy cheesecake with berry compote',
        price: 8.99,
        isAvailable: true,
        dietaryTags: ['vegetarian'],
        allergens: ['dairy', 'gluten', 'eggs'],
        preparationTime: 5,
        displayOrder: 1,
      },
    }),
    prisma.menuItem.upsert({
      where: { id: 'item-brownie' },
      update: {},
      create: {
        id: 'item-brownie',
        categoryId: 'cat-desserts',
        name: 'Chocolate Brownie',
        description: 'Warm chocolate brownie with vanilla ice cream',
        price: 7.99,
        isAvailable: true,
        dietaryTags: ['vegetarian'],
        allergens: ['dairy', 'gluten', 'eggs', 'nuts'],
        preparationTime: 5,
        displayOrder: 2,
      },
    }),
  ])

  console.log('Created menu items:', menuItems.length)

  // Create tables
  const tables = await Promise.all([
    ...Array.from({ length: 8 }, (_, i) =>
      prisma.table.upsert({
        where: { id: `table-main-${i + 1}` },
        update: {},
        create: {
          id: `table-main-${i + 1}`,
          restaurantId: restaurant.id,
          number: String(i + 1),
          section: 'Main',
          capacity: i < 4 ? 2 : 4,
          qrToken: `main-table-${i + 1}-token`,
          isActive: true,
        },
      })
    ),
    ...Array.from({ length: 4 }, (_, i) =>
      prisma.table.upsert({
        where: { id: `table-patio-${i + 1}` },
        update: {},
        create: {
          id: `table-patio-${i + 1}`,
          restaurantId: restaurant.id,
          number: `P${i + 1}`,
          section: 'Patio',
          capacity: 4,
          qrToken: `patio-table-${i + 1}-token`,
          isActive: true,
        },
      })
    ),
  ])

  console.log('Created tables:', tables.length)

  console.log('Seeding complete!')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
