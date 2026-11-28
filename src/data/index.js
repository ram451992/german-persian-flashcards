import k1 from './kapitel-1.json'
import k2 from './kapitel-2.json'
import k3 from './kapitel-3.json'
import k4 from './kapitel-4.json'
import k5 from './kapitel-5.json'
import k6 from './kapitel-6.json'
import k7 from './kapitel-7.json'
import k8 from './kapitel-8.json'
import k9 from './kapitel-9.json'
import k10 from './kapitel-10.json'
import k11 from './kapitel-11.json'
import k12 from './kapitel-12.json'

export const chapters = [k1, k2, k3, k4, k5, k6, k7, k8, k9, k10, k11, k12]
export const allWords = chapters.flatMap((c) =>
  c.words.map((w) => ({ ...w, chapterId: c.id, chapterTitle: c.title }))
)
export const wordById = Object.fromEntries(allWords.map((w) => [w.id, w]))
