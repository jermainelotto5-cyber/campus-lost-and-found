// Supabase pauses free projects after ~7 days without activity. A Vercel cron
// calls this once a day so the database always sees a real query.
export default async function handler(req, res) {
  const url = process.env.VITE_SUPABASE_URL
  const key = process.env.VITE_SUPABASE_ANON_KEY
  try {
    const r = await fetch(`${url}/rest/v1/rpc/public_items?select=id&limit=1`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
    })
    res.status(r.ok ? 200 : 502).json({ ok: r.ok, status: r.status, at: new Date().toISOString() })
  } catch (err) {
    res.status(502).json({ ok: false, error: err.message })
  }
}
