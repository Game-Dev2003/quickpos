'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabase, Product, Category, Table, CartItem } from '@/lib/supabase'
import Sidebar from '@/app/components/Sidebar'
import Cart from '@/app/components/Cart'
import CheckoutModal from '@/app/components/CheckoutModal'
import ReceiptModal from '@/app/components/ReceiptModal'
import { Search, ChevronDown, AlertTriangle, LogOut } from 'lucide-react'

export default function CashierPage() {
  const router = useRouter()

  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [tables, setTables] = useState<Table[]>([])
  const [selCat, setSelCat] = useState('all')
  const [selTable, setSelTable] = useState<Table | null>(null)
  const [cart, setCart] = useState<CartItem[]>([])
  const [search, setSearch] = useState('')
  const [showCheckout, setShowCheckout] = useState(false)
  const [receipt, setReceipt] = useState<{ orderId: string; total: number; discount: number } | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    const [{ data: cats }, { data: prods }, { data: tabs }] = await Promise.all([
      supabase.from('categories').select('*').order('name'),
      supabase.from('products').select('*, categories(*)').eq('is_available', true).order('name'),
      supabase.from('tables').select('*').order('name'),
    ])
    setCategories(cats || [])
    setProducts(prods || [])
    setTables(tabs || [])
    setLoading(false)
  }

  const logout = async () => {
    const { error } = await supabase.auth.signOut()
    if (error) return alert(error.message)

    router.push('/login')
    router.refresh()
  }

  const filtered = products.filter(p => {
    const catOk = selCat === 'all' || p.category_id === selCat
    const searchOk = p.name.toLowerCase().includes(search.toLowerCase())
    return catOk && searchOk
  })

  const addToCart = (product: Product) => {
    if (product.stock <= 0) return
    setCart(prev => {
      const ex = prev.find(i => i.product.id === product.id)
      if (ex) {
        if (ex.qty >= product.stock) return prev // ห้ามเกิน stock
        return prev.map(i => (i.product.id === product.id ? { ...i, qty: i.qty + 1 } : i))
      }
      return [...prev, { product, qty: 1 }]
    })
  }

  const updateQty = (productId: string, delta: number) => {
    setCart(prev =>
      prev
        .map(i => (i.product.id === productId ? { ...i, qty: Math.max(0, i.qty + delta) } : i))
        .filter(i => i.qty > 0)
    )
  }

  const handleSuccess = (orderId: string) => {
    const subtotal = cart.reduce((s, i) => s + i.product.price * i.qty, 0)
    setShowCheckout(false)
    setReceipt({ orderId, total: subtotal, discount: 0 })
  }

  const handleReceiptClose = () => {
    setReceipt(null)
    setCart([])
    setSelTable(null)
    loadData()
  }

  const lowStock = products.filter(p => p.stock <= p.min_stock && p.stock > 0)
  const outStock = products.filter(p => p.stock <= 0)

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden', background: '#0c0c0c' }}>
      <Sidebar />

      {/* Main */}
      <div style={{ flex: 1, marginLeft: 72, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {/* Stock Alerts */}
        {(lowStock.length > 0 || outStock.length > 0) && (
          <div
            style={{
              padding: '8px 16px',
              background: '#1a1100',
              borderBottom: '1px solid #3a2500',
              display: 'flex',
              gap: 16,
              flexWrap: 'wrap',
            }}
          >
            {outStock.length > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: '#ef4444' }}>
                <AlertTriangle size={13} />
                หมด: {outStock.map(p => p.name).join(', ')}
              </div>
            )}
            {lowStock.length > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: '#f97316' }}>
                <AlertTriangle size={13} />
                ใกล้หมด: {lowStock.map(p => `${p.name} (${p.stock})`).join(', ')}
              </div>
            )}
          </div>
        )}

        {/* Toolbar */}
        <div
          style={{
            padding: '12px 16px',
            borderBottom: '1px solid #1e1e1e',
            display: 'flex',
            gap: 10,
            alignItems: 'center',
          }}
        >
          <div style={{ position: 'relative', flex: 1 }}>
            <Search
              size={14}
              style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#444' }}
            />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="ค้นหาสินค้า..."
              style={{
                width: '100%',
                padding: '8px 12px 8px 30px',
                background: '#161616',
                border: '1px solid #2a2a2a',
                borderRadius: 8,
                color: '#f0f0f0',
                fontSize: 13,
                outline: 'none',
                fontFamily: 'Prompt,sans-serif',
              }}
            />
          </div>

          {/* Table select */}
          <div style={{ position: 'relative' }}>
            <select
              value={selTable?.id || ''}
              onChange={e => setSelTable(tables.find(t => t.id === e.target.value) || null)}
              style={{
                padding: '8px 28px 8px 10px',
                background: '#161616',
                border: selTable ? '1px solid #f97316' : '1px solid #2a2a2a',
                borderRadius: 8,
                color: selTable ? '#f97316' : '#666',
                fontSize: 12,
                outline: 'none',
                cursor: 'pointer',
                appearance: 'none',
                fontFamily: 'Prompt,sans-serif',
              }}
            >
              <option value="">เลือกโต๊ะ</option>
              {tables.map(t => (
                <option key={t.id} value={t.id}>
                  {t.name} {t.status === 'available' ? '✓' : t.status === 'occupied' ? '●' : '◆'}
                </option>
              ))}
            </select>
            <ChevronDown
              size={13}
              style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', color: '#444', pointerEvents: 'none' }}
            />
          </div>

          {/* Logout */}
          <button
            onClick={logout}
            style={{
              padding: '8px 12px',
              background: '#141414',
              border: '1px solid #2a2a2a',
              borderRadius: 8,
              color: '#f97316',
              cursor: 'pointer',
              fontWeight: 800,
              fontSize: 12,
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              fontFamily: 'Prompt,sans-serif',
            }}
          >
            <LogOut size={14} />
            Logout
          </button>
        </div>

        {/* Categories */}
        <div style={{ display: 'flex', gap: 6, padding: '8px 16px', borderBottom: '1px solid #1a1a1a', overflowX: 'auto' }}>
          {[{ id: 'all', name: 'ทั้งหมด', icon: '🔖' }, ...categories].map(cat => (
            <button
              key={cat.id}
              onClick={() => setSelCat(cat.id)}
              style={{
                padding: '5px 12px',
                borderRadius: 20,
                border: 'none',
                cursor: 'pointer',
                background: selCat === cat.id ? '#f97316' : '#1a1a1a',
                color: selCat === cat.id ? 'white' : '#666',
                fontSize: 11,
                fontWeight: 500,
                whiteSpace: 'nowrap',
                fontFamily: 'Prompt,sans-serif',
              }}
            >
              {(cat as any).icon} {(cat as any).name}
            </button>
          ))}
        </div>

        {/* Products Grid */}
        <div style={{ flex: 1, overflowY: 'auto', padding: 14 }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: 60, color: '#333' }}>กำลังโหลด...</div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: 10 }}>
              {filtered.map(product => {
                const inCart = cart.find(i => i.product.id === product.id)
                const outOfStockItem = product.stock <= 0
                const lowStockItem = product.stock > 0 && product.stock <= product.min_stock

                return (
                  <button
                    key={product.id}
                    onClick={() => addToCart(product)}
                    disabled={outOfStockItem}
                    style={{
                      background: inCart ? '#1c170e' : '#161616',
                      border: inCart ? '1px solid #f97316' : outOfStockItem ? '1px solid #2a1a1a' : '1px solid #222',
                      borderRadius: 10,
                      padding: 12,
                      cursor: outOfStockItem ? 'not-allowed' : 'pointer',
                      textAlign: 'left',
                      position: 'relative',
                      opacity: outOfStockItem ? 0.5 : 1,
                      transition: 'all 0.12s',
                    }}
                  >
                    {inCart && (
                      <div
                        style={{
                          position: 'absolute',
                          top: 6,
                          right: 6,
                          background: '#f97316',
                          color: 'white',
                          borderRadius: '50%',
                          width: 18,
                          height: 18,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: 10,
                          fontWeight: 700,
                        }}
                      >
                        {inCart.qty}
                      </div>
                    )}

                    <div style={{ fontSize: 22, marginBottom: 5 }}>{(product as any).categories?.icon || '🏷️'}</div>

                    <div style={{ fontSize: 11, color: '#ddd', fontWeight: 500, marginBottom: 3, lineHeight: 1.3 }}>
                      {product.name}
                    </div>

                    <div style={{ fontSize: 13, color: '#f97316', fontWeight: 700 }}>฿{product.price.toFixed(0)}</div>

                    <div
                      style={{
                        marginTop: 4,
                        fontSize: 10,
                        color: outOfStockItem ? '#ef4444' : lowStockItem ? '#f97316' : '#3a3a3a',
                      }}
                    >
                      {outOfStockItem ? '❌ หมด' : lowStockItem ? `⚠️ เหลือ ${product.stock}` : `stock: ${product.stock}`}
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* Cart */}
      <div style={{ width: 270, flexShrink: 0 }}>
        <Cart
          items={cart}
          selectedTable={selTable}
          onUpdateQty={updateQty}
          onRemove={id => setCart(prev => prev.filter(i => i.product.id !== id))}
          onCheckout={() => setShowCheckout(true)}
          onClear={() => setCart([])}
        />
      </div>

      {showCheckout && (
        <CheckoutModal
          items={cart}
          selectedTable={selTable}
          onClose={() => setShowCheckout(false)}
          onSuccess={handleSuccess}
        />
      )}

      {receipt && (
        <ReceiptModal
          orderId={receipt.orderId}
          items={cart}
          selectedTable={selTable}
          total={receipt.total}
          discount={receipt.discount}
          onClose={handleReceiptClose}
        />
      )}
    </div>
  )
}