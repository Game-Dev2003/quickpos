import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// ============================================
// TYPES
// ============================================
export type Category = {
  id: string
  name: string
  icon: string
  color: string
  created_at: string
}

export type Product = {
  id: string
  name: string
  price: number
  cost_price: number
  category_id: string | null
  image_url: string | null
  stock: number
  min_stock: number
  is_available: boolean
  created_at: string
  categories?: Category
}

export type Table = {
  id: string
  name: string
  capacity: number
  status: 'available' | 'occupied' | 'reserved'
  created_at: string
}

export type Order = {
  id: string
  table_id: string | null
  table_name: string | null
  status: 'pending' | 'paid' | 'cancelled'
  subtotal: number
  discount: number
  total: number
  cost_total: number
  profit: number
  payment_method: 'cash' | 'card' | 'qr'
  note: string | null
  created_at: string
  paid_at: string | null
  order_items?: OrderItem[]
}

export type OrderItem = {
  id: string
  order_id: string
  product_id: string | null
  product_name: string
  product_price: number
  product_cost: number
  qty: number
  subtotal: number
  cost_subtotal: number
}

export type StockLog = {
  id: string
  product_id: string
  product_name: string
  type: 'in' | 'out' | 'adjust'
  qty_change: number
  qty_before: number
  qty_after: number
  note: string | null
  order_id: string | null
  created_at: string
}

export type CartItem = {
  product: Product
  qty: number
}