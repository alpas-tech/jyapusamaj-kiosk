"""Voice samples before bulk narration: one passage with Newar names per voice, read back by Whisper.
  tools/.venv/bin/python tools/voice_samples.py [lang ...] → production/voice-samples/<lang>-<voice>.wav, reports/qa/voice-samples.json
Similarity compares the recognised text with the script (letters only). Low values mean slurred or wrong speech."""
import json, sys, re, unicodedata, difflib, time
from pathlib import Path
import numpy as np, soundfile as sf, torch, librosa
from kokoro import KPipeline
R = Path(__file__).resolve().parents[1]; V = json.loads((R / "content/i18n/voices.json").read_text())["languages"]; OUT = R / "production/voice-samples"; OUT.mkdir(parents=True, exist_ok=True)
T = {
 "hi": "पाटन के पुराने चौक में ढोल की आवाज़ गूँजती है। ज्यापू किसान धिमे बजाते हैं, और दादी त्योहार के लिए योमरी बनाती हैं।",
 "zh": "在帕坦古老的庭院里，鼓声阵阵。贾普农民敲起迪梅鼓，奶奶正在为节日制作甜米糕。",
 "ja": "パタンの古い中庭に、太鼓の音が響きます。ジャプの農民はディメを打ち、おばあさんは祭りのためにヨマリを作ります。",
 "es": "En los antiguos patios de Patan resuenan los tambores. Los agricultores jyapu tocan el dhime, y la abuela prepara yomari para la fiesta.",
 "fr": "Dans les vieilles cours de Patan, les tambours résonnent. Les paysans jyapu jouent du dhime, et la grand-mère prépare des yomari pour la fête.",
 "it": "Negli antichi cortili di Patan risuonano i tamburi. I contadini jyapu suonano il dhime, e la nonna prepara gli yomari per la festa.",
 "pt": "Nos antigos pátios de Patan ressoam os tambores. Os agricultores jyapu tocam o dhime, e a avó prepara yomari para a festa.",
}
from transformers import WhisperForConditionalGeneration, WhisperProcessor
W = "openai/whisper-large-v3-turbo"; proc = WhisperProcessor.from_pretrained(W); asr = WhisperForConditionalGeneration.from_pretrained(W, torch_dtype=torch.float32).eval()
n = lambda s: "".join(c for c in unicodedata.normalize("NFKC", s.lower()) if unicodedata.category(c)[0] in "LM")
rep = R / "reports/qa/voice-samples.json"; res = json.loads(rep.read_text()) if rep.exists() else {}
for l in sys.argv[1:] or list(V):
    lex = R / f'content/i18n/pronunciation/{l}.json'; LEX = json.loads(lex.read_text())['words'] if lex.exists() else {}
    spoken = re.sub(r'\w+', lambda m: LEX.get(m[0].lower(), m[0]), T[l])
    if V[l]["engine"] != "kokoro": continue
    p = KPipeline(lang_code=V[l]["code"], repo_id="hexgrad/Kokoro-82M")
    for v in dict.fromkeys(V[l][r] for r in ("f", "f2", "m", "m2")):
        a = np.concatenate([x.audio.numpy() for x in p(spoken, voice=v, speed=.95)]); sf.write(OUT / f"{l}-{v}.wav", a, 24000)
        f = proc(librosa.resample(a, orig_sr=24000, target_sr=16000), sampling_rate=16000, return_tensors="pt").input_features
        with torch.inference_mode(): txt = proc.batch_decode(asr.generate(f, language=l, task="transcribe", max_new_tokens=200), skip_special_tokens=True)[0]
        res[f"{l}/{v}"] = {"similarity": round(difflib.SequenceMatcher(None, n(T[l]), n(txt), autojunk=False).ratio(), 3), "seconds": round(len(a) / 24000, 1), "charsPerSec": round(len(T[l]) / (len(a) / 24000), 1), "heard": txt.strip(), "date": time.strftime("%Y-%m-%d")}
        rep.write_text(json.dumps(res, ensure_ascii=False, indent=1))
        print(l, v, res[f"{l}/{v}"], flush=True)

