'use client'
import { CartItem, Table } from '@/lib/supabase'
import { X, Printer, CheckCircle } from 'lucide-react'
import { formatTHB, formatLAK, thbToLak } from '@/lib/currency'

interface Props {
  orderId: string
  items: CartItem[]
  selectedTable: Table | null
  total: number
  discount: number
  onClose: () => void
}

export default function ReceiptModal({ orderId, items, selectedTable, total, discount, onClose }: Props) {
  const subtotal = items.reduce((s, i) => s + i.product.price * i.qty, 0)
  const now = new Date()

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 200,
      background: 'rgba(0,0,0,0.85)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      backdropFilter: 'blur(6px)',
    }}>
      <div style={{
        background: '#1f1b1b', border: '1px solid #2a2a2a',
        borderRadius: 16, width: 360, padding: 24,
        boxShadow: '0 24px 80px rgba(0,0,0,0.7)',
      }}>
        {/* Success */}
        <div style={{ textAlign: 'center', marginBottom: 20 }}>
          <CheckCircle size={44} color="#22c55e" style={{ marginBottom: 8 }} />
          <div style={{ fontSize: 16, fontWeight: 700, color: '#22c55e' }}>paid!</div>
          <div style={{ fontSize: 12, color: '#555', marginTop: 4 }}>Order #{orderId.slice(0, 8).toUpperCase()}</div>
        </div>

        {/* Receipt */}
        <div id="receipt" style={{
          background: 'white', color: '#111',
          borderRadius: 8, padding: 16,
          fontFamily: 'monospace', fontSize: 12,
          marginBottom: 16,
        }}>
          <div style={{ textAlign: 'center', marginBottom: 10 }}>
            <div style={{ fontSize: 15, fontWeight: 700 }}>⚡ QuickPOS for CAFE</div>
            <div style={{ fontSize: 10, color: '#888' }}>Thank you for using our service</div>
          </div>

          <div style={{ fontSize: 10, color: '#666', marginBottom: 8, lineHeight: 1.7 }}>
            <div>#{orderId.slice(0, 8).toUpperCase()}</div>
            <div>table: {selectedTable?.name || 'Takeaway'}</div>
            <div>{now.toLocaleString('th-TH')}</div>
          </div>

          <div style={{ borderTop: '1px dashed #ccc', paddingTop: 8, marginBottom: 8 }}>
            {items.map(({ product, qty }) => (
              <div key={product.id} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                <span>{product.name} ×{qty}</span>
                <span>
                  {formatTHB(Number(product.price) * qty)} ({formatLAK(thbToLak(Number(product.price) * qty))})
                </span>
              </div>
            ))}
          </div>

          {discount > 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#888', marginBottom: 2 }}>
              <span>discount</span>
              <span>
                -{formatTHB(discount)} ({formatLAK(thbToLak(discount))})
              </span>
            </div>
          )}

          <div style={{ borderTop: '1px dashed #ccc', paddingTop: 6, display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: 14 }}>
            <span>total</span>
            <span>
              {formatTHB(total)} ({formatLAK(thbToLak(total))})
            </span>
          </div>

          {/* (optional) subtotal show - ไม่กระทบของเดิม แต่อยากให้มีค่อยเปิดใช้
          <div style={{ marginTop: 6, fontSize: 10, color: '#666', display: 'flex', justifyContent: 'space-between' }}>
            <span>subtotal</span>
            <span>{formatTHB(subtotal)} ({formatLAK(thbToLak(subtotal))})</span>
          </div>
          */}
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={() => window.print()} style={{
            flex: 1, padding: '10px', background: '#1e1e1e',
            border: '1px solid #2a2a2a', borderRadius: 8,
            color: '#888', cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontSize: 12,
          }}>
            <Printer size={15} /> print
          </button>

          <button onClick={onClose} style={{
            flex: 2, padding: '10px',
            background: 'linear-gradient(135deg, #f97316, #ea580c)',
            border: 'none', borderRadius: 8, color: 'white',
            cursor: 'pointer', fontSize: 13, fontWeight: 600,
          }}>
            next order →
          </button>
        </div>
      </div>
    </div>
  )
}