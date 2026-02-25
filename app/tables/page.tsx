'use client'

import { useEffect, useState } from 'react'
import { supabase, Table } from '@/lib/supabase'
import Link from 'next/link'
import { ArrowLeft, RefreshCcw } from 'lucide-react'

type TableStatus = 'available' | 'occupied' | 'reserved'

const pill = (s: TableStatus) => {
  if (s === 'available') return { bg: 'rgba(34,197,94,0.12)', bd: 'rgba(34,197,94,0.25)', c: '#22c55e', t: 'ว่าง' }
  if (s === 'occupied') return { bg: 'rgba(249,115,22,0.12)', bd: 'rgba(249,115,22,0.25)', c: '#f97316', t: 'กำลังใช้งาน' }
  return { bg: 'rgba(59,130,246,0.12)', bd: 'rgba(59,130,246,0.25)', c: '#3b82f6', t: 'จอง' }
}

export default function TablesPage() {
  const [tables, setTables] = useState<Table[]>([])
  const [loading, setLoading] = useState(true)

  const fetchTables = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('tables')
      .select('*')
      .order('name', { ascending: true })

    if (!error && data) setTables(data as Table[])
    setLoading(false)
  }

  useEffect(() => {
    fetchTables()

    // Realtime
    const channel = supabase
      .channel('rt-tables')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'tables' },
        () => fetchTables()
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [])

  const setStatus = async (id: string, status: TableStatus) => {
    await supabase.from('tables').update({ status }).eq('id', id)
    fetchTables()
  }

  const selectTable = async (t: Table) => {
    if (t.status === 'available') await setStatus(t.id, 'occupied')
    window.location.href = `/?tableId=${encodeURIComponent(t.id)}&tableName=${encodeURIComponent(t.name)}`
  }

  return (
    <main style={{ padding: 18, paddingLeft: 90 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Link href="/" style={{ color: '#666', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 6 }}>
            <ArrowLeft size={16} /> back to Cashier
          </Link>
          <h1 style={{ margin: 0, fontSize: 18, color: '#eee' }}>🍽️ โต๊ะ</h1>
        </div>
        <button
          onClick={fetchTables}
          style={{
            background: '#141414', border: '1px solid #2a2a2a', borderRadius: 10,
            padding: '8px 10px', color: '#777', cursor: 'pointer',
            display: 'flex', alignItems: 'center', gap: 6,
            boxSizing: 'border-box',
          }}
        >
          <RefreshCcw size={15} /> refresh
        </button>
      </div>

      {loading ? (
        <div style={{ color: '#555', padding: 18 }}>กำลังโหลด...</div>
      ) : (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))',
          gap: 12,
        }}>
          {tables.map(t => {
            const p = pill(t.status as TableStatus)
            return (
              <div
                key={t.id}
                style={{
                  background: '#111',
                  border: '1px solid #222',
                  borderRadius: 16,
                  padding: 14,
                  boxShadow: '0 10px 40px rgba(0,0,0,0.35)',
                  boxSizing: 'border-box', // ✅ กันล้น
                  overflow: 'hidden',      // ✅ กันเงา/ปุ่มล้น
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: 10, gap: 10 }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 14, fontWeight: 800, color: '#eee' }}>{t.name}</div>
                    <div style={{ fontSize: 11, color: '#666', marginTop: 2 }}>👥 {t.capacity} seats</div>
                  </div>
                  <div style={{
                    fontSize: 11, fontWeight: 700,
                    padding: '4px 9px', borderRadius: 999,
                    background: p.bg, border: `1px solid ${p.bd}`, color: p.c,
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                    boxSizing: 'border-box',
                  }}>
                    {p.t}
                  </div>
                </div>

                {/* ✅ ปรับปุ่มให้ "fit" แน่นอน */}
                <button
                  onClick={() => selectTable(t)}
                  style={{
                    width: '100%',
                    boxSizing: 'border-box',     // ✅ สำคัญมาก
                    padding: '10px 12px',
                    background: 'linear-gradient(135deg, #f97316, #ea580c)',
                    border: 'none',
                    borderRadius: 12,
                    color: 'white',
                    fontWeight: 800,
                    cursor: 'pointer',
                    marginBottom: 10,

                    display: 'flex',             // ✅ จัดข้อความสวย/ไม่ล้น
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    lineHeight: 1.1,

                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  select this table →
                </button>

                <div style={{ display: 'flex', gap: 8 }}>
                  <button onClick={() => setStatus(t.id, 'available')} style={btnSmall('#22c55e')}>available</button>
                  <button onClick={() => setStatus(t.id, 'occupied')} style={btnSmall('#f97316')}>occupied</button>
                  <button onClick={() => setStatus(t.id, 'reserved')} style={btnSmall('#3b82f6')}>reserved</button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </main>
  )
}

function btnSmall(color: string): React.CSSProperties {
  return {
    flex: 1,
    padding: '8px 8px',
    background: 'rgba(255,255,255,0.03)',
    border: '1px solid #222',
    borderRadius: 12,
    color,
    cursor: 'pointer',
    fontSize: 11,
    fontWeight: 800,
    boxSizing: 'border-box', // ✅ กันล้น
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  }
}