# Deutsch Lernen — German Flashcards (German → Persian)

A mobile-first PWA for learning German vocabulary through Persian:
each word shows the German word, its pronunciation written in Persian script,
its Persian meaning, and a German example sentence.

## Features
- 12 chapters (Kapitel 1–12), 1,630 words, grouped by subsection
- Flashcards: tap to flip, German text-to-speech for word and sentence
- Spaced repetition: rate each word — *Don't know* (review tomorrow),
  *Hard* (in 2 days), *Know it* (2 → 4 → 7 → 14 → 30 days)
- "Due today" review queue across all chapters
- Save (★) difficult words and review them separately
- Search across all words (German or Persian)
- Installable PWA, works offline; progress is stored on the device (localStorage)

## Data
Word data lives in `src/data/kapitel-N.json` and is generated from the source
PDFs by `tools/extract_pdf.py` (pdfplumber + Unicode NFKC + bidi fix for the
Persian columns):

```bash
pip install pdfplumber python-bidi
python tools/extract_pdf.py <pdf> kapitel-6 "Kapitel 6 – Wichtige Wörter" src/data/kapitel-6.json
```

Then import the new JSON in `src/data/index.js`.

## Develop
```bash
npm install
npm run dev
npm run build
```

Deployed to GitHub Pages by `.github/workflows/deploy.yml` on every push to `main`.
