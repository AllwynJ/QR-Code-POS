'use client'

import { useState } from 'react'
import Image from 'next/image'
import { X, Plus, Minus, Check } from 'lucide-react'
import { Button, Badge, Textarea } from '@/components/ui'
import { useCartStore } from '@/hooks/use-cart'
import { formatCurrency, cn } from '@/lib/utils'
import type { MenuItem, SelectedModifier, MenuModifier } from '@/types'
import { useTranslations } from 'next-intl'

interface MenuItemModalProps {
  item: MenuItem
  currency: string
  onClose: () => void
}

export function MenuItemModal({ item, currency, onClose }: MenuItemModalProps) {
  const t = useTranslations()
  const [quantity, setQuantity] = useState(1)
  const [selectedModifiers, setSelectedModifiers] = useState<SelectedModifier[]>([])
  const [specialInstructions, setSpecialInstructions] = useState('')
  const { addItem } = useCartStore()

  // Calculate total price
  const modifierTotal = selectedModifiers.reduce((sum, m) => sum + m.priceAdjust, 0)
  const unitPrice = Number(item.price) + modifierTotal
  const totalPrice = unitPrice * quantity

  // Check if all required modifiers are selected
  const requiredModifiers = item.modifiers?.filter((m) => m.required) || []
  const allRequiredSelected = requiredModifiers.every((mod) =>
    selectedModifiers.some((s) => s.modifierId === mod.id)
  )

  const handleModifierSelect = (modifier: MenuModifier, option: { id: string; name: string; priceAdjust: number }) => {
    setSelectedModifiers((prev) => {
      const existingIndex = prev.findIndex((s) => s.modifierId === modifier.id && s.optionId === option.id)

      if (existingIndex >= 0) {
        // Already selected, remove it
        return prev.filter((_, i) => i !== existingIndex)
      }

      // Check if we need to replace (single selection) or add (multi selection)
      const maxSelections = modifier.maxSelections || 1
      const currentSelections = prev.filter((s) => s.modifierId === modifier.id)

      if (currentSelections.length >= maxSelections) {
        // Replace the first selection
        return [
          ...prev.filter((s) => s.modifierId !== modifier.id),
          {
            modifierId: modifier.id,
            modifierName: modifier.name,
            optionId: option.id,
            optionName: option.name,
            priceAdjust: option.priceAdjust,
          },
        ]
      }

      // Add new selection
      return [
        ...prev,
        {
          modifierId: modifier.id,
          modifierName: modifier.name,
          optionId: option.id,
          optionName: option.name,
          priceAdjust: option.priceAdjust,
        },
      ]
    })
  }

  const isOptionSelected = (modifierId: string, optionId: string) => {
    return selectedModifiers.some((s) => s.modifierId === modifierId && s.optionId === optionId)
  }

  const handleAddToCart = () => {
    addItem(item, quantity, selectedModifiers, specialInstructions)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />

      {/* Modal */}
      <div className="relative w-full max-w-lg max-h-[90vh] overflow-hidden rounded-t-2xl sm:rounded-2xl bg-white">
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute right-3 top-3 z-10 rounded-full bg-white/80 p-2 shadow-md backdrop-blur"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Image */}
        {item.image && (
          <div className="relative h-48 w-full">
            <Image src={item.image} alt={item.name} fill className="object-cover" />
          </div>
        )}

        {/* Content */}
        <div className="max-h-[60vh] overflow-y-auto p-4">
          {/* Title & Description */}
          <div className="mb-4">
            <h2 className="text-xl font-bold text-gray-900">{item.name}</h2>
            {item.description && (
              <p className="mt-1 text-gray-600">{item.description}</p>
            )}
            <p className="mt-2 text-lg font-semibold text-primary">
              {formatCurrency(item.price, currency)}
            </p>
          </div>

          {/* Tags */}
          {(item.dietaryTags.length > 0 || item.allergens.length > 0) && (
            <div className="mb-4 flex flex-wrap gap-2">
              {item.dietaryTags.map((tag) => (
                <Badge key={tag} variant="secondary">
                  {tag === 'vegetarian' ? t('menu.vegetarian') : 
                   tag === 'vegan' ? t('menu.vegan') : 
                   tag === 'gluten-free' ? t('menu.glutenFree') : tag}
                </Badge>
              ))}
              {item.allergens.length > 0 && (
                <Badge variant="warning">
                  {t('menu.allergens')}: {item.allergens.join(', ')}
                </Badge>
              )}
            </div>
          )}

          {/* Modifiers */}
          {item.modifiers && item.modifiers.length > 0 && (
            <div className="space-y-4">
              {item.modifiers.map((modifier) => (
                <div key={modifier.id} className="border-t pt-4">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-medium text-gray-900">
                      {modifier.name}
                      {modifier.required && (
                        <span className="ml-1 text-xs text-red-500">{t('modifiers.required')}</span>
                      )}
                    </h3>
                    {modifier.maxSelections && modifier.maxSelections > 1 && (
                      <span className="text-xs text-gray-500">
                        {t('modifiers.selectUpTo', { count: modifier.maxSelections })}
                      </span>
                    )}
                  </div>

                  <div className="space-y-2">
                    {modifier.options.map((option) => {
                      const isSelected = isOptionSelected(modifier.id, option.id)
                      return (
                        <button
                          key={option.id}
                          onClick={() => handleModifierSelect(modifier, option)}
                          className={cn(
                            'flex w-full items-center justify-between rounded-lg border p-3 transition-colors',
                            isSelected
                              ? 'border-primary bg-primary/5'
                              : 'border-gray-200 hover:border-gray-300'
                          )}
                        >
                          <div className="flex items-center gap-3">
                            <div
                              className={cn(
                                'flex h-5 w-5 items-center justify-center rounded-full border-2',
                                isSelected
                                  ? 'border-primary bg-primary'
                                  : 'border-gray-300'
                              )}
                            >
                              {isSelected && <Check className="h-3 w-3 text-white" />}
                            </div>
                            <span className="text-gray-900">{option.name}</span>
                          </div>
                          {option.priceAdjust > 0 && (
                            <span className="text-sm text-gray-500">
                              +{formatCurrency(option.priceAdjust, currency)}
                            </span>
                          )}
                        </button>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Special Instructions */}
          <div className="border-t pt-4 mt-4">
            <h3 className="font-medium text-gray-900 mb-2">{t('cart.specialInstructions')}</h3>
            <Textarea
              placeholder={t('cart.itemInstructions')}
              value={specialInstructions}
              onChange={(e) => setSpecialInstructions(e.target.value)}
              rows={2}
            />
          </div>
        </div>

        {/* Footer */}
        <div className="border-t bg-white p-4">
          {/* Quantity */}
          <div className="flex items-center justify-center gap-4 mb-4">
            <Button
              variant="outline"
              size="icon"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              disabled={quantity <= 1}
            >
              <Minus className="h-4 w-4" />
            </Button>
            <span className="text-xl font-semibold w-8 text-center">{quantity}</span>
            <Button
              variant="outline"
              size="icon"
              onClick={() => setQuantity((q) => q + 1)}
              disabled={item.maxQuantity ? quantity >= item.maxQuantity : false}
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>

          {/* Add to Cart Button */}
          <Button
            onClick={handleAddToCart}
            disabled={!allRequiredSelected}
            className="w-full h-12 text-base"
          >
            {t('cart.addToCart')} • {formatCurrency(totalPrice, currency)}
          </Button>

          {!allRequiredSelected && (
            <p className="mt-2 text-center text-sm text-red-500">
              {t('modifiers.pleaseSelectRequired')}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
