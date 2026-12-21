"""Eczar 2014-: its Nepali ('NEP ') language system omits the 'rphf' reordering used by the default Devanagari one, so text
marked lang="ne" loses its reph (वर्ष shows a visible virama). Dropping that language record makes shaping fall back to the
default system. The font keeps its OFL licence; no reserved font name is declared.   tools/.venv/bin/python -I tools/fontfix.py"""
from pathlib import Path
from fontTools.ttLib import TTFont
f = Path(__file__).resolve().parent.parent / 'public/fonts/Eczar.ttf'; t = TTFont(f)
for tag in ('GSUB', 'GPOS'):
    if tag not in t: continue
    fl = [r.FeatureTag for r in t[tag].table.FeatureList.FeatureRecord]
    for s in t[tag].table.ScriptList.ScriptRecord:
        for l in s.Script.LangSysRecord: print(tag, s.ScriptTag, l.LangSysTag, 'missing', sorted({fl[i] for i in s.Script.DefaultLangSys.FeatureIndex} - {fl[i] for i in l.LangSys.FeatureIndex}))
        s.Script.LangSysRecord = [l for l in s.Script.LangSysRecord if l.LangSysTag.strip() != 'NEP']; s.Script.LangSysCount = len(s.Script.LangSysRecord)
t.save(f)
