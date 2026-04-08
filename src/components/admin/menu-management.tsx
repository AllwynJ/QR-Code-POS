'use client'

import { useState } from 'react'
import { Plus, Pencil, Trash2, GripVertical, ChevronDown, ChevronRight, Eye, EyeOff, Globe } from 'lucide-react'
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Badge,
  Switch,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  Input,
  Label,
  Textarea,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui'
import { formatCurrency, cn } from '@/lib/utils'
import { toast } from 'sonner'
import type { MenuItem, MenuModifier } from '@/types'
import { locales, localeNames, type Locale } from '@/lib/i18n/config'

interface Category {
  id: string
  name: string
  description?: string | null
  displayOrder: number
  isActive: boolean
  translations?: Record<string, { name?: string; description?: string }>
  menuItems: MenuItem[]
}

// Translation type for menu items
interface MenuItemTranslations {
  [locale: string]: {
    name?: string
    description?: string
  }
}

interface MenuManagementProps {
  initialCategories: Category[]
}

export function MenuManagement({ initialCategories }: MenuManagementProps) {
  const [categories, setCategories] = useState(initialCategories)
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(
    new Set(initialCategories.map((c) => c.id))
  )
  const [editingCategory, setEditingCategory] = useState<Category | null>(null)
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null)
  const [isNewCategory, setIsNewCategory] = useState(false)
  const [isNewItem, setIsNewItem] = useState(false)
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('')

  const toggleCategory = (categoryId: string) => {
    setExpandedCategories((prev) => {
      const next = new Set(prev)
      if (next.has(categoryId)) {
        next.delete(categoryId)
      } else {
        next.add(categoryId)
      }
      return next
    })
  }

  const handleToggleAvailability = async (item: MenuItem) => {
    try {
      const response = await fetch(`/api/menu/items/${item.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isAvailable: !item.isAvailable }),
      })

      if (!response.ok) throw new Error('Failed to update')

      setCategories((prev) =>
        prev.map((cat) => ({
          ...cat,
          menuItems: cat.menuItems.map((i) =>
            i.id === item.id ? { ...i, isAvailable: !i.isAvailable } : i
          ),
        }))
      )

      toast.success(item.isAvailable ? 'Item marked as sold out' : 'Item marked as available')
    } catch {
      toast.error('Failed to update item')
    }
  }

  const handleSaveCategory = async (data: Partial<Category>) => {
    try {
      const url = isNewCategory ? '/api/menu/categories' : `/api/menu/categories/${data.id}`
      const method = isNewCategory ? 'POST' : 'PATCH'

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })

      if (!response.ok) throw new Error('Failed to save')

      const result = await response.json()

      if (isNewCategory) {
        setCategories((prev) => [...prev, { ...result.data, menuItems: [] }])
      } else {
        setCategories((prev) =>
          prev.map((c) => (c.id === data.id ? { ...c, ...data } : c))
        )
      }

      toast.success(isNewCategory ? 'Category created' : 'Category updated')
      setEditingCategory(null)
      setIsNewCategory(false)
    } catch {
      toast.error('Failed to save category')
    }
  }

  const handleSaveItem = async (data: Partial<MenuItem>) => {
    try {
      const url = isNewItem ? '/api/menu/items' : `/api/menu/items/${data.id}`
      const method = isNewItem ? 'POST' : 'PATCH'

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...data,
          categoryId: selectedCategoryId || data.categoryId,
        }),
      })

      if (!response.ok) throw new Error('Failed to save')

      const result = await response.json()

      if (isNewItem) {
        setCategories((prev) =>
          prev.map((cat) =>
            cat.id === (selectedCategoryId || data.categoryId)
              ? { ...cat, menuItems: [...cat.menuItems, result.data] }
              : cat
          )
        )
      } else {
        setCategories((prev) =>
          prev.map((cat) => ({
            ...cat,
            menuItems: cat.menuItems.map((i) =>
              i.id === data.id ? { ...i, ...data } : i
            ),
          }))
        )
      }

      toast.success(isNewItem ? 'Item created' : 'Item updated')
      setEditingItem(null)
      setIsNewItem(false)
      setSelectedCategoryId('')
    } catch {
      toast.error('Failed to save item')
    }
  }

  const handleDeleteItem = async (item: MenuItem) => {
    if (!confirm(`Delete "${item.name}"?`)) return

    try {
      const response = await fetch(`/api/menu/items/${item.id}`, {
        method: 'DELETE',
      })

      if (!response.ok) throw new Error('Failed to delete')

      setCategories((prev) =>
        prev.map((cat) => ({
          ...cat,
          menuItems: cat.menuItems.filter((i) => i.id !== item.id),
        }))
      )

      toast.success('Item deleted')
    } catch {
      toast.error('Failed to delete item')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Menu Management</h1>
          <p className="text-gray-500">Add, edit, and organize your menu items</p>
        </div>
        <Button
          onClick={() => {
            setIsNewCategory(true)
            setEditingCategory({ id: '', name: '', displayOrder: categories.length, isActive: true, menuItems: [] })
          }}
        >
          <Plus className="mr-2 h-4 w-4" />
          Add Category
        </Button>
      </div>

      {/* Categories */}
      <div className="space-y-4">
        {categories.map((category) => (
          <Card key={category.id}>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <button
                  onClick={() => toggleCategory(category.id)}
                  className="flex items-center gap-2 text-left"
                >
                  {expandedCategories.has(category.id) ? (
                    <ChevronDown className="h-5 w-5 text-gray-400" />
                  ) : (
                    <ChevronRight className="h-5 w-5 text-gray-400" />
                  )}
                  <CardTitle className="text-lg">{category.name}</CardTitle>
                  <Badge variant={category.isActive ? 'default' : 'secondary'}>
                    {category.menuItems.length} items
                  </Badge>
                </button>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setIsNewItem(true)
                      setSelectedCategoryId(category.id)
                      setEditingItem({
                        id: '',
                        categoryId: category.id,
                        name: '',
                        description: '',
                        price: 0,
                        isAvailable: true,
                        isFeatured: false,
                        allergens: [],
                        dietaryTags: [],
                        displayOrder: category.menuItems.length,
                        modifiers: [],
                      } as MenuItem)
                    }}
                  >
                    <Plus className="mr-1 h-4 w-4" />
                    Add Item
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                      setIsNewCategory(false)
                      setEditingCategory(category)
                    }}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>

            {expandedCategories.has(category.id) && (
              <CardContent>
                {category.menuItems.length === 0 ? (
                  <p className="text-gray-500 text-center py-4">
                    No items in this category yet
                  </p>
                ) : (
                  <div className="space-y-2">
                    {category.menuItems.map((item) => (
                      <div
                        key={item.id}
                        className={cn(
                          'flex items-center justify-between p-3 rounded-lg border',
                          !item.isAvailable && 'bg-gray-50 opacity-60'
                        )}
                      >
                        <div className="flex items-center gap-3">
                          <GripVertical className="h-5 w-5 text-gray-300 cursor-grab" />
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-medium">{item.name}</span>
                              {item.isFeatured && (
                                <Badge variant="warning">Featured</Badge>
                              )}
                              {!item.isAvailable && (
                                <Badge variant="destructive">Sold Out</Badge>
                              )}
                            </div>
                            <p className="text-sm text-gray-500">
                              {formatCurrency(item.price, 'USD')}
                              {item.description && ` • ${item.description.slice(0, 50)}...`}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleToggleAvailability(item)}
                            title={item.isAvailable ? 'Mark as sold out' : 'Mark as available'}
                          >
                            {item.isAvailable ? (
                              <Eye className="h-4 w-4 text-green-600" />
                            ) : (
                              <EyeOff className="h-4 w-4 text-gray-400" />
                            )}
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => {
                              setIsNewItem(false)
                              setEditingItem(item)
                            }}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDeleteItem(item)}
                          >
                            <Trash2 className="h-4 w-4 text-red-500" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            )}
          </Card>
        ))}
      </div>

      {/* Category Edit Dialog */}
      <CategoryDialog
        category={editingCategory}
        isNew={isNewCategory}
        onClose={() => {
          setEditingCategory(null)
          setIsNewCategory(false)
        }}
        onSave={handleSaveCategory}
      />

      {/* Item Edit Dialog */}
      <ItemDialog
        item={editingItem}
        isNew={isNewItem}
        onClose={() => {
          setEditingItem(null)
          setIsNewItem(false)
          setSelectedCategoryId('')
        }}
        onSave={handleSaveItem}
      />
    </div>
  )
}

// Category Edit Dialog
function CategoryDialog({
  category,
  isNew,
  onClose,
  onSave,
}: {
  category: Category | null
  isNew: boolean
  onClose: () => void
  onSave: (data: Partial<Category>) => void
}) {
  const [formData, setFormData] = useState(category || { name: '', description: '', isActive: true, translations: {} })
  const [translations, setTranslations] = useState<Record<string, { name?: string; description?: string }>>(
    category?.translations || {}
  )

  if (!category) return null

  const handleSave = () => {
    onSave({ ...category, ...formData, translations })
  }

  return (
    <Dialog open={!!category} onOpenChange={() => onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{isNew ? 'Add Category' : 'Edit Category'}</DialogTitle>
        </DialogHeader>
        <Tabs defaultValue="general" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="general">General</TabsTrigger>
            <TabsTrigger value="translations" className="flex items-center gap-1">
              <Globe className="h-4 w-4" />
              Translations
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="general" className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="name">Name (English - Default)</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
                placeholder="e.g., Appetizers, Main Course"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description (English - Default)</Label>
              <Textarea
                id="description"
                value={formData.description || ''}
                onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
                placeholder="Optional description"
              />
            </div>
            <div className="flex items-center gap-2">
              <Switch
                checked={formData.isActive}
                onCheckedChange={(checked) => setFormData((prev) => ({ ...prev, isActive: checked }))}
              />
              <Label>Active</Label>
            </div>
          </TabsContent>

          <TabsContent value="translations" className="space-y-4 py-4">
            <p className="text-sm text-gray-500">
              Add translations for other languages. If a translation is not provided, the default English text will be used.
            </p>
            {locales.filter(l => l !== 'en').map((locale) => (
              <div key={locale} className="space-y-3 p-4 border rounded-lg">
                <h4 className="font-medium">{localeNames[locale]}</h4>
                <div className="space-y-2">
                  <Label htmlFor={`name-${locale}`}>Name</Label>
                  <Input
                    id={`name-${locale}`}
                    value={translations[locale]?.name || ''}
                    onChange={(e) => setTranslations((prev) => ({
                      ...prev,
                      [locale]: { ...prev[locale], name: e.target.value }
                    }))}
                    placeholder={formData.name || 'Translation...'}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`desc-${locale}`}>Description</Label>
                  <Textarea
                    id={`desc-${locale}`}
                    value={translations[locale]?.description || ''}
                    onChange={(e) => setTranslations((prev) => ({
                      ...prev,
                      [locale]: { ...prev[locale], description: e.target.value }
                    }))}
                    placeholder={formData.description || 'Translation...'}
                    rows={2}
                  />
                </div>
              </div>
            ))}
          </TabsContent>
        </Tabs>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSave}>
            {isNew ? 'Create' : 'Save'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// Item Edit Dialog
function ItemDialog({
  item,
  isNew,
  onClose,
  onSave,
}: {
  item: MenuItem | null
  isNew: boolean
  onClose: () => void
  onSave: (data: Partial<MenuItem>) => void
}) {
  const [formData, setFormData] = useState(
    item || {
      name: '',
      description: '',
      price: 0,
      isAvailable: true,
      isFeatured: false,
      allergens: [],
      dietaryTags: [],
    }
  )
  const [translations, setTranslations] = useState<MenuItemTranslations>(
    (item as any)?.translations || {}
  )

  if (!item) return null

  const handleSave = () => {
    onSave({ ...item, ...formData, translations } as any)
  }

  return (
    <Dialog open={!!item} onOpenChange={() => onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle>{isNew ? 'Add Menu Item' : 'Edit Menu Item'}</DialogTitle>
        </DialogHeader>
        <Tabs defaultValue="general" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="general">General</TabsTrigger>
            <TabsTrigger value="translations" className="flex items-center gap-1">
              <Globe className="h-4 w-4" />
              Translations
            </TabsTrigger>
          </TabsList>

          <TabsContent value="general" className="space-y-4 py-4 max-h-[50vh] overflow-y-auto">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="itemName">Name (English - Default)</Label>
                <Input
                  id="itemName"
                  value={formData.name}
                  onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g., Margherita Pizza"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="price">Price</Label>
                <Input
                  id="price"
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.price}
                  onChange={(e) => setFormData((prev) => ({ ...prev, price: parseFloat(e.target.value) || 0 }))}
                  placeholder="0.00"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description (English - Default)</Label>
              <Textarea
                id="description"
                value={formData.description || ''}
                onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
                placeholder="Describe the dish..."
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="image">Image URL</Label>
              <Input
                id="image"
                value={formData.image || ''}
                onChange={(e) => setFormData((prev) => ({ ...prev, image: e.target.value }))}
                placeholder="https://..."
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="allergens">Allergens (comma-separated)</Label>
                <Input
                  id="allergens"
                  value={formData.allergens?.join(', ') || ''}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      allergens: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                    }))
                  }
                  placeholder="e.g., nuts, dairy, gluten"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="dietaryTags">Dietary Tags (comma-separated)</Label>
                <Input
                  id="dietaryTags"
                  value={formData.dietaryTags?.join(', ') || ''}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      dietaryTags: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                    }))
                  }
                  placeholder="e.g., vegetarian, vegan"
                />
              </div>
            </div>

            <div className="flex gap-6">
              <div className="flex items-center gap-2">
                <Switch
                  checked={formData.isAvailable}
                  onCheckedChange={(checked) => setFormData((prev) => ({ ...prev, isAvailable: checked }))}
                />
                <Label>Available</Label>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  checked={formData.isFeatured}
                  onCheckedChange={(checked) => setFormData((prev) => ({ ...prev, isFeatured: checked }))}
                />
                <Label>Featured</Label>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="translations" className="space-y-4 py-4 max-h-[50vh] overflow-y-auto">
            <p className="text-sm text-gray-500">
              Add translations for other languages. If a translation is not provided, the default English text will be used.
            </p>
            {locales.filter(l => l !== 'en').map((locale) => (
              <div key={locale} className="space-y-3 p-4 border rounded-lg">
                <h4 className="font-medium">{localeNames[locale]}</h4>
                <div className="space-y-2">
                  <Label htmlFor={`item-name-${locale}`}>Name</Label>
                  <Input
                    id={`item-name-${locale}`}
                    value={translations[locale]?.name || ''}
                    onChange={(e) => setTranslations((prev) => ({
                      ...prev,
                      [locale]: { ...prev[locale], name: e.target.value }
                    }))}
                    placeholder={formData.name || 'Translation...'}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`item-desc-${locale}`}>Description</Label>
                  <Textarea
                    id={`item-desc-${locale}`}
                    value={translations[locale]?.description || ''}
                    onChange={(e) => setTranslations((prev) => ({
                      ...prev,
                      [locale]: { ...prev[locale], description: e.target.value }
                    }))}
                    placeholder={formData.description || 'Translation...'}
                    rows={2}
                  />
                </div>
              </div>
            ))}
          </TabsContent>
        </Tabs>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSave}>
            {isNew ? 'Create' : 'Save'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
