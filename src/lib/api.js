import { supabase } from './supabase'

// Everyone else reads through public_items(), which blanks "Lost/Found By" and
// "Returned To" details unless an admin made them public. The admin reads the table.
const itemsQuery = (admin) => (admin ? supabase.from('items').select('*') : supabase.rpc('public_items'))

export async function listItems(admin = false) {
  const { data, error } = await itemsQuery(admin).order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export async function getItem(id, admin = false) {
  const { data, error } = await itemsQuery(admin).eq('id', id).maybeSingle()
  if (error) throw error
  return data
}

export async function createItem(item, user) {
  const { data, error } = await supabase
    .from('items')
    .insert({ ...cleanItem(item), created_by: user?.email })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function updateItem(id, patch) {
  const { error } = await supabase.from('items').update(cleanItem(patch)).eq('id', id)
  if (error) throw error
}

export async function deleteItem(id) {
  const { error } = await supabase.from('items').delete().eq('id', id)
  if (error) throw error
}

export async function listClaims({ itemId, userId } = {}) {
  let q = supabase.from('claims').select('*').order('created_at', { ascending: false })
  if (itemId) q = q.eq('item_id', itemId)
  if (userId) q = q.eq('user_id', userId)
  const { data, error } = await q
  if (error) throw error
  return data
}

export async function countPendingClaims() {
  const { count, error } = await supabase.from('claims').select('id', { count: 'exact', head: true }).eq('status', 'pending')
  if (error) throw error
  return count
}

export async function createClaim(claim) {
  const { error } = await supabase.from('claims').insert(claim)
  if (error) throw error
}

export async function updateClaim(id, patch) {
  const { error } = await supabase.from('claims').update(patch).eq('id', id)
  if (error) throw error
}

function cleanItem(item) {
  const { id, created_at, ...rest } = item
  if (rest.date === '') rest.date = null
  return rest
}
