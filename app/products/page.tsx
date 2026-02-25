'use client'

import { useEffect, useMemo, useState } from 'react'
import { supabase, Product } from '@/lib/supabase'
import { formatTHB, formatLAK, thbToLak } from '@/lib/currency'

type Form = {
  id?: string
  name: string
  price: string
  cost_price: string
  stock: string
  min_stock: string
  is_available: boolean
}

const emptyForm: Form = {
  name: '',
  price: '',
  cost_price: '',
  stock: '0',
  min_stock: '5',
  is_available: true,
}

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)

  // add/edit modal-ish (simple panel)
  const [openForm, setOpenForm] = useState(false)
  const [form, setForm] = useState<Form>(emptyForm)
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const isEdit = useMemo(() => Boolean(form.id), [form.id])

  const fetchProducts = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      console.error(error)
      alert(error.message)
    } else {
      setProducts((data || []) as Product[])
    }
    setLoading(false)
  }

  useEffect(() => {
    fetchProducts()
  }, [])

  // ---------- storage upload ----------
  const uploadImage = async (f: File) => {
    const ext = f.name.split('.').pop() || 'jpg'
    const fileName = `${crypto.randomUUID()}.${ext}`

    const { error } = await supabase.storage
      .from('products')
      .upload(fileName, f, { cacheControl: '3600', upsert: false })

    if (error) throw error

    const { data } = supabase.storage.from('products').getPublicUrl(fileName)
    return data.publicUrl
  }

  // ---------- form helpers ----------
  const openAdd = () => {
    setForm(emptyForm)
    setFile(null)
    setPreview(null)
    setOpenForm(true)
  }

  const openEdit = (p: Product) => {
    setForm({
      id: p.id,
      name: p.name ?? '',
      price: String(p.price ?? ''),
      cost_price: String(p.cost_price ?? ''),
      stock: String(p.stock ?? 0),
      min_stock: String(p.min_stock ?? 5),
      is_available: Boolean(p.is_available),
    })
    setFile(null)
    setPreview(p.image_url || null)
    setOpenForm(true)
  }

  const close = () => {
    setOpenForm(false)
    setForm(emptyForm)
    setFile(null)
    setPreview(null)
  }

  const onPickFile = (f: File | null) => {
    setFile(f)
    if (!f) {
      setPreview(null)
      return
    }
    const url = URL.createObjectURL(f)
    setPreview(url)
  }

  const save = async () => {
    // basic validate
    if (!form.name.trim()) return alert('name of product is required')
    const price = Number(form.price || 0)
    const cost = Number(form.cost_price || 0)
    const stock = Number(form.stock || 0)
    const minStock = Number(form.min_stock || 0)

    if (Number.isNaN(price) || price < 0) return alert('price is not valid')
    if (Number.isNaN(cost) || cost < 0) return alert('cost price is not valid')
    if (Number.isNaN(stock) || stock < 0) return alert('stock is not valid')
    if (Number.isNaN(minStock) || minStock < 0) return alert('min_stock is not valid')

    setSaving(true)
    try {
      let imageUrl: string | null = null

      // upload new image (optional)
      if (file) {
        imageUrl = await uploadImage(file)
      }

      if (!isEdit) {
        // ADD
        const { error } = await supabase.from('products').insert({
          name: form.name.trim(),
          price,
          cost_price: cost,
          stock,
          min_stock: minStock,
          is_available: form.is_available,
          image_url: imageUrl,
        })

        if (error) throw error
      } else {
        // UPDATE
        const payload: any = {
          name: form.name.trim(),
          price,
          cost_price: cost,
          stock,
          min_stock: minStock,
          is_available: form.is_available,
        }
        if (imageUrl) payload.image_url = imageUrl

        const { error } = await supabase.from('products').update(payload).eq('id', form.id!)
        if (error) throw error
      }

      await fetchProducts()
      close()
    } catch (err: any) {
      console.error(err)
      alert(err?.message || 'บันทึกไม่สำเร็จ')
    } finally {
      setSaving(false)
    }
  }

  const remove = async (id: string) => {
    const ok = confirm('delete this product?')
    if (!ok) return
    const { error } = await supabase.from('products').delete().eq('id', id)
    if (error) {
      console.error(error)
      alert(error.message)
      return
    }
    fetchProducts()
  }

  // ---------- UI styles ----------
  const page: React.CSSProperties = { padding: 18, paddingLeft: 90 }

  const card: React.CSSProperties = {
    background: '#111',
    border: '1px solid #222',
    borderRadius: 16,
    overflow: 'hidden',
    boxSizing: 'border-box', // ✅ กันล้น
  }

  const btn: React.CSSProperties = {
    border: '1px solid #2a2a2a',
    background: '#0e0e0e',
    color: '#aaa',
    borderRadius: 12,
    padding: '10px 12px',
    cursor: 'pointer',
    fontWeight: 800,
    fontSize: 12,
    boxSizing: 'border-box',
  }

  const btnPrimary: React.CSSProperties = {
    border: 'none',
    background: 'linear-gradient(135deg, #f97316, #ea580c)',
    color: 'white',
    borderRadius: 12,
    padding: '10px 12px',
    cursor: 'pointer',
    fontWeight: 900,
    fontSize: 12,
    boxShadow: '0 4px 16px rgba(249,115,22,0.25)',
    boxSizing: 'border-box',
  }

  const inp: React.CSSProperties = {
    width: '100%',
    padding: '10px 12px',
    background: '#0e0e0e',
    border: '1px solid #2a2a2a',
    borderRadius: 12,
    color: '#eee',
    outline: 'none',
    fontSize: 13,
    boxSizing: 'border-box', // ✅ กัน input เกินกรอบ
  }

  const label: React.CSSProperties = {
    fontSize: 11,
    color: '#666',
    marginBottom: 6,
    display: 'block',
  }

  return (
    <main style={page}>
      {/* header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        {/* ✅ เปลี่ยนสีให้เห็นชัด */}
        <h1 style={{ color: '#eee', margin: 0 }}>สินค้า (Products)</h1>
        <button onClick={openAdd} style={btnPrimary}>
          + add product
        </button>
      </div>

      {/* list */}
      {loading ? (
        <div style={{ color: '#666' }}>loading...</div>
      ) : products.length === 0 ? (
        <div style={{ color: '#666' }}>no have product</div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 12 }}>
          {products.map((p) => (
            <div key={p.id} style={card}>
              {p.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={p.image_url}
                  alt={p.name}
                  style={{ width: '100%', height: 150, objectFit: 'cover', display: 'block' }}
                />
              ) : (
                <div
                  style={{
                    width: '100%',
                    height: 150,
                    background: '#0e0e0e',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#333',
                    fontSize: 12,
                  }}
                >
                  no image
                </div>
              )}

              <div style={{ padding: 12 }}>
                <div style={{ color: '#eee', fontWeight: 900, fontSize: 14 }}>{p.name}</div>

                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, gap: 10 }}>
                  <div style={{ color: '#f97316', fontWeight: 900, whiteSpace: 'nowrap' }}>
                    {formatTHB(Number(p.price))} ({formatLAK(thbToLak(Number(p.price)))})
                  </div>

                  <div style={{ color: '#666', fontSize: 12, textAlign: 'right' }}>
                    Stock: <b style={{ color: '#eee' }}>{p.stock}</b> (min {p.min_stock})
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                  <button onClick={() => openEdit(p)} style={{ ...btn, flex: 1 }}>
                    แก้ไข
                  </button>
                  <button onClick={() => remove(p.id)} style={{ ...btn, flex: 1, color: '#fca5a5' }}>
                    ลบ
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* form panel */}
      {openForm && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.75)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 200,
            backdropFilter: 'blur(6px)',
          }}
        >
          <div
            style={{
              width: 520,
              maxWidth: '92vw',
              background: '#141414',
              border: '1px solid #2a2a2a',
              borderRadius: 18,
              padding: 18,
              boxShadow: '0 24px 80px rgba(0,0,0,0.65)',
              boxSizing: 'border-box',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <div style={{ color: '#eee', fontWeight: 900, fontSize: 15 }}>{isEdit ? '✏️ แก้ไขสินค้า' : '➕ เพิ่มสินค้า'}</div>
              <button onClick={close} style={{ ...btn, padding: '8px 10px' }}>
                close
              </button>
            </div>

            {/* image */}
            <div style={{ display: 'grid', gridTemplateColumns: '170px 1fr', gap: 12, marginBottom: 12 }}>
              <div
                style={{
                  background: '#0e0e0e',
                  border: '1px solid #2a2a2a',
                  borderRadius: 14,
                  height: 170,
                  overflow: 'hidden',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {preview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={preview} alt="preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  <div style={{ color: '#333', fontSize: 12 }}>preview</div>
                )}
              </div>

              <div>
                <label style={label}>image of product(no required)</label>
                <input type="file" accept="image/*" onChange={(e) => onPickFile(e.target.files?.[0] || null)} style={inp} />
                <div style={{ color: '#666', fontSize: 11, marginTop: 6 }}>ถ้าเป็นการแก้ไข: เลือกรูปใหม่เฉพาะตอนต้องการเปลี่ยนรูป</div>
              </div>
            </div>

            {/* fields */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={label}>name of products</label>
                <input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="เช่น ข้าวผัดกุ้ง"
                  style={inp}
                />
              </div>

              <div>
                <label style={label}>price (sell)</label>
                <input
                  type="number"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  placeholder="0"
                  style={inp}
                />
                <div style={{ marginTop: 6, fontSize: 11, color: '#666' }}>
                  ตัวอย่างเป็นกีบ: {formatLAK(thbToLak(Number(form.price || 0)))}
                </div>
              </div>

              <div>
                <label style={label}>cost price</label>
                <input
                  type="number"
                  value={form.cost_price}
                  onChange={(e) => setForm({ ...form, cost_price: e.target.value })}
                  placeholder="0"
                  style={inp}
                />
              </div>

              <div>
                <label style={label}>Stock</label>
                <input type="number" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} style={inp} />
              </div>

              <div>
                <label style={label}>(min_stock)</label>
                <input
                  type="number"
                  value={form.min_stock}
                  onChange={(e) => setForm({ ...form, min_stock: e.target.value })}
                  style={inp}
                />
              </div>

              <div style={{ gridColumn: '1 / -1' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#aaa', fontSize: 12 }}>
                  <input type="checkbox" checked={form.is_available} onChange={(e) => setForm({ ...form, is_available: e.target.checked })} />
                  sell (is_available)
                </label>
              </div>
            </div>

            {/* actions */}
            <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
              <button onClick={close} style={{ ...btn, flex: 1 }}>
                cancel
              </button>
              <button onClick={save} disabled={saving} style={{ ...btnPrimary, flex: 1, opacity: saving ? 0.65 : 1 }}>
                {saving ? 'saving...' : isEdit ? 'save changes' : 'add product'}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}