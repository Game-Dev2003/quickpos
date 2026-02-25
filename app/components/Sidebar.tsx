'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { getMyRole, AppRole } from '@/lib/auth-role'
import { LayoutGrid, ShoppingCart, Users, Table2, Boxes, BarChart3, LogOut } from 'lucide-react'

type Item = { href: string; label: string; icon: any; roles: AppRole[] }

export default function Sidebar() {
  const router = useRouter()
  const pathname = usePathname()

  const [role, setRole] = useState<AppRole | null>(null)

  useEffect(() => {
    ;(async () => {
      const r = await getMyRole()
      setRole(r)
    })()
  }, [])

  const items: Item[] = useMemo(
    () => [
      { href: '/cashier', label: 'Cashier', icon: ShoppingCart, roles: ['admin', 'cashier'] },
      { href: '/tables', label: 'tables', icon: Table2, roles: ['admin', 'cashier'] },

      // ✅ เฉพาะ admin เท่านั้น
      { href: '/products', label: 'products', icon: Boxes, roles: ['admin'] },
      { href: '/stock', label: 'Stock', icon: Boxes, roles: ['admin'] },
      { href: '/reports', label: 'Reports', icon: BarChart3, roles: ['admin'] },
      { href: '/admin/create-user', label: 'Users', icon: Users, roles: ['admin'] },
    ],
    []
  )

  const visible = role ? items.filter(i => i.roles.includes(role)) : items.filter(i => i.roles.includes('cashier'))
  // ^ ตอน role ยังโหลดไม่ทัน ให้เดาเป็น cashier เพื่อความปลอดภัย (ซ่อน admin ไว้ก่อน)

  const logout = async () => {
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  return (
    <aside
      style={{
        width: 72,
        position: 'fixed',
        left: 0,
        top: 0,
        bottom: 0,
        background: '#0f0f0f',
        borderRight: '1px solid #1e1e1e',
        padding: 10,
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
        zIndex: 50,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 6 }}>
        <div
          style={{
            width: 44,
            height: 44,
            borderRadius: 12,
            background: '#f97316',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'white',
          }}
          title={role ? `role: ${role}` : 'loading...'}
        >
          <LayoutGrid size={18} />
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
        {visible.map(({ href, label, icon: Icon }) => {
          const active = pathname.startsWith(href)
          return (
            <Link
              key={href}
              href={href}
              title={label}
              style={{
                textDecoration: 'none',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 6,
                padding: '10px 6px',
                borderRadius: 12,
                color: active ? '#f97316' : '#666',
                background: active ? 'rgba(249,115,22,0.10)' : 'transparent',
                border: active ? '1px solid rgba(249,115,22,0.35)' : '1px solid transparent',
                fontSize: 10,
                fontWeight: 700,
              }}
            >
              <Icon size={18} />
              {label}
            </Link>
          )
        })}
      </div>

      {/* ✅ Logout */}
      <button
        onClick={logout}
        style={{
          width: '100%',
          borderRadius: 12,
          padding: '10px 6px',
          border: '1px solid #222',
          background: '#141414',
          color: '#aaa',
          cursor: 'pointer',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 6,
          fontSize: 10,
          fontWeight: 800,
        }}
        title="Logout"
      >
        <LogOut size={18} />
        logout
      </button>
    </aside>
  )
}