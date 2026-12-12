import { addDays, todayISO } from './format'

/** Health follow-ups in the next 7 days for active batches. */
export function upcomingReminders(data, today = todayISO()) {
  const active = new Set(data.batches.filter((b) => b.status === 'active').map((b) => b.id))
  const until = addDays(today, 7)
  return data.healthRecords
    .filter((r) => active.has(r.batchId) && r.nextDate >= today && r.nextDate <= until)
    .sort((a, b) => a.nextDate.localeCompare(b.nextDate))
}
