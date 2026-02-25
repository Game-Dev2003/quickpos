'use client'

import Link from 'next/link'
import { CartItem, Table } from '@/lib/supabase'
import { Minus, Plus, Trash2, ShoppingCart, X } from 'lucide-react'
import { formatTHB, formatLAK, thbToLak } from '@/lib/currency'

interface Props {
  items: CartItem[]
  selectedTable: Table | null
  onUpdateQty: (productId: string, delta: number) => void
  onRemove: (productId: string) => void
  onCheckout: () => void
  onClear: () => void
}

export default function Cart({ items, selectedTable, onUpdateQty, onRemove, onCheckout, onClear }: Props) {
  const subtotal = items.reduce((s, i) => s + i.product.price * i.qty, 0)
  const totalQty = items.reduce((s, i) => s + i.qty, 0)

  return (
    <div style={{
      display: 'flex', flexDirection: 'column', height: '100%',
      background: '#131313', borderLeft: '1px solid #222',
    }}>
      {/* Header */}
      <div style={{
        padding: '14px 16px', borderBottom: '1px solid #222',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      }}>
        <div>
          <div style={{ fontWeight: 700, fontSize: 14, display: 'flex', alignItems: 'center', gap: 6 }}>
            <ShoppingCart size={16} color="#f97316" />
            orders
            {totalQty > 0 && (
              <span style={{
                background: '#f97316', color: 'white',
                borderRadius: 20, padding: '1px 7px', fontSize: 11,
              }}>{totalQty}</span>
            )}
          </div>

          {selectedTable && (
            <div style={{ fontSize: 11, color: '#f97316', marginTop: 3, display: 'flex', gap: 8, alignItems: 'center' }}>
              <span>📍 {selectedTable.name}</span>

              <Link
                href="/tables"
                style={{
                  color: '#f97316',
                  fontWeight: 800,
                  textDecoration: 'none',
                  border: '1px solid rgba(249,115,22,0.35)',
                  background: 'rgba(249,115,22,0.10)',
                  padding: '2px 8px',
                  borderRadius: 999,
                  fontSize: 10,
                }}
              >
                change table
              </Link>
            </div>
          )}
        </div>

        {items.length > 0 && (
          <button onClick={onClear} style={{
            background: '#1e1e1e', border: '1px solid #333', borderRadius: 6,
            color: '#666', cursor: 'pointer', padding: '4px 8px', fontSize: 11,
            display: 'flex', alignItems: 'center', gap: 4,
          }}>
            <X size={12} /> ล้าง
          </button>
        )}
      </div>

      {/* Items */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '6px 0' }}>
        {items.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '50px 16px', color: '#333' }}>
            <ShoppingCart size={36} style={{ marginBottom: 10, opacity: 0.4 }} />
            <div style={{ fontSize: 13 }}>no have list</div>
            <div style={{ fontSize: 11, marginTop: 4, color: '#2a2a2a' }}>click add cart</div>
          </div>
        ) : items.map(({ product, qty }) => (
          <div key={product.id} style={{
            padding: '10px 14px', borderBottom: '1px solid #1a1a1a',
            display: 'flex', alignItems: 'center', gap: 8,
          }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 12, fontWeight: 500, color: '#eee', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {product.name}
              </div>

              {/* ✅ THB + LAK */}
              <div style={{ fontSize: 11, color: '#f97316', marginTop: 2 }}>
                {formatTHB(Number(product.price))} × {qty} ={' '}
                <strong>
                  {formatTHB(Number(product.price) * qty)} ({formatLAK(thbToLak(Number(product.price) * qty))})
                </strong>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
              <button onClick={() => onUpdateQty(product.id, -1)} style={{
                width: 22, height: 22, borderRadius: 5, background: '#222',
                border: 'none', color: '#aaa', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}><Minus size={10} /></button>

              <span style={{ width: 18, textAlign: 'center', fontSize: 12, fontWeight: 700 }}>{qty}</span>

              <button onClick={() => onUpdateQty(product.id, 1)} style={{
                width: 22, height: 22, borderRadius: 5, background: '#f97316',
                border: 'none', color: 'white', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}><Plus size={10} /></button>

              <button onClick={() => onRemove(product.id)} style={{
                width: 22, height: 22, borderRadius: 5, background: 'none',
                border: 'none', color: '#3a3a3a', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center', marginLeft: 2,
              }}><Trash2 size={11} /></button>
            </div>
          </div>
        ))}
      </div>

      {/* Footer */}
      {items.length > 0 && (
        <div style={{ padding: '14px 16px', borderTop: '1px solid #222' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#666', marginBottom: 4 }}>
            <span>{totalQty} รายการ</span>
            <span>{formatTHB(subtotal)} ({formatLAK(thbToLak(subtotal))})</span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 20, fontWeight: 700, marginBottom: 14 }}>
            <span style={{ color: '#aaa' }}>รวม</span>
            <span style={{ color: '#f97316' }}>
              {formatTHB(subtotal)} ({formatLAK(thbToLak(subtotal))})
            </span>
          </div>

          <button onClick={onCheckout} style={{
            width: '100%', padding: '13px',
            background: 'linear-gradient(135deg, #f97316, #ea580c)',
            border: 'none', borderRadius: 10, color: 'white',
            fontSize: 14, fontWeight: 700, cursor: 'pointer',
            boxShadow: '0 4px 16px rgba(249,115,22,0.35)',
            letterSpacing: 0.5,
          }}>
            pay →
          </button>
        </div>
      )}
    </div>
  )
}