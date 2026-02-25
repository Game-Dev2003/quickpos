'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)

  const login = async () => {
    if (!email || !password) return alert('กรอก email และ password')

    setLoading(true)
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) throw error

      router.push('/cashier') // หรือ '/' ถ้า POS คือหน้าแรก
    } catch (e: any) {
      alert(e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main style={{ padding: 40, maxWidth: 420 }}>
      <h1 style={{ fontSize: 22, marginBottom: 20 }}>เข้าสู่ระบบ</h1>

      <div style={{ marginBottom: 12 }}>
        <div>Email</div>
        <input value={email} onChange={(e) => setEmail(e.target.value)} style={{ width: '100%', padding: 10 }} />
      </div>

      <div style={{ marginBottom: 18 }}>
        <div>Password</div>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          style={{ width: '100%', padding: 10 }}
        />
      </div>

      <button
        onClick={login}
        disabled={loading}
        style={{ width: '100%', padding: 12, background: '#f97316', color: 'white', border: 'none', cursor: 'pointer' }}
      >
        {loading ? 'กำลังเข้าสู่ระบบ...' : 'Login'}
      </button>
    </main>
  )
}