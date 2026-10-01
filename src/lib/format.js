import { format } from 'date-fns'

// Item dates are plain YYYY-MM-DD; parse as local time so they don't shift a day.
export function formatDate(value, pattern = 'MMM d, yyyy') {
  if (!value) return null
  const d = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00`) : new Date(value)
  return isNaN(d) ? null : format(d, pattern)
}
