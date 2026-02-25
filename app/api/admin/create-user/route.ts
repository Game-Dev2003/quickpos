// app/api/admin/create-user/route.ts
export const runtime = 'nodejs'
import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase-admin'

export async function POST(req: Request) {
  try {
    const { email, password, role } = await req.json()

    if (!email || !password) {
      return NextResponse.json({ error: 'Email และ Password ห้ามว่าง' }, { status: 400 })
    }

    // จำกัด role แค่ admin/cashier
    if (role !== 'admin' && role !== 'cashier') {
      return NextResponse.json({ error: 'role ไม่ถูกต้อง' }, { status: 400 })
    }

    // 1) สร้าง user ใน Supabase Auth
    const { data, error } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true, // ไม่ต้องยืนยันอีเมล
    })

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    const userId = data.user?.id
    if (!userId) {
      return NextResponse.json({ error: 'สร้าง user ไม่สำเร็จ (ไม่มี id)' }, { status: 500 })
    }

    // 2) ใส่ role ลง profiles (ถ้าคุณมีตาราง profiles)
    //    ถ้าไม่มี profiles ให้ข้ามส่วนนี้
    const { error: upsertErr } = await supabaseAdmin
      .from('profiles')
      .upsert({ id: userId, role }, { onConflict: 'id' })

    if (upsertErr) {
      return NextResponse.json({ error: upsertErr.message }, { status: 400 })
    }

    return NextResponse.json({ ok: true, userId })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Server error' }, { status: 500 })
  }
}