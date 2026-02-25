'use client'

import { useEffect, useMemo, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { CalendarDays, BarChart3, RefreshCcw, Filter } from 'lucide-react'
import { formatTHB, formatLAK, thbToLak } from '@/lib/currency'

type Pay = 'all' | 'cash' | 'card' | 'qr'

type OrderRow = {
  id: string
  total: number
  profit: number
  discount: number
  payment_method: 'cash' | 'card' | 'qr'
  paid_at: string | null
  created_at: string
}

type TopProductRow = {
  product_id: string | null
  product_name: string
  qty: number
  revenue: number
}

type LowStockRow = {
  id: string
  name: string
  stock: number
  min_stock: number
}

function pad(n: number) {
  return String(n).padStart(2, '0')
}

// คืนค่า YYYY-MM-DD ตาม local time
function toYMD(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

// ใส่เวลาให้เป็น ISO สำหรับ filter (เริ่มวัน/จบวัน)
function startOfDayISO(ymd: string) {
  return new Date(`${ymd}T00:00:00`).toISOString()
}
function endOfDayISO(ymd: string) {
  return new Date(`${ymd}T23:59:59.999`).toISOString()
}

export default function ReportsPage() {
  const today = useMemo(() => new Date(), [])
  const [from, setFrom] = useState(() => toYMD(today))
  const [to, setTo] = useState(() => toYMD(today))
  const [pay, setPay] = useState<Pay>('all')
  const [loading, setLoading] = useState(true)

  // summary
  const [sales, setSales] = useState(0)
  const [profit, setProfit] = useState(0)
  const [ordersCount, setOrdersCount] = useState(0)
  const [discountSum, setDiscountSum] = useState(0)

  // lists
  const [topProducts, setTopProducts] = useState<TopProductRow[]>([])
  const [lowStock, setLowStock] = useState<LowStockRow[]>([])

  const fetchReports = async () => {
    setLoading(true)

    const timeMin = startOfDayISO(from)
    const timeMax = endOfDayISO(to)

    // 1) Orders (paid) สำหรับ summary
    let q = supabase
      .from('orders')
      .select('id,total,profit,discount,payment_method,paid_at,created_at')
      .eq('status', 'paid')
      .gte('paid_at', timeMin)
      .lte('paid_at', timeMax)

    if (pay !== 'all') q = q.eq('payment_method', pay)

    const { data: orders, error: ordersErr } = await q
    if (ordersErr) {
      console.error(ordersErr)
      alert(ordersErr.message)
      setLoading(false)
      return
    }

    const rows = (orders || []) as OrderRow[]
    const _sales = rows.reduce((s, r) => s + Number(r.total || 0), 0)
    const _profit = rows.reduce((s, r) => s + Number(r.profit || 0), 0)
    const _discount = rows.reduce((s, r) => s + Number(r.discount || 0), 0)

    setSales(_sales)
    setProfit(_profit)
    setOrdersCount(rows.length)
    setDiscountSum(_discount)

    // 2) Top Products
    const orderIds = rows.map(r => r.id)

    if (orderIds.length === 0) {
      setTopProducts([])
    } else {
      const { data: items, error: itemsErr } = await supabase
        .from('order_items')
        .select('order_id, product_id, product_name, qty, subtotal')
        .in('order_id', orderIds)

      if (itemsErr) {
        console.error(itemsErr)
        alert(itemsErr.message)
        setLoading(false)
        return
      }

      const map = new Map<string, TopProductRow>()
      ;(items || []).forEach((it: any) => {
        const key = `${it.product_id ?? 'null'}::${it.product_name}`
        const prev = map.get(key)
        const addQty = Number(it.qty || 0)
        const addRevenue = Number(it.subtotal || 0)
        if (!prev) {
          map.set(key, {
            product_id: it.product_id,
            product_name: it.product_name,
            qty: addQty,
            revenue: addRevenue,
          })
        } else {
          prev.qty += addQty
          prev.revenue += addRevenue
        }
      })

      const top = Array.from(map.values())
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 8)

      setTopProducts(top)
    }

    // 3) Low Stock
    const { data: low, error: lowErr } = await supabase
      .from('products')
      .select('id,name,stock,min_stock')
      .eq('is_available', true)
      .order('stock', { ascending: true })

    if (lowErr) {
      console.error(lowErr)
      alert(lowErr.message)
      setLoading(false)
      return
    }

    const lowList = (low || [])
      .map((p: any) => ({
        id: p.id,
        name: p.name,
        stock: Number(p.stock || 0),
        min_stock: Number(p.min_stock || 0),
      }))
      .filter(p => p.stock <= p.min_stock)
      .slice(0, 10)

    setLowStock(lowList)

    setLoading(false)
  }

  useEffect(() => {
    fetchReports()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const card: React.CSSProperties = {
    background: '#111',
    border: '1px solid #222',
    borderRadius: 16,
    padding: 14,
    boxShadow: '0 10px 40px rgba(0,0,0,0.35)',
  }

  const label: React.CSSProperties = { fontSize: 11, color: '#666', marginBottom: 6, display: 'block' }
  const input: React.CSSProperties = {
    width: '100%',
    padding: '9px 12px',
    background: '#0e0e0e',
    border: '1px solid #2a2a2a',
    borderRadius: 10,
    color: '#eee',
    outline: 'none',
    fontSize: 13,
  }

  return (
    <main style={{ padding: 18, paddingLeft: 90 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <BarChart3 size={18} color="#f97316" />
          <h1 style={{ margin: 0, fontSize: 18, color: '#1a1111' }}>Reports</h1>
        </div>
        <button
          onClick={fetchReports}
          style={{
            background: '#141414',
            border: '1px solid #2a2a2a',
            borderRadius: 12,
            padding: '8px 10px',
            color: '#777',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <RefreshCcw size={15} /> Refresh
        </button>
      </div>

      {/* Filters */}
      <div style={{ ...card, marginBottom: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
          <Filter size={16} color="#666" />
          <div style={{ color: '#aaa', fontWeight: 700, fontSize: 13 }}>Filters</div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
          <div>
            <label style={label}>
              <CalendarDays size={13} style={{ verticalAlign: 'middle', marginRight: 6 }} />
              from date
            </label>
            <input type="date" value={from} onChange={e => setFrom(e.target.value)} style={input} />
          </div>
          <div>
            <label style={label}>to date</label>
            <input type="date" value={to} onChange={e => setTo(e.target.value)} style={input} />
          </div>
          <div>
            <label style={label}>payment method</label>
            <select value={pay} onChange={e => setPay(e.target.value as Pay)} style={input}>
              <option value="all">all</option>
              <option value="cash">cash</option>
              <option value="card">card</option>
              <option value="qr">QR</option>
            </select>
          </div>
        </div>

        <button
          onClick={fetchReports}
          style={{
            marginTop: 12,
            width: '100%',
            padding: 12,
            border: 'none',
            borderRadius: 12,
            cursor: 'pointer',
            fontWeight: 800,
            color: 'white',
            background: 'linear-gradient(135deg, #f97316, #ea580c)',
            boxShadow: '0 4px 16px rgba(249,115,22,0.35)',
          }}
        >
          view reports →
        </button>
      </div>

      {/* Summary */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 12 }}>
        <div style={card}>
          <div style={{ fontSize: 11, color: '#666' }}>total sales</div>
          <div style={{ fontSize: 22, fontWeight: 900, color: '#f97316', marginTop: 6 }}>
            {formatTHB(sales)} ({formatLAK(thbToLak(sales))})
          </div>
        </div>
        <div style={card}>
          <div style={{ fontSize: 11, color: '#666' }}>total profit</div>
          <div style={{ fontSize: 22, fontWeight: 900, color: '#22c55e', marginTop: 6 }}>
            {formatTHB(profit)} ({formatLAK(thbToLak(profit))})
          </div>
        </div>
        <div style={card}>
          <div style={{ fontSize: 11, color: '#666' }}>bill</div>
          <div style={{ fontSize: 22, fontWeight: 900, color: '#eee', marginTop: 6 }}>
            {ordersCount}
          </div>
        </div>
        <div style={card}>
          <div style={{ fontSize: 11, color: '#666' }}>total discount</div>
          <div style={{ fontSize: 22, fontWeight: 900, color: '#60a5fa', marginTop: 6 }}>
            {formatTHB(discountSum)} ({formatLAK(thbToLak(discountSum))})
          </div>
        </div>
      </div>

      {/* Lists */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: 12 }}>
        <div style={card}>
          <div style={{ fontSize: 13, fontWeight: 900, color: '#eee', marginBottom: 10 }}>🔥 Top Products</div>

          {loading ? (
            <div style={{ color: '#555' }}>loading...</div>
          ) : topProducts.length === 0 ? (
            <div style={{ color: '#555' }}>no data in this period</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {topProducts.map((p, idx) => (
                <div
                  key={`${p.product_id}-${idx}`}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    background: '#0e0e0e',
                    border: '1px solid #202020',
                    borderRadius: 12,
                    padding: '10px 12px',
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ color: '#eee', fontWeight: 800, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {idx + 1}. {p.product_name}
                    </div>
                    <div style={{ color: '#666', fontSize: 11, marginTop: 2 }}>sold {p.qty} items</div>
                  </div>
                  <div style={{ color: '#f97316', fontWeight: 900 }}>
                    {formatTHB(p.revenue)} ({formatLAK(thbToLak(p.revenue))})
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div style={card}>
          <div style={{ fontSize: 13, fontWeight: 900, color: '#eee', marginBottom: 10 }}>⚠️ Low Stock</div>

          {loading ? (
            <div style={{ color: '#555' }}>loading...</div>
          ) : lowStock.length === 0 ? (
            <div style={{ color: '#555' }}>no low stock products</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {lowStock.map(p => (
                <div
                  key={p.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    background: '#0e0e0e',
                    border: '1px solid #202020',
                    borderRadius: 12,
                    padding: '10px 12px',
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ color: '#eee', fontWeight: 800, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {p.name}
                    </div>
                    <div style={{ color: '#666', fontSize: 11, marginTop: 2 }}>
                      remaining {p.stock} (minimum {p.min_stock})
                    </div>
                  </div>
                  <div style={{ color: p.stock === 0 ? '#ef4444' : '#f59e0b', fontWeight: 900 }}>
                    {p.stock}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  )
}