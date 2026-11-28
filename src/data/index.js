import k1 from './kapitel-1.json'
import k2 from './kapitel-2.json'
import k3 from './kapitel-3.json'
import k4 from './kapitel-4.json'
import k5 from './kapitel-5.json'

export const chapters = [k1, k2, k3, k4, k5]
export const allWords = chapters.flatMap((c) =>
  c.words.map((w) => ({ ...w, chapterId: c.id, chapterTitle: c.title }))
)
export const wordById = Object.fromEntries(allWords.map((w) => [w.id, w]))
