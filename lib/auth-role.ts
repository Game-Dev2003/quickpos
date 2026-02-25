import { supabase } from '@/lib/supabase'

export type AppRole = 'admin' | 'cashier'

export async function getMyRole(): Promise<AppRole | null> {
  const { data: auth } = await supabase.auth.getUser()
  const user = auth?.user
  if (!user) return null

  const { data, error } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (error) {
    console.error('getMyRole error:', error.message)
    return null
  }

  return (data?.role as AppRole) || null
}