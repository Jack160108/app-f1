import type { Meeting } from '../types/f1'

const monthFmt = new Intl.DateTimeFormat('it-IT', { month: 'short', timeZone: 'UTC' })

/** "6-8 mar 2026" oppure "30 mar - 1 apr 2026". Si usa UTC per avere date uguali per tutti. */
export function formatDateRange(startIso: string, endIso: string): string {
  const start = new Date(startIso)
  const end = new Date(endIso)

  const startMonth = monthFmt.format(start)
  const endMonth = monthFmt.format(end)
  const year = end.getUTCFullYear()

  if (startMonth === endMonth) {
    return `${start.getUTCDate()}–${end.getUTCDate()} ${endMonth} ${year}`
  }
  return `${start.getUTCDate()} ${startMonth} – ${end.getUTCDate()} ${endMonth} ${year}`
}

/** Il weekend è già concluso? */
export function isPast(meeting: Meeting, now = new Date()): boolean {
  return new Date(meeting.date_end) < now
}

/** I test pre-stagione compaiono in /meetings ma non sono Gran Premi. */
export function isGrandPrix(meeting: Meeting): boolean {
  const text = `${meeting.meeting_name} ${meeting.meeting_official_name}`.toLowerCase()
  return !text.includes('testing')
}
