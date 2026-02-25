'use client'

import { useState } from 'react'
import { CartItem, Table, supabase } from '@/lib/supabase'
import { X, Banknote, CreditCard, QrCode } from 'lucide-react'
import { formatTHB, formatLAK, thbToLak, lakToThb } from '@/lib/currency'

interface Props {
  items: CartItem[]
  selectedTable: Table | null
  onClose: () => void
  onSuccess: (orderId: string) => void
}

const PAYMENT = [
  { id: 'cash', label: 'เงินสด', icon: Banknote },
  { id: 'card', label: 'บัตร', icon: CreditCard },
  { id: 'qr', label: 'QR', icon: QrCode },
]

export default function CheckoutModal({ items, selectedTable, onClose, onSuccess }: Props) {
  const [method, setMethod] = useState<'cash' | 'card' | 'qr'>('cash')
  const [discount, setDiscount] = useState(0)
  const [cash, setCash] = useState('')
  const [cashCurrency, setCashCurrency] = useState<'THB' | 'LAK'>('LAK') // ✅ เพิ่ม: รับเงินเป็น LAK/THB
  const [note, setNote] = useState('')
  const [loading, setLoading] = useState(false)

  const subtotal = items.reduce((s, i) => s + Number(i.product.price) * i.qty, 0)
  const costTotal = items.reduce((s, i) => s + Number(i.product.cost_price) * i.qty, 0)
  const total = Math.max(0, subtotal - Number(discount || 0))
  const profit = total - costTotal

  // ✅ รับเงินสด: ถ้าเลือก LAK ให้แปลงกลับเป็น THB ก่อนคำนวณเงินทอน
  const cashNum = parseFloat(cash) || 0
  const cashTHB =
    method !== 'cash' ? 0 : cashCurrency === 'LAK' ? lakToThb(cashNum) : cashNum

  const change = method === 'cash' ? cashTHB - total : 0

  const handlePay = async () => {
    setLoading(true)
    let createdOrderId: string | null = null

    try {
      // 1) สร้าง order (เก็บเป็น THB เหมือนเดิม)
      const { data: order, error: orderErr } = await supabase
        .from('orders')
        .insert({
          table_id: selectedTable?.id || null,
          table_name: selectedTable?.name || 'Takeaway',
          status: 'paid',
          subtotal,
          discount,
          total,
          cost_total: costTotal,
          profit,
          payment_method: method,
          note: note || null,
          paid_at: new Date().toISOString(),
        })
        .select()
        .single()

      if (orderErr) throw orderErr
      createdOrderId = order.id

      // 2) สร้าง order_items (trigger จะ deduct stock อัตโนมัติ)
      const { error: itemsErr } = await supabase.from('order_items').insert(
        items.map(({ product, qty }) => ({
          order_id: order.id,
          product_id: product.id,
          product_name: product.name,
          product_price: product.price,
          product_cost: product.cost_price,
          qty,
          subtotal: Number(product.price) * qty,
          cost_subtotal: Number(product.cost_price) * qty,
        }))
      )
      if (itemsErr) throw itemsErr

      // 3) อัปเดตโต๊ะ → ว่าง
      if (selectedTable) {
        const { error: tableErr } = await supabase
          .from('tables')
          .update({ status: 'available' })
          .eq('id', selectedTable.id)

        if (tableErr) throw tableErr
      }

      onSuccess(order.id)
    } catch (err: any) {
      console.error(err)

      // ถ้า order_items fail → ลบ order ทิ้งกันค้าง
      if (createdOrderId) {
        await supabase.from('orders').delete().eq('id', createdOrderId)
      }

      const msg = err?.message || 'เกิดข้อผิดพลาด กรุณาลองใหม่'
      if (msg.includes('Not enough stock') || msg.toLowerCase().includes('not enough stock')) {
        alert('สต็อกไม่พอ / ของหมด')
      } else {
        alert(msg)
      }
    } finally {
      setLoading(false)
    }
  }

  const inp = {
    width: '100%',
    padding: '9px 12px',
    background: '#0e0e0e',
    border: '1px solid #2a2a2a',
    borderRadius: 8,
    color: '#f0f0f0',
    fontSize: 13,
    outline: 'none',
    fontFamily: 'Prompt, sans-serif',
  } as React.CSSProperties

  const btnCashCurrency = (active: boolean): React.CSSProperties => ({
    flex: 1,
    padding: '8px 10px',
    borderRadius: 10,
    border: active ? '1px solid #f97316' : '1px solid #2a2a2a',
    background: active ? 'rgba(249,115,22,0.12)' : '#0e0e0e',
    color: active ? '#f97316' : '#777',
    cursor: 'pointer',
    fontWeight: 800,
    fontSize: 12,
  })

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 200,
        background: 'rgba(0,0,0,0.85)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backdropFilter: 'blur(6px)',
      }}
    >
      <div
        style={{
          background: '#161616',
          border: '1px solid #2a2a2a',
          borderRadius: 16,
          width: 420,
          maxHeight: '92vh',
          overflow: 'auto',
          padding: 24,
          boxShadow: '0 24px 80px rgba(0,0,0,0.7)',
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 18 }}>
          <h2 style={{ fontSize: 17, fontWeight: 700, margin: 0 }}>💳 ชำระเงิน</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#555', cursor: 'pointer' }}>
            <X size={20} />
          </button>
        </div>

        {/* Summary */}
        <div style={{ background: '#0e0e0e', borderRadius: 10, padding: 14, marginBottom: 16 }}>
          {items.map(({ product, qty }) => {
            const lineTotal = Number(product.price) * qty
            return (
              <div
                key={product.id}
                style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, padding: '3px 0', color: '#aaa' }}
              >
                <span>
                  {product.name} × {qty}
                </span>
                <span>
                  {formatTHB(lineTotal)} ({formatLAK(thbToLak(lineTotal))})
                </span>
              </div>
            )
          })}

          <div style={{ borderTop: '1px dashed #2a2a2a', marginTop: 8, paddingTop: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#555', marginBottom: 2 }}>
              <span>กำไรโดยประมาณ</span>
              <span style={{ color: '#22c55e' }}>
                {formatTHB(profit)} ({formatLAK(thbToLak(profit))})
              </span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 16, fontWeight: 700 }}>
              <span style={{ color: '#aaa' }}>รวม</span>
              <span style={{ color: '#f97316' }}>
                {formatTHB(total)} ({formatLAK(thbToLak(total))})
              </span>
            </div>
          </div>
        </div>

        {/* Discount */}
        <div style={{ marginBottom: 14 }}>
          <label style={{ fontSize: 11, color: '#666', display: 'block', marginBottom: 5 }}>ส่วนลด (THB)</label>
          <input
            type="number"
            min={0}
            value={discount || ''}
            onChange={(e) => setDiscount(+e.target.value || 0)}
            placeholder="0"
            style={inp}
          />
          <div style={{ marginTop: 6, fontSize: 11, color: '#666' }}>
            ตัวอย่างเป็นกีบ: {formatLAK(thbToLak(Number(discount || 0)))}
          </div>
        </div>

        {/* Payment Method */}
        <div style={{ marginBottom: 14 }}>
          <label style={{ fontSize: 11, color: '#666', display: 'block', marginBottom: 6 }}>วิธีชำระ</label>
          <div style={{ display: 'flex', gap: 8 }}>
            {PAYMENT.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setMethod(id as any)}
                style={{
                  flex: 1,
                  padding: '10px 6px',
                  background: method === id ? 'rgba(249,115,22,0.12)' : '#0e0e0e',
                  border: method === id ? '1px solid #f97316' : '1px solid #2a2a2a',
                  borderRadius: 8,
                  color: method === id ? '#f97316' : '#555',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 4,
                  fontSize: 11,
                  fontWeight: 500,
                  transition: 'all 0.15s',
                }}
              >
                <Icon size={17} />
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Cash received */}
        {method === 'cash' && (
          <div style={{ marginBottom: 14 }}>
            <label style={{ fontSize: 11, color: '#666', display: 'block', marginBottom: 5 }}>
              รับเงินมา ({cashCurrency === 'LAK' ? 'LAK' : 'THB'})
            </label>

            {/* สลับสกุลเงินที่รับ */}
            <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
              <button type="button" onClick={() => setCashCurrency('LAK')} style={btnCashCurrency(cashCurrency === 'LAK')}>
                รับเป็น LAK
              </button>
              <button type="button" onClick={() => setCashCurrency('THB')} style={btnCashCurrency(cashCurrency === 'THB')}>
                รับเป็น THB
              </button>
            </div>

            <input
              type="number"
              value={cash}
              onChange={(e) => setCash(e.target.value)}
              placeholder={cashCurrency === 'LAK' ? String(Math.round(thbToLak(total))) : total.toFixed(0)}
              style={inp}
            />

            <div style={{ marginTop: 6, fontSize: 11, color: '#666' }}>
              เทียบเท่า: {formatTHB(cashTHB)} ({formatLAK(thbToLak(cashTHB))})
            </div>

            {change > 0 && (
              <div style={{ marginTop: 6, fontSize: 13, color: '#22c55e', fontWeight: 600 }}>
                💰 เงินทอน {formatTHB(change)} ({formatLAK(thbToLak(change))})
              </div>
            )}

            {change < 0 && (
              <div style={{ marginTop: 6, fontSize: 12, color: '#fca5a5', fontWeight: 800 }}>
                เงินไม่พอ (ขาด {formatTHB(Math.abs(change))} / {formatLAK(thbToLak(Math.abs(change)))})
              </div>
            )}
          </div>
        )}

        {/* Note */}
        <div style={{ marginBottom: 18 }}>
          <label style={{ fontSize: 11, color: '#666', display: 'block', marginBottom: 5 }}>หมายเหตุ</label>
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="เพิ่มหมายเหตุ..." style={inp} />
        </div>

        {/* Confirm */}
        <button
          onClick={handlePay}
          disabled={loading}
          style={{
            width: '100%',
            padding: 14,
            background: loading ? '#222' : 'linear-gradient(135deg, #f97316, #ea580c)',
            border: 'none',
            borderRadius: 10,
            color: 'white',
            fontSize: 15,
            fontWeight: 700,
            cursor: loading ? 'not-allowed' : 'pointer',
            boxShadow: loading ? 'none' : '0 4px 16px rgba(249,115,22,0.35)',
          }}
        >
          {loading ? 'กำลังบันทึก...' : `✓ ยืนยันชำระ ${formatTHB(total)} (${formatLAK(thbToLak(total))})`}
        </button>
      </div>
    </div>
  )
}