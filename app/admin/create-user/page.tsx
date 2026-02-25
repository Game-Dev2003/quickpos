'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function AdminCreateUserPage() {
  const router = useRouter()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<'admin' | 'cashier'>('cashier')
  const [loading, setLoading] = useState(false)

  const createUser = async () => {
    if (!email || !password) {
      alert('กรอก email และ password ก่อน')
      return
    }

    setLoading(true)
    try {
      const res = await fetch('/api/admin/create-user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, role }),
      })

      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'สร้างไม่สำเร็จ')

      alert(`สร้างผู้ใช้สำเร็จ: ${role}`)

      // สร้างเสร็จจะเคลียร์ฟอร์ม
      setEmail('')
      setPassword('')
      setRole('cashier')
    } catch (err: any) {
      alert(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main style={{ padding: 40, maxWidth: 420 }}>
      <h1 style={{ fontSize: 22, marginBottom: 18 }}>สร้างผู้ใช้ (Admin / Cashier)</h1>

      <div style={{ marginBottom: 12 }}>
        <div>Email</div>
        <input
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={{ width: '100%', padding: 10 }}
          placeholder="example@email.com"
        />
      </div>

      <div style={{ marginBottom: 12 }}>
        <div>Password</div>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          style={{ width: '100%', padding: 10 }}
          placeholder="อย่างน้อย 6 ตัว"
        />
      </div>

      <div style={{ marginBottom: 18 }}>
        <div>Role</div>
        <select
          value={role}
          onChange={(e) => setRole(e.target.value as 'admin' | 'cashier')}
          style={{ width: '100%', padding: 10 }}
        >
          <option value="cashier">Cashier</option>
          <option value="admin">Admin</option>
        </select>
        <div style={{ marginTop: 6, fontSize: 12, color: '#666' }}>
          เลือกสิทธิ์ก่อนกด “สร้างผู้ใช้”
        </div>
      </div>

      <button
        onClick={createUser}
        disabled={loading}
        style={{
          width: '100%',
          padding: 12,
          background: '#f97316',
          color: 'white',
          border: 'none',
          cursor: 'pointer',
          fontWeight: 700,
        }}
      >
        {loading ? 'กำลังสร้าง...' : 'สร้างผู้ใช้'}
      </button>

      {/* ✅ ปุ่มไปหน้า Login สำหรับกรณี "มี user แล้ว" */}
      <button
        onClick={() => router.push('/login')}
        style={{
          width: '100%',
          padding: 12,
          marginTop: 10,
          background: '#222',
          color: 'white',
          border: '1px solid #333',
          cursor: 'pointer',
          fontWeight: 700,
        }}
      >
        มีบัญชีแล้ว? ไปหน้า Login
      </button>
    </main>
  )
}