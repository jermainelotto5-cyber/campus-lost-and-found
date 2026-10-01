import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY,
)

// Must match public.is_admin() in supabase/schema.sql — the database enforces it,
// this copy only decides what the UI shows.
export const ADMIN_EMAIL = (import.meta.env.VITE_ADMIN_EMAIL || '20234702@std.neu.edu.tr').toLowerCase()

export const isAdmin = (user) => !!user?.email && user.email.toLowerCase() === ADMIN_EMAIL

export const IMAGE_BUCKET = 'item-images'

export async function uploadImage(file) {
  const ext = file.name.split('.').pop()
  const path = `${crypto.randomUUID()}.${ext}`
  const { error } = await supabase.storage.from(IMAGE_BUCKET).upload(path, file)
  if (error) throw error
  return supabase.storage.from(IMAGE_BUCKET).getPublicUrl(path).data.publicUrl
}
