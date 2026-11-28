// Progress is stored on-device only (single user, no account).
// Shape: { [wordId]: { box: number, due: 'YYYY-MM-DD', seen: bool, bookmarked: bool } }
const KEY = 'gpf-progress-v1'
export const KNOW_INTERVALS = [2, 4, 7, 14, 30] // days, by box level after "Know it"

export function loadProgress() {
  try { return JSON.parse(localStorage.getItem(KEY)) || {} } catch { return {} }
}
export function saveProgress(p) {
  localStorage.setItem(KEY, JSON.stringify(p))
}
export function todayStr(offsetDays = 0) {
  const d = new Date()
  d.setDate(d.getDate() + offsetDays)
  return d.toISOString().slice(0, 10)
}
// rating: 'again' (don't know) -> tomorrow, 'hard' -> in 2 days, 'know' -> box up the ladder
export function rate(entry, rating) {
  const e = entry ? { ...entry } : { box: 0, seen: false, bookmarked: false }
  e.seen = true
  e.lastRating = rating
  e.lastReviewed = todayStr()
  if (rating === 'again') {
    e.box = 0
    e.due = todayStr(1)
  } else if (rating === 'hard') {
    e.box = Math.min(e.box || 0, 1)
    e.due = todayStr(2)
  } else {
    e.box = Math.min((e.box || 0) + 1, KNOW_INTERVALS.length)
    e.due = todayStr(KNOW_INTERVALS[e.box - 1] || 30)
  }
  return e
}
export function isDue(entry) {
  return !!(entry && entry.seen && entry.due && entry.due <= todayStr())
}

// ---- Daily activity (for the home screen: today's goal + streak) ----
const AKEY = 'gpf-activity-v1' // { 'YYYY-MM-DD': reviewCount }
export function loadActivity() {
  try { return JSON.parse(localStorage.getItem(AKEY)) || {} } catch { return {} }
}
export function recordReview() {
  const a = loadActivity()
  const t = todayStr()
  a[t] = (a[t] || 0) + 1
  localStorage.setItem(AKEY, JSON.stringify(a))
  return a
}
export function streakDays(activity) {
  let streak = 0
  const d = new Date()
  if (!activity[todayStr()]) d.setDate(d.getDate() - 1) // today not started yet: count from yesterday
  while (activity[d.toISOString().slice(0, 10)]) {
    streak++
    d.setDate(d.getDate() - 1)
  }
  return streak
}
const LKEY = 'gpf-last-chapter'
export const getLastChapter = () => localStorage.getItem(LKEY)
export const setLastChapter = (id) => localStorage.setItem(LKEY, id)
