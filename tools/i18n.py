"""Translation workbench (offline; no translation service is called).

  python3 tools/i18n.py strings                    build/i18n/strings.json: every English string a visitor can meet
  python3 tools/i18n.py batches <lang>             build/i18n/<lang>/in-*.tsv for whatever is still untranslated
  python3 tools/i18n.py check <lang> [batch ...]   completeness, script, numbers, glossary, length
  python3 tools/i18n.py merge <lang>               checked rows → content/translations/packs/<lang>/strings.json
  tools/.venv/bin/python tools/i18n.py derive zh-Hant   Traditional Chinese from the Simplified pack (OpenCC s2tw,
                                                   character conversion only, so transliterated names stay the same)

A row is  id<TAB>kind<TAB>English ; a translation row is  id<TAB>translation. The id is a hash of kind-group and
English, so an edited English sentence gets a new id and its old translation can never be shown for it.
"""
import json, re, sys, hashlib, unicodedata
from pathlib import Path
R = Path(__file__).resolve().parents[1]; B = R / "build/i18n"
J = lambda p, d=None: json.loads(Path(p).read_text()) if Path(p).exists() else d
LANG = {l["code"]: l for l in J(R / "content/i18n/languages.json")["languages"]}
def rid(en, ui=None): return hashlib.sha1((f"ui:{ui}|{en}" if ui else en).encode()).hexdigest()[:10]

def strings():
    k = J(R / "public/data/knowledge.json"); ui = J(R / "content/translations/ui.en.json"); out = {}
    def add(kind, en, key=None):
        if not isinstance(en, str) or not en.strip(): return
        i = rid(en, key)
        if i not in out: out[i] = {"id": i, "kind": kind, "en": en, **({"key": key} if key else {})}
    for key, v in ui.items():
        if not key.startswith("_"): add("ui", v, key)
    for c in k["categories"]:
        add("category", c["title"]["en"]); add("blurb", c["blurb"])
        for s in c["subcategories"]: add("subcategory", s)
    E = k["entities"]
    for e in E: add("title", e["title"]["en"]); add("summary", e["summary"])
    for s in k["stories"]:
        add("story-title", s["title"])
        for c in s["scenes"]: add("scene-heading", c["heading"]); add("narration", c["narration"])
    for q in k["quiz"]:
        add("question", q["q"]); [add("option", o) for o in q["options"]]; add("explain", q["explain"])
    for t in k["timeline"]: add("event", t["label"]); add("date", t["date"])
    for v in k["vocab"]: add("meaning", v["meaning"])
    for e in E:
        for p in [e["photos"]["hero"], *e["photos"]["gallery"], *e["photos"]["scenes"]]:
            if p: add("photo-caption", p["caption"])
        for m in e["videos"] + e["recordings"]:
            for f in ("title", "description", "place"): add("media-" + f, m.get(f))
    for s in k["stories"]:
        for c in s["scenes"]:
            if c["photo"]: add("photo-caption", c["photo"]["caption"])
    # long texts of a topic stay together so a translator sees them in context
    for e in E:
        add("description", e["description"]); add("significance", e["culturalSignificance"])
        for f in e["facts"][:1]: add("fact", f)
        add("child", e["audiences"].get("child"))
        for s in e["process"] or []: add("step", s["step"]); add("step-detail", s.get("detail"))
        for h in e["hotspots"]: add("label", h.get("label"))
        for w in e["nepalBhasa"]: add("meaning", w["meaning"])
    for t in k["texts"]: add("detail", t)
    B.mkdir(parents=True, exist_ok=True); L = list(out.values())
    (B / "strings.json").write_text(json.dumps(L, ensure_ascii=False, indent=0))
    core = {"ui","category","blurb","subcategory","title","summary","story-title","scene-heading","narration","question","option","explain","event","date","meaning"}
    a = [x for x in L if x["kind"] in core]
    print(f"{len(L)} strings, {sum(len(x['en']) for x in L)} characters; first tier {len(a)} / {sum(len(x['en']) for x in a)}")
    return L

ROMAN = {r: i for i, r in enumerate("I II III IV V VI VII VIII IX X XI XII XIII XIV XV XVI XVII XVIII XIX XX XXI".split(), 1)}  # centuries in Romance languages, Russian…
SCRIPT = {"deva": r"[\u0900-\u097f]", "hans": r"[\u4e00-\u9fff]", "hant": r"[\u4e00-\u9fff]", "jpan": r"[\u3040-\u30ff\u4e00-\u9fff]", "kore": r"[\uac00-\ud7af]",
          "beng": r"[\u0980-\u09ff]", "thai": r"[\u0e00-\u0e7f]", "arab": r"[\u0600-\u06ff]", "cyrl": r"[\u0400-\u04ff]", "latn": r"[A-Za-z\u00c0-\u024f\u1e00-\u1eff]"}
MIN = {"hans": .16, "hant": .16, "jpan": .22, "kore": .28}
def digits(s): return sorted(int("".join(str(unicodedata.digit(c)) for c in m).lstrip("0") or 0) for m in re.findall(r"\d+", re.sub(r"(?<=\d)[,.\u202f\u00a0\u066c ](?=\d{3}(?!\d))", "", s)))
def glossary(): return [t for t in J(R / "content/i18n/terminology.json")["terms"]]
def problems(lang, src, tr, terms):
    sc = LANG[lang]["script"]; bad = []
    for x in src:
        t = tr.get(x["id"]); en = x["en"]; w = lambda m: bad.append((x["id"], m, en[:70], (t or "")[:70]))
        if not t: w("missing"); continue
        has = re.search(SCRIPT[sc], t); nums_only = not re.search(r"[A-Za-z]{2}", en)
        if not has and not nums_only: w("wrong script"); continue
        if sc != "latn" and len(re.findall(r"[A-Za-z]", t)) > .3 * len(t) and len(t) > 12: w("too much Latin")
        if len(en) > 60 and len(t) < len(en) * MIN.get(sc, .5): w("looks shortened")
        if len(en) > 40 and len(t) > len(en) * 2.4: w("looks padded")
        if sc == "latn" and t == en and len(en.split()) > 4: w("untranslated")
        a, b = digits(en), digits(t) + [ROMAN[r] for r in re.findall(r'\b[IVX]{1,5}(?=er?\b|\b)', t) if r in ROMAN]
        miss = [n for n in a if a.count(n) > b.count(n) and n > 12 and not (x['kind'] == 'narration' and n < 22)]  # centuries may be spelled out for the voice
        if miss and x["kind"] != "ui": w(f"number {miss} lost")
        if re.search(r"[\u2014]", t) and "\u2014" not in en: w("em dash added")
        en_t = re.sub(r'(The )?Kathmandu Post|Kathmandu Valley Preservation Trust|Rubin Museum[\w ]*|Buddha Jayanti|Nepali Times', '', en)  # names of papers, institutions and feasts may stay as they are
        for g in terms:
            r = g.get("r", {}).get(lang)
            if r and re.search(rf"\b{re.escape(g['term'])}\b", en_t) and not any(v.lower() in t.lower() for v in ([r] if isinstance(r, str) else r)): w(f"term {g['term']} → {r}")
    return bad
def rows(p):
    o = {}
    for l in Path(p).read_text().splitlines():
        if "\t" in l: i, t = l.split("\t", 1); o[i.strip()] = t.strip()
    return o
def load(lang): return J(R / f"content/translations/packs/{lang}/strings.json", {"strings": {}})
def terms_for(lang):
    own = J(B / lang / "terms.json", {}) or J(R / f"content/translations/packs/{lang}/terms.json", {}) or {}
    T = glossary()
    for t in T: t["r"] = {lang: own.get(t["term"])} if own.get(t["term"]) else {}
    return T
def batches(lang, size=48000):
    L = J(B / "strings.json"); have = load(lang)["strings"]; D = B / lang; D.mkdir(parents=True, exist_ok=True)
    todo = [x for x in L if x["id"] not in have]; n, cur, tot = 1, [], 0; made = []
    def flush():
        nonlocal n, cur, tot
        if cur: (D / f"in-{n:02}.tsv").write_text("\n".join(f"{x['id']}\t{x['kind']}\t{x['en']}" for x in cur) + "\n"); made.append((n, len(cur), tot)); n += 1; cur, tot = [], 0
    for x in todo:
        if tot + len(x["en"]) > size: flush()
        cur.append({**x, "en": re.sub(r"\s+", " ", x["en"])}); tot += len(x["en"])
    flush(); print(lang, made)
def check(lang, which=None):
    L = {x["id"]: x for x in J(B / "strings.json")}; T = terms_for(lang); total = 0; missing_terms = [t["term"] for t in T if not t["r"]]
    if missing_terms: print(f"terms.json: {len(missing_terms)} terms have no rendering: {', '.join(missing_terms[:8])}")
    for f in sorted((B / lang).glob("in-*.tsv")):
        n = f.stem[3:]
        if which and n not in which: continue
        o = B / lang / f"out-{n}.tsv"; src = [L[i] for i in (l.split('\t')[0] for l in f.read_text().splitlines() if l) if i in L]   # rows whose English has since changed are skipped
        bad = problems(lang, src, rows(o) if o.exists() else {}, T); total += len(bad)
        print(f"batch {n}: {'OK' if not bad else str(len(bad)) + ' to look at'}" + ("" if o.exists() else " (no output yet)"))
        if o.exists():
            for b in bad[:40]: print("  ", *b, sep=" | ")
    return total
def merge(lang, status="draft-machine-assisted"):
    L = {x["id"]: x for x in J(B / "strings.json")}; have = load(lang)["strings"]; T = terms_for(lang)
    for o in sorted((B / lang).glob("out-*.tsv")):
        for i, t in rows(o).items():
            if i in L and t: have[i] = unicodedata.normalize("NFC", t)
    have = {i: have[i] for i in L if i in have}                  # drops translations of sentences that no longer exist
    D = R / f"content/translations/packs/{lang}"; D.mkdir(parents=True, exist_ok=True)
    (D / "strings.json").write_text(json.dumps({"lang": lang, "status": status, "reviewedBy": None, "translator": "Claude (AI draft from the English source text)", "strings": have}, ensure_ascii=False, indent=0) + "\n")
    if (B / lang / "terms.json").exists(): (D / "terms.json").write_text((B / lang / "terms.json").read_text())
    bad = problems(lang, list(L.values()), have, T); kinds = {}
    for b in bad: kinds[b[1].split(" ")[0]] = kinds.get(b[1].split(" ")[0], 0) + 1
    print(f"{lang}: {len(have)}/{len(L)} strings merged; to look at: {kinds or 'nothing'}")
def derive(lang):
    src = LANG[lang]["derivedFrom"]; import opencc; cc = opencc.OpenCC("s2tw")
    S = load(src); out = {i: cc.convert(t) for i, t in S["strings"].items()}
    D = R / f"content/translations/packs/{lang}"; D.mkdir(parents=True, exist_ok=True)
    (D / "strings.json").write_text(json.dumps({"lang": lang, "status": S.get("status"), "reviewedBy": None, "derivedFrom": src,
        "translator": f"OpenCC s2tw conversion of the {src} draft", "strings": out}, ensure_ascii=False, indent=0) + "\n")
    T = J(R / f"content/translations/packs/{src}/terms.json")
    if T: (D / "terms.json").write_text(json.dumps({k: (cc.convert(v) if isinstance(v, str) else [cc.convert(x) for x in v]) for k, v in T.items()}, ensure_ascii=False, indent=1) + "\n")
    print(f"{lang}: {len(out)} strings derived from {src}")
if __name__ == "__main__":
    c, a = sys.argv[1], sys.argv[2:]
    {"strings": strings, "batches": lambda: batches(a[0]), "check": lambda: check(a[0], a[1:] or None), "merge": lambda: merge(a[0]), "derive": lambda: derive(a[0])}[c]()
