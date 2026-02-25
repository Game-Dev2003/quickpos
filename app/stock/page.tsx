'use client'
import { useState, useEffect } from 'react'
import { supabase, Product, StockLog } from '@/lib/supabase'
import Sidebar from '@/app/components/Sidebar'
import { Plus, Minus, RefreshCw, AlertTriangle, Package, History, X } from 'lucide-react'

type Tab = 'overview' | 'history'

interface AdjustModal {
  product: Product
  type: 'in' | 'adjust'
}

export default function StockPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [logs, setLogs] = useState<StockLog[]>([])
  const [tab, setTab] = useState<Tab>('overview')
  const [modal, setModal] = useState<AdjustModal | null>(null)
  const [qty, setQty] = useState('')
  const [note, setNote] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [filter, setFilter] = useState<'all' | 'low' | 'out'>('all')

  useEffect(() => { loadData() }, [])

  const loadData = async () => {
    setLoading(true)
    const [{ data: prods }, { data: stockLogs }] = await Promise.all([
      supabase.from('products').select('*, categories(*)').order('name'),
      supabase.from('stock_logs').select('*').order('created_at', { ascending: false }).limit(100),
    ])
    setProducts(prods || [])
    setLogs(stockLogs || [])
    setLoading(false)
  }

  const handleAdjust = async () => {
    if (!modal || !qty) return
    setSaving(true)
    try {
      const qtyNum = parseInt(qty)
      const before = modal.product.stock
      const after = modal.type === 'in' ? before + qtyNum : qtyNum

      // อัปเดต stock
      await supabase
        .from('products')
        .update({ stock: after })
        .eq('id', modal.product.id)

      // บันทึก log
      await supabase.from('stock_logs').insert({
        product_id: modal.product.id,
        product_name: modal.product.name,
        type: modal.type,
        qty_change: modal.type === 'in' ? qtyNum : after - before,
        qty_before: before,
        qty_after: after,
        note: note || (modal.type === 'in' ? 'เติม stock' : 'ปรับ stock'),
      })

      setModal(null)
      setQty('')
      setNote('')
      loadData()
    } catch (err) {
      alert('เกิดข้อผิดพลาด')
      console.error(err)
    } finally {
      setSaving(false)
    }
  }

  const filteredProducts = products.filter(p => {
    if (filter === 'low') return p.stock > 0 && p.stock <= p.min_stock
    if (filter === 'out') return p.stock <= 0
    return true
  })

  const outCount = products.filter(p => p.stock <= 0).length
  const lowCount = products.filter(p => p.stock > 0 && p.stock <= p.min_stock).length
  const totalValue = products.reduce((s, p) => s + p.cost_price * p.stock, 0)

  const inp = {
    width: '100%', padding: '9px 12px',
    background: '#0e0e0e', border: '1px solid #2a2a2a', borderRadius: 8,
    color: '#f0f0f0', fontSize: 13, outline: 'none',
    fontFamily: 'Prompt, sans-serif',
  } as React.CSSProperties

  return (
    <div style={{ display: 'flex', height: '100vh', background: '#0c0c0c' }}>
      <Sidebar />

      <div style={{ flex: 1, marginLeft: 72, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {/* Header */}
        <div style={{ padding: '16px 20px', borderBottom: '1px solid #1e1e1e', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>📦 Manage Stock</h1>
            <div style={{ fontSize: 12, color: '#555', marginTop: 3 }}>
              total value in stock ฿{totalValue.toLocaleString('th-TH', { minimumFractionDigits: 0 })}
            </div>
          </div>
          <button onClick={loadData} style={{
            background: '#161616', border: '1px solid #2a2a2a', borderRadius: 8,
            padding: '7px 12px', color: '#666', cursor: 'pointer',
            display: 'flex', alignItems: 'center', gap: 6, fontSize: 12,
            fontFamily: 'Prompt,sans-serif',
          }}>
            <RefreshCw size={13} /> รีเฟรช
          </button>
        </div>

        {/* Stat Cards */}
        <div style={{ display: 'flex', gap: 10, padding: '14px 20px', borderBottom: '1px solid #1e1e1e' }}>
          {[
            { label: 'total products', value: products.length, color: '#6366f1', onClick: () => setFilter('all') },
            { label: 'near out of stock', value: lowCount, color: '#f97316', onClick: () => setFilter('low') },
            { label: 'out of stock', value: outCount, color: '#ef4444', onClick: () => setFilter('out') },
          ].map(({ label, value, color, onClick }) => (
            <div key={label} onClick={onClick} style={{
              flex: 1, background: '#161616',
              border: `1px solid ${color}33`,
              borderRadius: 10, padding: '12px 16px', cursor: 'pointer',
              transition: 'all 0.15s',
            }}>
              <div style={{ fontSize: 24, fontWeight: 700, color }}>{value}</div>
              <div style={{ fontSize: 11, color: '#555', marginTop: 2 }}>{label}</div>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 0, borderBottom: '1px solid #1e1e1e', padding: '0 20px' }}>
          {([
            { id: 'overview', label: '📋 Stock ทั้งหมด', icon: Package },
            { id: 'history',  label: '📜 ประวัติ',       icon: History  },
          ] as const).map(({ id, label }) => (
            <button key={id} onClick={() => setTab(id)} style={{
              padding: '10px 16px', background: 'none',
              border: 'none', borderBottom: tab === id ? '2px solid #f97316' : '2px solid transparent',
              color: tab === id ? '#f97316' : '#555',
              cursor: 'pointer', fontSize: 12, fontWeight: 500,
              fontFamily: 'Prompt,sans-serif', marginBottom: -1,
            }}>
              {label}
            </button>
          ))}
          {tab === 'overview' && (
            <div style={{ marginLeft: 'auto', display: 'flex', gap: 6, alignItems: 'center' }}>
              {(['all', 'low', 'out'] as const).map(f => (
                <button key={f} onClick={() => setFilter(f)} style={{
                  padding: '4px 10px', borderRadius: 20, border: 'none',
                  background: filter === f ? '#f97316' : '#1a1a1a',
                  color: filter === f ? 'white' : '#555',
                  fontSize: 10, cursor: 'pointer', fontFamily: 'Prompt,sans-serif',
                }}>
                  {f === 'all' ? 'ทั้งหมด' : f === 'low' ? 'ใกล้หมด' : 'หมดแล้ว'}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Content */}
        <div style={{ flex: 1, overflowY: 'auto', padding: 20 }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: 60, color: '#333' }}>กำลังโหลด...</div>
          ) : tab === 'overview' ? (

            /* ── Stock Overview ── */
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {filteredProducts.map(product => {
                const pct = Math.min(100, (product.stock / Math.max(product.min_stock * 3, 1)) * 100)
                const barColor = product.stock <= 0 ? '#ef4444' : product.stock <= product.min_stock ? '#f97316' : '#22c55e'
                return (
                  <div key={product.id} style={{
                    background: '#161616', border: '1px solid #222',
                    borderRadius: 10, padding: '14px 16px',
                    display: 'flex', alignItems: 'center', gap: 14,
                  }}>
                    {/* Icon */}
                    <div style={{ fontSize: 24, width: 36, textAlign: 'center', flexShrink: 0 }}>
                      {(product as any).categories?.icon || '📦'}
                    </div>

                    {/* Info */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 6 }}>
                        <div style={{ fontSize: 13, fontWeight: 600, color: '#eee' }}>{product.name}</div>
                        <div style={{ fontSize: 11, color: '#555' }}>min: {product.min_stock}</div>
                      </div>
                      {/* Bar */}
                      <div style={{ height: 4, background: '#222', borderRadius: 4, overflow: 'hidden', marginBottom: 5 }}>
                        <div style={{ height: '100%', width: `${pct}%`, background: barColor, borderRadius: 4, transition: 'width 0.3s' }} />
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#555' }}>
                        <span>cost price ฿{product.cost_price}</span>
                        <span>value ฿{(product.cost_price * product.stock).toFixed(0)}</span>
                      </div>
                    </div>

                    {/* Stock number */}
                    <div style={{ textAlign: 'center', flexShrink: 0 }}>
                      <div style={{ fontSize: 22, fontWeight: 700, color: barColor, lineHeight: 1 }}>
                        {product.stock}
                      </div>
                      <div style={{ fontSize: 10, color: '#444', marginTop: 2 }}>ชิ้น</div>
                    </div>

                    {/* Actions */}
                    <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                      <button
                        onClick={() => { setModal({ product, type: 'in' }); setQty(''); setNote('') }}
                        title="เติม stock"
                        style={{
                          width: 32, height: 32, borderRadius: 8,
                          background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.2)',
                          color: '#22c55e', cursor: 'pointer',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                        }}>
                        <Plus size={15} />
                      </button>
                      <button
                        onClick={() => { setModal({ product, type: 'adjust' }); setQty(product.stock.toString()); setNote('') }}
                        title="ปรับ stock"
                        style={{
                          width: 32, height: 32, borderRadius: 8,
                          background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.2)',
                          color: '#6366f1', cursor: 'pointer',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                        }}>
                        <Minus size={15} />
                      </button>
                    </div>
                  </div>
                )
              })}

              {filteredProducts.length === 0 && (
                <div style={{ textAlign: 'center', padding: 60, color: '#333' }}>
                  no products in this category
                </div>
              )}
            </div>

          ) : (

            /* ── Stock History ── */
            <div style={{ background: '#161616', border: '1px solid #222', borderRadius: 12, overflow: 'hidden' }}>
              {/* Table header */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: '160px 80px 80px 80px 80px 1fr',
                padding: '10px 16px',
                background: '#111', fontSize: 10, color: '#444',
                fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1,
              }}>
                <span>products</span>
                <span>type</span>
                <span>change</span>
                <span>before</span>
                <span>after</span>
                <span>note / time</span>
              </div>

              {logs.length === 0 ? (
                <div style={{ textAlign: 'center', padding: 40, color: '#333' }}>ยังไม่มีประวัติ</div>
              ) : logs.map(log => {
                const typeConfig = {
                  in:     { label: 'เติม',  color: '#22c55e', bg: 'rgba(34,197,94,0.1)'  },
                  out:    { label: 'ขายออก', color: '#ef4444', bg: 'rgba(239,68,68,0.1)'  },
                  adjust: { label: 'ปรับ',  color: '#6366f1', bg: 'rgba(99,102,241,0.1)' },
                }[log.type]

                return (
                  <div key={log.id} style={{
                    display: 'grid',
                    gridTemplateColumns: '160px 80px 80px 80px 80px 1fr',
                    padding: '11px 16px', borderTop: '1px solid #1a1a1a',
                    alignItems: 'center', fontSize: 12,
                  }}>
                    <div style={{ color: '#ddd', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {log.product_name}
                    </div>
                    <div>
                      <span style={{
                        fontSize: 10, padding: '2px 8px', borderRadius: 20,
                        background: typeConfig.bg, color: typeConfig.color, fontWeight: 600,
                      }}>
                        {typeConfig.label}
                      </span>
                    </div>
                    <div style={{ fontWeight: 700, color: log.qty_change >= 0 ? '#22c55e' : '#ef4444', fontFamily: 'JetBrains Mono,monospace' }}>
                      {log.qty_change >= 0 ? '+' : ''}{log.qty_change}
                    </div>
                    <div style={{ color: '#555', fontFamily: 'JetBrains Mono,monospace' }}>{log.qty_before}</div>
                    <div style={{ color: '#aaa', fontFamily: 'JetBrains Mono,monospace' }}>{log.qty_after}</div>
                    <div>
                      <div style={{ color: '#555', fontSize: 11 }}>{log.note || '-'}</div>
                      <div style={{ color: '#333', fontSize: 10, marginTop: 2 }}>
                        {new Date(log.created_at).toLocaleString('th-TH')}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* Adjust Modal */}
      {modal && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 200,
          background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(6px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <div style={{
            background: '#161616', border: '1px solid #2a2a2a',
            borderRadius: 16, width: 360, padding: 24,
            boxShadow: '0 24px 80px rgba(0,0,0,0.7)',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 18 }}>
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>
                {modal.type === 'in' ? '➕ เติม Stock' : '🔧 ปรับ Stock'}
              </h3>
              <button onClick={() => setModal(null)} style={{ background: 'none', border: 'none', color: '#555', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>

            {/* Product info */}
            <div style={{ background: '#0e0e0e', borderRadius: 8, padding: '10px 14px', marginBottom: 16 }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: '#eee' }}>{modal.product.name}</div>
              <div style={{ fontSize: 12, color: '#555', marginTop: 3 }}>
                Current stock: <span style={{ color: '#f97316', fontWeight: 700 }}>{modal.product.stock} items</span>
              </div>
            </div>

            <div style={{ marginBottom: 14 }}>
              <label style={{ fontSize: 11, color: '#666', display: 'block', marginBottom: 5 }}>
                {modal.type === 'in' ? 'จำนวนที่เพิ่ม' : 'ปรับเป็น (จำนวนใหม่)'}
              </label>
              <input
                type="number" min={0} value={qty}
                onChange={e => setQty(e.target.value)}
                placeholder="0" autoFocus style={inp}
              />
              {modal.type === 'in' && qty && (
                <div style={{ marginTop: 5, fontSize: 11, color: '#22c55e' }}>
                  will be {modal.product.stock + parseInt(qty || '0')} items
                </div>
              )}
              {modal.type === 'adjust' && qty && (
                <div style={{ marginTop: 5, fontSize: 11, color: '#6366f1' }}>
                  change from {modal.product.stock} → {qty} items
                  ({parseInt(qty) - modal.product.stock >= 0 ? '+' : ''}{parseInt(qty) - modal.product.stock})
                </div>
              )}
            </div>

            <div style={{ marginBottom: 18 }}>
              <label style={{ fontSize: 11, color: '#666', display: 'block', marginBottom: 5 }}>note</label>
              <input value={note} onChange={e => setNote(e.target.value)}
                placeholder={modal.type === 'in' ? 'เช่น รับสินค้าใหม่' : 'เช่น นับ stock ใหม่'}
                style={inp} />
            </div>

            <div style={{ display: 'flex', gap: 8 }}>
              <button onClick={() => setModal(null)} style={{
                flex: 1, padding: '10px', background: '#1a1a1a',
                border: '1px solid #2a2a2a', borderRadius: 8,
                color: '#666', cursor: 'pointer', fontSize: 13,
                fontFamily: 'Prompt,sans-serif',
              }}>
                cancel
              </button>
              <button onClick={handleAdjust} disabled={saving || !qty} style={{
                flex: 2, padding: '10px',
                background: saving || !qty ? '#222' : modal.type === 'in'
                  ? 'linear-gradient(135deg, #22c55e, #16a34a)'
                  : 'linear-gradient(135deg, #6366f1, #4f46e5)',
                border: 'none', borderRadius: 8, color: 'white',
                fontSize: 13, fontWeight: 600,
                cursor: saving || !qty ? 'not-allowed' : 'pointer',
                fontFamily: 'Prompt,sans-serif',
              }}>
                {saving ? 'กำลังบันทึก...' : modal.type === 'in' ? '✓ เติม Stock' : '✓ ปรับ Stock'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}