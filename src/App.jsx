import { useMemo, useState } from 'react'
import { chapters, allWords, wordById } from './data/index.js'
import { loadProgress, saveProgress, rate, isDue } from './lib/progress.js'

function speak(text) {
  try {
    const u = new SpeechSynthesisUtterance(text)
    u.lang = 'de-DE'
    u.rate = 0.92
    speechSynthesis.cancel()
    speechSynthesis.speak(u)
  } catch { /* TTS not available */ }
}

// Strip plural/article helpers for a cleaner example highlight match
function Example({ word }) {
  const sentence = word.exampleDe
  const core = word.german.replace(/^(der|die|das|sich|jdm\.|etw\.)\s+/i, '').split(/[\s,(]/)[0]
  const idx = core && core.length > 2 ? sentence.toLowerCase().indexOf(core.toLowerCase().slice(0, Math.max(4, core.length - 2))) : -1
  if (idx < 0) return <p className="example" dir="ltr">{sentence}</p>
  return (
    <p className="example" dir="ltr">
      {sentence.slice(0, idx)}<strong>{sentence.slice(idx, idx + core.length)}</strong>{sentence.slice(idx + core.length)}
    </p>
  )
}

function Flashcard({ word, entry, onRate, onToggleBookmark }) {
  const [flipped, setFlipped] = useState(false)
  return (
    <div className="study-wrap">
      <div className="card-meta">
        <span>{word.subsection || word.chapterTitle}</span>
        <button className="star" aria-label="Save word" onClick={onToggleBookmark}>
          {entry?.bookmarked ? '★' : '☆'}
        </button>
      </div>
      <div className={`card ${flipped ? 'flipped' : ''}`} onClick={() => setFlipped(!flipped)}>
        <div className="card-face card-front">
          <p className="german" dir="ltr">{word.german}</p>
          <p className="pron" dir="rtl" lang="fa">{word.pronunciationFa}</p>
          <button className="speak" onClick={(e) => { e.stopPropagation(); speak(word.german.replace(/^(sich|jdm\.|etw\.)\s+/i, '')) }}>🔊 Listen</button>
          <p className="hint">Tap card to see meaning</p>
        </div>
        <div className="card-face card-back">
          <p className="meaning" dir="rtl" lang="fa">{word.meaningFa}</p>
          <Example word={word} />
          <button className="speak" onClick={(e) => { e.stopPropagation(); speak(word.exampleDe) }}>🔊 Listen to sentence</button>
          <p className="hint">Tap card to go back</p>
        </div>
      </div>
      {flipped ? (
        <div className="rating">
          <button className="rate again" onClick={() => { setFlipped(false); onRate('again') }}>❌ Don't know<br /><small>tomorrow</small></button>
          <button className="rate hard" onClick={() => { setFlipped(false); onRate('hard') }}>🤔 Hard<br /><small>in 2 days</small></button>
          <button className="rate know" onClick={() => { setFlipped(false); onRate('know') }}>✅ Know it<br /><small>later</small></button>
        </div>
      ) : (
        <button className="show-answer" onClick={() => setFlipped(true)}>Show answer</button>
      )}
    </div>
  )
}

function StudySession({ title, queue, progress, setProgress, onExit }) {
  const [pos, setPos] = useState(0)
  const [done, setDone] = useState(0)
  if (pos >= queue.length) {
    return (
      <div className="screen center">
        <h2>🎉 Session complete</h2>
        <p>You reviewed {done} word{done === 1 ? '' : 's'}.</p>
        <p className="muted">Words you rated will come back on their review date — tomorrow, in 2 days, or later.</p>
        <button className="primary" onClick={onExit}>Back to home</button>
      </div>
    )
  }
  const word = queue[pos]
  const handleRate = (rating) => {
    const next = { ...progress, [word.id]: rate(progress[word.id], rating) }
    setProgress(next); saveProgress(next)
    setDone(done + 1); setPos(pos + 1)
  }
  const toggleBookmark = () => {
    const e = progress[word.id] ? { ...progress[word.id] } : { box: 0, seen: false }
    e.bookmarked = !e.bookmarked
    const next = { ...progress, [word.id]: e }
    setProgress(next); saveProgress(next)
  }
  return (
    <div className="screen">
      <div className="topbar">
        <button className="back" onClick={onExit}>← Home</button>
        <span className="session-title">{title}</span>
        <span className="count">{pos + 1} / {queue.length}</span>
      </div>
      <div className="progress-bar"><div style={{ width: `${(pos / queue.length) * 100}%` }} /></div>
      <Flashcard key={word.id + '-' + pos} word={word} entry={progress[word.id]} onRate={handleRate} onToggleBookmark={toggleBookmark} />
    </div>
  )
}

export default function App() {
  const [progress, setProgress] = useState(loadProgress)
  const [session, setSession] = useState(null) // { title, queue }
  const [query, setQuery] = useState('')

  const dueWords = useMemo(() => allWords.filter((w) => isDue(progress[w.id])), [progress])
  const bookmarked = useMemo(() => allWords.filter((w) => progress[w.id]?.bookmarked), [progress])
  const learnedCount = useMemo(() => allWords.filter((w) => progress[w.id]?.seen).length, [progress])

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (q.length < 2) return []
    return allWords.filter((w) =>
      w.german.toLowerCase().includes(q) || w.meaningFa.includes(query.trim()) || w.pronunciationFa.includes(query.trim())
    ).slice(0, 30)
  }, [query])

  if (session) {
    return <StudySession {...session} progress={progress} setProgress={setProgress} onExit={() => setSession(null)} />
  }

  return (
    <div className="screen">
      <header className="app-header">
        <h1>🇩🇪 Deutsch Lernen</h1>
        <p className="muted">German flashcards with Persian pronunciation &amp; meaning</p>
        <p className="stats-line">{learnedCount} of {allWords.length} words started · {bookmarked.length} saved</p>
      </header>

      {dueWords.length > 0 && (
        <button className="due-banner" onClick={() => setSession({ title: 'Review — due today', queue: [...dueWords] })}>
          📅 <strong>{dueWords.length} word{dueWords.length === 1 ? '' : 's'} due for review today</strong>
          <span>Tap to start →</span>
        </button>
      )}

      <div className="search-box">
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search a word (German or Persian)…" />
        {searchResults.length > 0 && (
          <ul className="search-results">
            {searchResults.map((w) => (
              <li key={w.id}>
                <span dir="ltr" className="sr-de">{w.german}</span>
                <span dir="rtl" lang="fa" className="sr-fa">{w.meaningFa}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <h2 className="section-heading">Chapters</h2>
      <div className="chapter-list">
        {chapters.map((c) => {
          const seen = c.words.filter((w) => progress[w.id]?.seen).length
          const due = c.words.filter((w) => isDue(progress[w.id])).length
          return (
            <button key={c.id} className="chapter-card" onClick={() => setSession({ title: c.title, queue: c.words.map((w) => wordById[w.id]) })}>
              <span className="chapter-title">{c.title}</span>
              <span className="chapter-meta">{c.wordCount} words · {seen} started{due ? ` · ${due} due` : ''}</span>
              <span className="mini-bar"><span style={{ width: `${(seen / c.wordCount) * 100}%` }} /></span>
            </button>
          )
        })}
      </div>

      {bookmarked.length > 0 && (
        <>
          <h2 className="section-heading">⭐ Saved words</h2>
          <button className="chapter-card" onClick={() => setSession({ title: 'Saved words', queue: [...bookmarked] })}>
            <span className="chapter-title">Review saved words</span>
            <span className="chapter-meta">{bookmarked.length} word{bookmarked.length === 1 ? '' : 's'}</span>
          </button>
        </>
      )}

      <footer className="app-footer muted">
        Progress is saved on this device. Add this app to your home screen to use it offline.
      </footer>
    </div>
  )
}
