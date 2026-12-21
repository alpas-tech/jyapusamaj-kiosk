// On-screen keyboard layouts and composition. Visitors never see the Android keyboard (it could leave the kiosk).
export interface Layout { label: string; rows: string[][]; compose?: (text: string, key: string) => string }
const r = (...s: string[]) => s.map(x => x.includes(' ') ? x.split(' ') : [...x]);
const L: Record<string, Layout> = {
  latn: { label: 'abc', rows: r('1234567890', 'qwertyuiop', 'asdfghjkl', 'zxcvbnm') },
  es: { label: 'abc', rows: r('1234567890', 'qwertyuiop', 'asdfghjklñ', 'zxcvbnm', 'áéíóúü') },
  pt: { label: 'abc', rows: r('1234567890', 'qwertyuiop', 'asdfghjklç', 'zxcvbnm', 'áàâãéêíóôõú') },
  azerty: { label: 'abc', rows: r('1234567890', 'azertyuiop', 'qsdfghjklm', 'wxcvbn', 'éèêàâçîïôùû') },
  qwertz: { label: 'abc', rows: r('1234567890', 'qwertzuiopü', 'asdfghjklöä', 'yxcvbnmß') },
  cyrl: { label: 'абв', rows: r('1234567890', 'йцукенгшщзхъ', 'фывапролджэё', 'ячсмитьбю') },
  arab: { label: 'ابت', rows: r('1234567890', 'ضصثقفغعهخحجد', 'شسيبلاتنمكط', 'ئءؤرىةوزظذ', 'أإآ') },
  beng: { label: 'অআ', rows: r('অ আ ই ঈ উ ঊ এ ঐ ও ঔ', 'ক খ গ ঘ ঙ চ ছ জ ঝ ঞ', 'ট ঠ ড ঢ ণ ত থ দ ধ ন', 'প ফ ব ভ ম য র ল শ ষ', 'স হ া ি ী ু ূ ে ৈ ো', 'ৌ ং ঃ ্ ঁ ৃ ড় ঢ় য় ৎ') },
  thai: { label: 'กข', rows: r('ก ข ค ฆ ง จ ฉ ช ซ ฌ ญ', 'ฎ ฏ ฐ ฑ ฒ ณ ด ต ถ ท ธ', 'น บ ป ผ ฝ พ ฟ ภ ม ย ร', 'ล ว ศ ษ ส ห ฬ อ ฮ ฤ', 'ะ ั า ำ ิ ี ึ ื ุ ู ็', 'เ แ โ ใ ไ ๆ ์ ่ ้ ๊ ๋') },
  deva: { label: 'अआ', rows: r('अ आ इ ई उ ऊ ए ऐ ओ औ', 'क ख ग घ ङ च छ ज झ ञ', 'ट ठ ड ढ ण त थ द ध न', 'प फ ब भ म य र ल व श', 'ष स ह ा ि ी ु ू े ै ो', 'ौ ं ः ् ँ ृ ज्ञ त्र क्ष') },
  kana: { label: 'かな', rows: r('わらやまはなたさかあ', '　り　みひにちしきい', 'をるゆむふぬつすくう', '　れ　めへねてせけえ', 'んろよもほのとそこお', '゛ ゜ 小 ー'), compose: kana },
  hangul: { label: '한글', rows: r('ㅂㅈㄷㄱㅅㅛㅕㅑㅐㅔ', 'ㅃㅉㄸㄲㅆㅒㅖ', 'ㅁㄴㅇㄹㅎㅗㅓㅏㅣ', 'ㅋㅌㅊㅍㅠㅜㅡ'), compose: hangul },
};
export const layout = (id: string) => L[id] ?? L.latn;
/** Combining signs need a dotted circle to be legible on a key cap. */
export const cap = (c: string) => [...c].length === 1 && /\p{M}/u.test(c) ? '◌' + c : c;

function kana(t: string, k: string) {
  const last = t.slice(-1), rest = t.slice(0, -1);
  if (k === '゛') { const x = (last + '\u3099').normalize('NFC'); return x.length === 1 ? rest + x : t; }
  if (k === '゜') { const x = (last + '\u309a').normalize('NFC'); return x.length === 1 ? rest + x : t; }
  if (k === '小') { const a = 'あいうえおつやゆよわ', b = 'ぁぃぅぇぉっゃゅょゎ'; return a.includes(last) && last ? rest + b[a.indexOf(last)] : b.includes(last) && last ? rest + a[b.indexOf(last)] : t; }
  return t + k;
}
// Hangul syllables are composed as the visitor types: lead + vowel + optional tail.
const CHO = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'], JUNG = [...'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'], JONG = ['', ...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'];
const VV: Record<string, string> = { ㅗㅏ: 'ㅘ', ㅗㅐ: 'ㅙ', ㅗㅣ: 'ㅚ', ㅜㅓ: 'ㅝ', ㅜㅔ: 'ㅞ', ㅜㅣ: 'ㅟ', ㅡㅣ: 'ㅢ' }, CC: Record<string, string> = { ㄱㅅ: 'ㄳ', ㄴㅈ: 'ㄵ', ㄴㅎ: 'ㄶ', ㄹㄱ: 'ㄺ', ㄹㅁ: 'ㄻ', ㄹㅂ: 'ㄼ', ㄹㅅ: 'ㄽ', ㄹㅌ: 'ㄾ', ㄹㅍ: 'ㄿ', ㄹㅎ: 'ㅀ', ㅂㅅ: 'ㅄ' };
const syl = (l: number, v: number, t: number) => String.fromCharCode(0xac00 + (l * 21 + v) * 28 + t);
function hangul(t: string, k: string) {
  const last = t.slice(-1), rest = t.slice(0, -1), c = last ? last.charCodeAt(0) - 0xac00 : -1, vowel = JUNG.includes(k);
  if (c >= 0 && c < 11172) {
    const l = Math.floor(c / 588), v = Math.floor(c % 588 / 28), j = c % 28;
    if (vowel) {
      if (!j) { const m = VV[JUNG[v] + k]; return m ? rest + syl(l, JUNG.indexOf(m), 0) : t + k; }
      const two = Object.entries(CC).find(([, x]) => x === JONG[j]); const move = two ? two[0][1] : JONG[j]; // the tail becomes the next lead
      return rest + syl(l, v, two ? JONG.indexOf(two[0][0]) : 0) + syl(CHO.indexOf(move), JUNG.indexOf(k), 0);
    }
    if (!j) return JONG.includes(k) ? rest + syl(l, v, JONG.indexOf(k)) : t + k;
    const m = CC[JONG[j] + k]; return m ? rest + syl(l, v, JONG.indexOf(m)) : t + k;
  }
  if (vowel && CHO.includes(last) && last) return rest + syl(CHO.indexOf(last), JUNG.indexOf(k), 0);
  return t + k;
}
/** Search folding: case, accents, Arabic letter variants and vowel marks; combining vowels of Indic and Thai scripts are kept. */
export const fold = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f\u064b-\u065f\u0670\u0640]/g, '').replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627').replace(/\u0649/g, '\u064a').replace(/\u0629/g, '\u0647').replace(/đ/g, 'd').replace(/ß/g, 'ss').replace(/ø/g, 'o').replace(/ł/g, 'l').normalize('NFC');
