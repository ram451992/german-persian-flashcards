import { useEffect, useMemo, useRef, useState } from 'react'
import { chapters, allWords, wordById } from './data/index.js'
import {
  loadProgress, saveProgress, rate, isDue,
  loadActivity, recordReview, streakDays, todayStr,
  getLastChapter, setLastChapter
} from './lib/progress.js'

const DAILY_GOAL = 15
const LEARNER_NAME = 'Zohreh'

const ENCOURAGEMENTS = [
  { en: 'Small steps every day — you are doing great!', fa: 'آفرین! قدم‌به‌قدم داری جلو می‌روی' },
  { en: 'Every word you learn is a door opening in Germany.', fa: 'هر کلمه‌ای که یاد می‌گیری، یک در تازه است' },
  { en: 'Consistency beats intensity. A few minutes count!', fa: 'حتی چند دقیقه در روز هم خیلی ارزش دارد' },
  { en: 'Mistakes are proof that you are trying. Keep going!', fa: 'اشتباه کردن یعنی داری تلاش می‌کنی، ادامه بده' },
  { en: 'Your German is growing, one card at a time.', fa: 'زبانت هر روز قوی‌تر می‌شود' },
  { en: 'Future you says thank you for today\'s effort.', fa: 'خودِ آینده‌ات از تلاش امروزت ممنون است' },
  { en: 'Learn a little, use it a lot!', fa: 'کم یاد بگیر، زیاد استفاده کن' }
]

function speak(text) {
  try {
    const u = new SpeechSynthesisUtterance(text)
    u.lang = 'de-DE'
    u.rate = 0.92
    speechSynthesis.cancel()
    speechSynthesis.speak(u)
  } catch { /* TTS not available */ }
}

function Example({ word }) {
  const sentence = word.exampleDe
  const core = word.german.replace(/^(der|die|das|sich|jdm\.|etw\.)\s+/i, '').split(/[\s,(]/)[0]
  const idx = core && core.length > 2 ? sentence.toLowerCase().indexOf(core.toLowerCase().slice(0, Math.max(4, core.length - 2))) : -1
  if (idx < 0) return <p className="example" dir="ltr" lang="de" translate="no">{sentence}</p>
  return (
    <p className="example" dir="ltr" lang="de" translate="no">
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
          <p className="german" dir="ltr" lang="de" translate="no">{word.german}</p>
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

function StudySession({ title, queue, chapterId, progress, setProgress, onExit }) {
  const [pos, setPos] = useState(0)
  const [done, setDone] = useState(0)
  const rowRefs = useRef({})
  useEffect(() => {
    const el = rowRefs.current[queue[pos]?.id]
    if (el) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [pos])
  if (pos >= queue.length) {
    return (
      <div className="screen center">
        <h2>🎉 Session complete</h2>
        <p>You reviewed {done} word{done === 1 ? '' : 's'}. Well done, {LEARNER_NAME}!</p>
        <p className="muted">Words you rated will come back on their review date — tomorrow, in 2 days, or later.</p>
        <button className="primary" onClick={onExit}>Back to home</button>
      </div>
    )
  }
  const word = queue[pos]
  const handleRate = (rating) => {
    const next = { ...progress, [word.id]: rate(progress[word.id], rating) }
    setProgress(next); saveProgress(next)
    recordReview()
    if (chapterId) setLastChapter(chapterId)
    setDone(done + 1); setPos(pos + 1)
  }
  const toggleBookmark = () => {
    const e = progress[word.id] ? { ...progress[word.id] } : { box: 0, seen: false }
    e.bookmarked = !e.bookmarked
    const next = { ...progress, [word.id]: e }
    setProgress(next); saveProgress(next)
  }
  const groups = []
  for (const w of queue) {
    const key = w.subsection || w.chapterTitle || title
    if (!groups.length || groups[groups.length - 1].key !== key) groups.push({ key, words: [] })
    groups[groups.length - 1].words.push(w)
  }
  const RATING_ICON = { again: '❌', hard: '🤔', know: '✅' }
  return (
    <div className="screen study-screen">
      <div className="topbar">
        <button className="back" onClick={onExit}>← Home</button>
        <span className="session-title">{title}</span>
        <span className="count">{pos + 1} / {queue.length}</span>
      </div>
      <div className="progress-bar"><div style={{ width: `${(pos / queue.length) * 100}%` }} /></div>
      <Flashcard key={word.id + '-' + pos} word={word} entry={progress[word.id]} onRate={handleRate} onToggleBookmark={toggleBookmark} />
      <div className="session-list">
        <p className="session-list-title">All words in this session — tap one to jump to it</p>
        {groups.map((g) => (
          <div key={g.key}>
            <h3 className="list-subhead">{g.key}</h3>
            {g.words.map((w) => {
              const idx = queue.findIndex((x) => x.id === w.id)
              const e = progress[w.id]
              return (
                <button key={w.id} ref={(el) => { rowRefs.current[w.id] = el }}
                  className={`word-row ${idx === pos ? 'current' : ''}`}
                  onClick={() => setPos(idx)}>
                  <span dir="ltr" lang="de" translate="no">{w.german}</span>
                  <span className="word-row-right">
                    {e?.bookmarked && <span>★</span>}
                    {e?.lastRating && <span>{RATING_ICON[e.lastRating]}</span>}
                    <span dir="rtl" lang="fa">{w.meaningFa}</span>
                  </span>
                </button>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}

export default function App() {
  const [progress, setProgress] = useState(loadProgress)
  const [session, setSession] = useState(null)
  const [query, setQuery] = useState('')
  const [listView, setListView] = useState(null) // 'practice' | 'saved' | 'hard' | 'dontknow'
  const [activity] = useState(loadActivity)

  const dueWords = useMemo(() => allWords.filter((w) => isDue(progress[w.id])), [progress])
  const bookmarked = useMemo(() => allWords.filter((w) => progress[w.id]?.bookmarked), [progress])
  const needsPractice = useMemo(() => allWords.filter((w) => {
    const e = progress[w.id]
    if (!e || !e.seen) return false
    return e.lastRating === 'again' || e.lastRating === 'hard' || (!e.lastRating && e.box === 0)
  }), [progress])
  const dontKnow = needsPractice.filter((w) => progress[w.id].lastRating !== 'hard')
  const hardWords = needsPractice.filter((w) => progress[w.id].lastRating === 'hard')
  const learnedCount = useMemo(() => allWords.filter((w) => progress[w.id]?.seen).length, [progress])
  const todayCount = activity[todayStr()] || 0
  const streak = streakDays(activity)
  const encouragement = ENCOURAGEMENTS[Math.floor(Date.now() / 86400000) % ENCOURAGEMENTS.length]
  const todayLabel = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
  const lastChapter = chapters.find((c) => c.id === getLastChapter())

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (q.length < 2) return []
    return allWords.filter((w) =>
      w.german.toLowerCase().includes(q) || w.meaningFa.includes(query.trim()) || w.pronunciationFa.includes(query.trim())
    ).slice(0, 30)
  }, [query])

  const startChapter = (c) => setSession({ title: c.title, chapterId: c.id, queue: c.words.map((w) => wordById[w.id]) })

  if (listView) {
    const LIST_CONFIG = {
      practice: {
        title: 'Needs practice',
        intro: "Words you rated ❌ Don't know or 🤔 Hard. They also come back automatically in \"Due today\" — tomorrow for Don't know, in 2 days for Hard — but you can practise them right now:",
        words: needsPractice,
        groups: [
          { label: `❌ Don't know (${dontKnow.length})`, words: dontKnow },
          { label: `🤔 Hard (${hardWords.length})`, words: hardWords }
        ].filter((g) => g.words.length > 0)
      },
      saved: {
        title: 'Saved words',
        intro: 'Words you starred (★) while studying.',
        words: bookmarked,
        groups: [{ label: null, words: bookmarked }]
      },
      hard: {
        title: 'Hard words',
        intro: 'Words you rated 🤔 Hard. They come back in "Due today" in 2 days — or practise them right now:',
        words: hardWords,
        groups: [{ label: null, words: hardWords }]
      },
      dontknow: {
        title: "Don't know words",
        intro: 'Words you rated ❌ Don\'t know. They come back in "Due today" tomorrow — or practise them right now:',
        words: dontKnow,
        groups: [{ label: null, words: dontKnow }]
      }
    }
    const cfg = LIST_CONFIG[listView]
    return (
      <div className="screen">
        <div className="topbar">
          <button className="back" onClick={() => setListView(null)}>← Home</button>
          <span className="session-title">{cfg.title}</span>
          <span className="count">{cfg.words.length}</span>
        </div>
        <p className="muted list-intro">{cfg.intro}</p>
        {cfg.words.length > 0 && (
          <button className="primary" onClick={() => { setListView(null); setSession({ title: cfg.title, queue: [...cfg.words] }) }}>Practice all {cfg.words.length} words now</button>
        )}
        {cfg.groups.map((g, gi) => (
          <div key={gi}>
            {g.label && <h3 className="list-group">{g.label}</h3>}
            {g.words.map((w) => (
              <button key={w.id} className="word-row" onClick={() => { const i = cfg.words.findIndex((x) => x.id === w.id); setListView(null); setSession({ title: cfg.title, queue: cfg.words.slice(i < 0 ? 0 : i) }) }}>
                <span dir="ltr">{w.german}</span>
                <span className="word-row-right"><span dir="rtl" lang="fa">{w.meaningFa}</span><span className="chev">›</span></span>
              </button>
            ))}
          </div>
        ))}
      </div>
    )
  }

  if (session) {
    return <StudySession {...session} progress={progress} setProgress={setProgress} onExit={() => setSession(null)} />
  }

  return (
    <div className="screen">
      <header className="hero">
        <p className="hero-date">{todayLabel}</p>
        <h1>Hallo, {LEARNER_NAME}! 👋</h1>
        <p className="hero-sub">Ready for some German today?</p>
        <p className="hero-enc">{encouragement.en}</p>
        <p className="hero-enc-fa" dir="rtl" lang="fa">{encouragement.fa}</p>
      </header>

      <section className="today-panel">
        <div className="today-row">
          <span className="today-label">🎯 Today's goal</span>
          <span className="today-value">{Math.min(todayCount, DAILY_GOAL)} / {DAILY_GOAL} words</span>
        </div>
        <div className="mini-bar big"><span style={{ width: `${Math.min(100, (todayCount / DAILY_GOAL) * 100)}%` }} /></div>
        <div className="today-row small">
          <span>{todayCount >= DAILY_GOAL ? '🎉 Goal reached — amazing!' : `${DAILY_GOAL - todayCount} more to reach your goal`}</span>
          <span>{streak > 0 ? `🔥 ${streak}-day streak` : 'Start your streak today!'}</span>
        </div>
      </section>

      <div className="stat-chips">
        <div className="chip"><strong>{learnedCount}</strong><span>of {allWords.length} learned</span></div>
        <div className="chip"><strong>{dueWords.length}</strong><span>due today</span></div>
        <button className="chip chip-btn" disabled={bookmarked.length === 0} onClick={() => setListView('saved')}><strong>{bookmarked.length}</strong><span>saved ★</span></button>
        <button className="chip chip-btn wide" disabled={hardWords.length === 0} onClick={() => setListView('hard')}><strong>{hardWords.length}</strong><span>hard 🤔</span></button>
        <button className="chip chip-btn wide" disabled={dontKnow.length === 0} onClick={() => setListView('dontknow')}><strong>{dontKnow.length}</strong><span>don't know ❌</span></button>
      </div>

      {dueWords.length > 0 && (
        <button className="due-banner" onClick={() => setSession({ title: 'Review — due today', queue: [...dueWords] })}>
          📅 <strong>{dueWords.length} word{dueWords.length === 1 ? '' : 's'} due for review today</strong>
          <span>Start →</span>
        </button>
      )}

      {lastChapter && (
        <button className="continue-card" onClick={() => startChapter(lastChapter)}>
          ▶️ <span><strong>Continue: {lastChapter.title}</strong><br /><small>Pick up where you left off</small></span>
          <span>→</span>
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
          const topics = [...new Set(c.words.map((w) => w.subsection).filter(Boolean))]
            .map((s) => s.replace(/^[A-E]\s+/, '')).slice(0, 3).join(' · ')
          return (
            <button key={c.id} className="chapter-card" onClick={() => startChapter(c)}>
              <span className="chapter-head">
                <span className="chapter-title">{c.title}</span>
                {due > 0 && <span className="due-badge">{due} due</span>}
                {seen === c.wordCount && <span className="done-badge">✓ done</span>}
              </span>
              <span className="chapter-topics">{topics}</span>
              <span className="chapter-meta">{c.wordCount} words · {seen} started</span>
              <span className="mini-bar"><span style={{ width: `${(seen / c.wordCount) * 100}%` }} /></span>
            </button>
          )
        })}
      </div>

      {needsPractice.length > 0 && (
        <>
          <h2 className="section-heading">🔁 Needs practice</h2>
          <button className="chapter-card" onClick={() => setListView('practice')}>
            <span className="chapter-title">Words you found difficult</span>
            <span className="chapter-meta">❌ {dontKnow.length} don't know · 🤔 {hardWords.length} hard — tap to see &amp; practise them</span>
          </button>
        </>
      )}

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
        Progress is saved on this device · Works offline once installed
      </footer>
    </div>
  )
}
