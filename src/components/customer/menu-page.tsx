'use client'

import { useState, useEffect, useRef } from 'react'
import Image from 'next/image'
import { ShoppingCart, Plus, Minus, Search, Leaf, AlertTriangle, Clock3 } from 'lucide-react'
import { Button, Card, Badge, Input } from '@/components/ui'
import { useCartStore } from '@/hooks/use-cart'
import { formatCurrency, cn } from '@/lib/utils'
import type { MenuItem, Category, SelectedModifier } from '@/types'
import { MenuItemModal } from './menu-item-modal'
import { CartSheet } from './cart-sheet'
import { LanguageSwitcher } from './language-switcher'
import { useTranslations } from 'next-intl'

interface MenuPageProps {
  restaurant: {
    id: string
    name: string
    slug: string
    description?: string | null
    logo?: string | null
    currency: string
    taxRate: number
    estimatedPrepTime: number
  }
  categories: Array<
    Category & {
      menuItems: MenuItem[]
    }
  >
  table: {
    id: string
    number: string
    section: string
  }
}

export function MenuPage({ restaurant, categories, table }: MenuPageProps) {
  const t = useTranslations()
  const [selectedCategory, setSelectedCategory] = useState<string>(categories[0]?.id || '')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null)
  const [isCartOpen, setIsCartOpen] = useState(false)
  const categoryRefs = useRef<Map<string, HTMLDivElement>>(new Map())

  const { setTableInfo, setRestaurantId, getItemCount, items } = useCartStore()
  const itemCount = getItemCount()

  // Set table info on mount
  useEffect(() => {
    setTableInfo(table.id, table.number)
    setRestaurantId(restaurant.id)
  }, [table.id, table.number, restaurant.id, setTableInfo, setRestaurantId])

  // Filter menu items based on search
  const filteredCategories = categories
    .map((category) => ({
      ...category,
      menuItems: category.menuItems.filter(
        (item) =>
          item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          item.description?.toLowerCase().includes(searchQuery.toLowerCase())
      ),
    }))
    .filter((category) => category.menuItems.length > 0)

  // Scroll to category
  const scrollToCategory = (categoryId: string) => {
    setSelectedCategory(categoryId)
    const ref = categoryRefs.current.get(categoryId)
    if (ref) {
      ref.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-slate-50 pb-24">
      <div className="pointer-events-none absolute -top-24 -left-20 h-72 w-72 rounded-full bg-orange-200/40 blur-3xl" />
      <div className="pointer-events-none absolute top-10 right-0 h-64 w-64 rounded-full bg-cyan-200/40 blur-3xl" />

      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-white/60 bg-white/70 backdrop-blur-lg">
        <div className="px-4 py-3">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900">{restaurant.name}</h1>
              <p className="text-sm text-slate-600">
                {t('restaurant.table', { number: table.number })} • {table.section}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <LanguageSwitcher />
              {restaurant.logo && (
                <Image
                  src={restaurant.logo}
                  alt={restaurant.name}
                  width={48}
                  height={48}
                  className="rounded-full ring-2 ring-white shadow-sm"
                />
              )}
            </div>
          </div>

          {/* Search */}
          <div className="mt-3 relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              type="search"
              placeholder={t('menu.searchPlaceholder')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-11 rounded-xl border-slate-200 bg-white/90 pl-9"
            />
          </div>
        </div>

        {/* Category tabs */}
        {!searchQuery && (
          <div className="flex gap-2 overflow-x-auto border-t border-slate-100 px-3 py-2 scrollbar-hide">
            {categories.map((category) => (
              <button
                key={category.id}
                onClick={() => scrollToCategory(category.id)}
                className={cn(
                  'whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition-all',
                  selectedCategory === category.id
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100'
                )}
              >
                {category.name}
              </button>
            ))}
          </div>
        )}
      </header>

      {/* Menu Items */}
      <main className="relative z-10 px-4 py-4">
        <section className="mb-4 rounded-2xl border border-white/70 bg-gradient-to-r from-slate-900 to-slate-700 p-4 text-white shadow-lg">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-slate-300">{t('menu.title')}</p>
              {restaurant.description && (
                <p className="mt-1 text-sm text-slate-200 line-clamp-2">{restaurant.description}</p>
              )}
            </div>
            <div className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1.5 text-xs font-medium">
              <Clock3 className="h-3.5 w-3.5" />
              {t('menu.prepTime', { minutes: restaurant.estimatedPrepTime })}
            </div>
          </div>
        </section>

        {filteredCategories.map((category) => (
          <div
            key={category.id}
            ref={(el) => {
              if (el) categoryRefs.current.set(category.id, el)
            }}
            className="mb-7"
          >
            <h2 className="mb-2 text-lg font-semibold tracking-tight text-slate-900">{category.name}</h2>
            {category.description && (
              <p className="mb-3 text-sm text-slate-600">{category.description}</p>
            )}

            <div className="grid gap-3">
              {category.menuItems.map((item) => (
                <MenuItemCard
                  key={item.id}
                  item={item}
                  currency={restaurant.currency}
                  onSelect={() => setSelectedItem(item)}
                />
              ))}
            </div>
          </div>
        ))}

        {filteredCategories.length === 0 && (
          <div className="py-12 text-center">
            <p className="text-gray-500">{t('common.noResults')}</p>
          </div>
        )}
      </main>

      {/* Floating Cart Button */}
      {itemCount > 0 && (
        <div className="fixed bottom-4 left-4 right-4 z-50 md:left-auto md:right-6 md:w-80">
          <Button
            onClick={() => setIsCartOpen(true)}
            className="h-14 w-full rounded-2xl bg-slate-900 text-base text-white shadow-xl hover:bg-slate-800"
            size="xl"
          >
            <ShoppingCart className="mr-2 h-5 w-5" />
            {t('cart.viewCart')} ({t('cart.items', { count: itemCount })})
          </Button>
        </div>
      )}

      {/* Menu Item Modal */}
      {selectedItem && (
        <MenuItemModal
          item={selectedItem}
          currency={restaurant.currency}
          onClose={() => setSelectedItem(null)}
        />
      )}

      {/* Cart Sheet */}
      <CartSheet
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        restaurant={restaurant}
      />
    </div>
  )
}

// Individual menu item card
function MenuItemCard({
  item,
  currency,
  onSelect,
}: {
  item: MenuItem
  currency: string
  onSelect: () => void
}) {
  const t = useTranslations()
  const { addItem, items, updateQuantity, removeItem } = useCartStore()

  // Find if this item is already in cart (simple version without modifiers)
  const cartItem = items.find((ci) => ci.menuItem.id === item.id)
  const quantity = cartItem?.quantity || 0

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (item.modifiers && item.modifiers.length > 0) {
      // Has modifiers, open modal
      onSelect()
    } else {
      // No modifiers, quick add
      addItem(item, 1)
    }
  }

  const handleIncrement = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (cartItem) {
      updateQuantity(cartItem.id, quantity + 1)
    } else {
      addItem(item, 1)
    }
  }

  const handleDecrement = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (cartItem && quantity > 1) {
      updateQuantity(cartItem.id, quantity - 1)
    } else if (cartItem) {
      removeItem(cartItem.id)
    }
  }

  return (
    <Card
      className="group flex cursor-pointer overflow-hidden rounded-2xl border border-slate-200/80 bg-white/95 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-lg"
      onClick={onSelect}
    >
      <div className="flex-1 p-3">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <h3 className="font-semibold text-slate-900">{item.name}</h3>
            {item.description && (
              <p className="mt-1 line-clamp-2 text-sm text-slate-600">{item.description}</p>
            )}

            {/* Tags */}
            <div className="mt-2 flex flex-wrap gap-1">
              {item.dietaryTags.map((tag) => (
                <Badge key={tag} variant="secondary" className="text-xs">
                  {tag === 'vegetarian' && <Leaf className="mr-1 h-3 w-3" />}
                  {tag === 'vegetarian' ? t('menu.vegetarian') : 
                   tag === 'vegan' ? t('menu.vegan') : 
                   tag === 'gluten-free' ? t('menu.glutenFree') : tag}
                </Badge>
              ))}
              {item.allergens.length > 0 && (
                <Badge variant="warning" className="text-xs shadow-sm">
                  <AlertTriangle className="mr-1 h-3 w-3" />
                  {t('menu.containsAllergens')}
                </Badge>
              )}
            </div>

            <p className="mt-2 text-base font-bold text-slate-900">
              {formatCurrency(item.price, currency)}
            </p>
          </div>
        </div>
      </div>

      {/* Item Image & Add Button */}
      <div className="relative w-28 shrink-0 bg-slate-100">
        {item.image ? (
          <Image
            src={item.image}
            alt={item.name}
            fill
            className="object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="h-full bg-gradient-to-br from-slate-200 to-slate-100" />
        )}

        {/* Add/Quantity buttons */}
        <div className="absolute -bottom-2 right-2">
          {quantity === 0 ? (
            <Button
              size="icon"
              onClick={handleQuickAdd}
              className="h-8 w-8 rounded-full bg-slate-900 p-0 text-white shadow-md hover:bg-slate-800"
            >
              <Plus className="h-4 w-4 shrink-0" />
            </Button>
          ) : (
            <div className="flex items-center gap-1 rounded-full bg-white p-1 shadow-md">
              <Button
                size="icon"
                variant="ghost"
                onClick={handleDecrement}
                className="h-6 w-6 rounded-full p-0"
              >
                <Minus className="h-3 w-3 shrink-0" />
              </Button>
              <span className="w-5 text-center text-sm font-medium">{quantity}</span>
              <Button
                size="icon"
                variant="ghost"
                onClick={handleIncrement}
                className="h-6 w-6 rounded-full p-0"
              >
                <Plus className="h-3 w-3 shrink-0" />
              </Button>
            </div>
          )}
        </div>
      </div>
    </Card>
  )
}
