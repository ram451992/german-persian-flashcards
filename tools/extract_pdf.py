#!/usr/bin/env python3
"""Extract a 'Wichtige Woerter' PDF into section JSON.

Columns: # | Deutsches Wort | pronunciation (Persian script) | meaning (Persian) | Beispielsatz
Persian cells come out of the PDF in visual order using Arabic presentation
forms, so we NFKC-normalize them and run the bidi algorithm to restore
logical order.
"""
import sys, json, re, unicodedata
import pdfplumber
from bidi.algorithm import get_display

def fix_fa(text: str) -> str:
    if not text:
        return ""
    t = unicodedata.normalize("NFKC", text)
    t = get_display(t)
    t = re.sub(r"\s+", " ", t).strip()
    return t

def clean_de(text: str) -> str:
    if not text:
        return ""
    return re.sub(r"\s+", " ", text).strip()

def extract(pdf_path: str, section_id: str, title: str):
    words, subsection, problems = [], None, []
    with pdfplumber.open(pdf_path) as pdf:
        for page in pdf.pages:
            for table in page.extract_tables():
                for row in table:
                    if not row or row[0] == "#":
                        continue
                    first = (row[0] or "").strip()
                    if first and not first.isdigit():  # subsection header like "A Berufliche Einstiege"
                        subsection = clean_de(" ".join(c for c in row if c))
                        continue
                    if not first.isdigit():
                        continue
                    num = int(first)
                    german, pron, meaning, example = (row[1], row[2], row[3], row[4])
                    w = {
                        "id": f"{section_id}-w{num:03d}",
                        "num": num,
                        "subsection": subsection,
                        "german": clean_de(german),
                        "pronunciationFa": fix_fa(pron),
                        "meaningFa": fix_fa(meaning),
                        "exampleDe": clean_de(example),
                    }
                    if not all([w["german"], w["pronunciationFa"], w["meaningFa"], w["exampleDe"]]):
                        problems.append({"num": num, "missing": [k for k in ("german","pronunciationFa","meaningFa","exampleDe") if not w[k]]})
                    words.append(w)
    return {"id": section_id, "title": title, "wordCount": len(words), "words": words}, problems

if __name__ == "__main__":
    data, problems = extract(sys.argv[1], sys.argv[2], sys.argv[3])
    out = sys.argv[4]
    with open(out, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    print(f"words: {data['wordCount']}")
    print(f"problems: {json.dumps(problems, ensure_ascii=False)}")
    subs = sorted({w['subsection'] for w in data['words'] if w['subsection']})
    print("subsections:", subs)
