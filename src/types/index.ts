// Type definitions for the application

export interface Restaurant {
  id: string
  name: string
  slug: string
  description?: string
  logo?: string
  address?: string
  phone?: string
  email?: string
  currency: string
  timezone: string
  taxRate: number
  isOpen: boolean
  acceptingOrders: boolean
  estimatedPrepTime: number
  settings: Record<string, unknown>
}

export interface Category {
  id: string
  restaurantId: string
  name: string
  description?: string
  image?: string
  displayOrder: number
  isActive: boolean
  translations: Record<string, string>
  menuItems?: MenuItem[]
}

export interface MenuItem {
  id: string
  categoryId: string
  name: string
  description?: string
  price: number
  image?: string
  isAvailable: boolean
  isFeatured: boolean
  allergens: string[]
  dietaryTags: string[]
  preparationTime?: number
  calories?: number
  displayOrder: number
  maxQuantity?: number
  translations: Record<string, { name?: string; description?: string }>
  modifiers: MenuModifier[]
  category?: Category
}

export interface MenuModifier {
  id: string
  name: string
  required: boolean
  maxSelections?: number
  options: MenuModifierOption[]
}

export interface MenuModifierOption {
  id: string
  name: string
  priceAdjust: number
}

export interface Table {
  id: string
  restaurantId: string
  number: string
  section: string
  capacity: number
  qrCode?: string
  qrToken: string
  isActive: boolean
}

export interface Order {
  id: string
  orderNumber: number
  restaurantId: string
  tableId?: string
  table?: Table
  orderType: OrderType
  customerName?: string
  customerPhone?: string
  customerEmail?: string
  status: OrderStatus
  subtotal: number
  taxAmount: number
  tipAmount: number
  total: number
  paymentStatus: PaymentStatus
  paymentMethod?: string
  stripePaymentId?: string
  stripeSessionId?: string
  estimatedReadyAt?: Date
  completedAt?: Date
  specialInstructions?: string
  createdAt: Date
  updatedAt: Date
  items: OrderItem[]
}

export interface OrderItem {
  id: string
  orderId: string
  menuItemId: string
  menuItem?: MenuItem
  quantity: number
  unitPrice: number
  totalPrice: number
  selectedModifiers: SelectedModifier[]
  specialInstructions?: string
  status: OrderItemStatus
}

export interface SelectedModifier {
  modifierId: string
  modifierName: string
  optionId: string
  optionName: string
  priceAdjust: number
}

export type OrderType = 'DINE_IN' | 'TAKEAWAY'
export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'PREPARING' | 'READY' | 'SERVED' | 'COMPLETED' | 'CANCELLED'
export type OrderItemStatus = 'PENDING' | 'PREPARING' | 'READY' | 'SERVED'
export type PaymentStatus = 'UNPAID' | 'PENDING' | 'PAID' | 'REFUNDED' | 'FAILED'

// Cart types
export interface CartItem {
  id: string // Unique ID for this cart item (menuItemId + modifiers combo)
  menuItem: MenuItem
  quantity: number
  selectedModifiers: SelectedModifier[]
  specialInstructions?: string
  unitPrice: number // Base price + modifiers
  totalPrice: number // unitPrice * quantity
}

export interface Cart {
  items: CartItem[]
  tableId?: string
  tableNumber?: string
  orderType: OrderType
  specialInstructions?: string
}

// API response types
export interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: string
  message?: string
}

// Form types
export interface MenuItemFormData {
  name: string
  description?: string
  price: number
  categoryId: string
  image?: string
  isAvailable: boolean
  isFeatured: boolean
  allergens: string[]
  dietaryTags: string[]
  preparationTime?: number
  calories?: number
  modifiers: MenuModifier[]
}

export interface CategoryFormData {
  name: string
  description?: string
  image?: string
  displayOrder: number
  isActive: boolean
}

export interface TableFormData {
  number: string
  section: string
  capacity: number
  isActive: boolean
}
