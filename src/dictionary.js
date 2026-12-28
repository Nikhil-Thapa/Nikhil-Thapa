import { kidLookup } from "./kid-words.js";

const CJK = /[\u3400-\u9fff]/;

let dictPromise;

export function loadDictionary() {
  if (!dictPromise) {
    dictPromise = fetch("/dict.json").then((res) => {
      if (!res.ok) throw new Error("Could not load the dictionary.");
      return res.json();
    });
  }
  return dictPromise;
}

export function onlyChinese(text) {
  return [...(text || "")].filter((ch) => CJK.test(ch)).join("");
}

export function toTraditional(text, dict) {
  return [...text]
    .map((ch) => {
      if (dict.words?.[ch] || kidLookup(ch)) return ch;
      return dict.simp?.[ch] || ch;
    })
    .join("");
}

function glossText(entry) {
  if (!entry?.d?.length) return "";
  return entry.d[0]
    .replace(/\(Cantonese\)\s*/g, "")
    .replace(/\(coll\.\)\s*/g, "")
    .replace(/\(verb\)\s*/g, "")
    .replace(/\(dialect\)\s*/g, "")
    .replace(/\(computing\)[^;]*/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function jyutpingFor(word, dict) {
  const kid = kidLookup(word);
  if (kid?.j) return kid.j;
  const trad = dict.words[word] ? word : dict.simp?.[word] || word;
  const entry = dict.words[trad] || dict.words[word];
  if (entry?.j) return entry.j;
  return [...word]
    .map((ch) => kidLookup(ch)?.j || dict.words[ch]?.j || "")
    .filter(Boolean)
    .join(" ");
}

export function lookupWord(word, dict) {
  const kid = kidLookup(word);
  if (kid) {
    return {
      word,
      jyutping: kid.j,
      english: kid.en,
      exampleZh: kid.zh,
      exampleEn: kid.ex,
      source: "kid",
    };
  }
  const trad = dict.words[word] ? word : dict.simp?.[word] || word;
  const entry = dict.words[trad] || dict.words[word];
  if (!entry) return null;
  return {
    word: trad,
    jyutping: jyutpingFor(trad, dict),
    english: glossText(entry),
    exampleZh: "",
    exampleEn: "",
    source: "dict",
  };
}

export function segment(text, dict) {
  const chars = [...text];
  const words = [];
  let i = 0;
  while (i < chars.length) {
    let matched = "";
    const max = Math.min(6, chars.length - i);
    for (let len = max; len >= 1; len -= 1) {
      const slice = chars.slice(i, i + len).join("");
      const trad = dict.simp?.[slice] || slice;
      if (kidLookup(slice) || dict.words[slice] || dict.words[trad]) {
        matched = slice;
        break;
      }
    }
    if (!matched) matched = chars[i];
    words.push(matched);
    i += matched.length;
  }
  return words;
}

function fallbackExample(word, english) {
  const meaning = english || word;
  return {
    exampleZh: `呢個係「${word}」。`,
    exampleEn: `This is ${meaning}.`,
  };
}

export async function explainText(rawText) {
  const dict = await loadDictionary();
  const chinese = toTraditional(onlyChinese(rawText), dict);
  if (!chinese) {
    return null;
  }
  const parts = segment(chinese, dict).map((word) => {
    const found = lookupWord(word, dict);
    if (found) return found;
    return {
      word,
      jyutping: "",
      english: "",
      exampleZh: "",
      exampleEn: "",
      source: "none",
    };
  });

  const whole = lookupWord(chinese, dict);
  const english =
    whole?.english ||
    parts
      .map((part) => part.english)
      .filter(Boolean)
      .join(" · ");
  const jyutping =
    whole?.jyutping ||
    parts
      .map((part) => part.jyutping || jyutpingFor(part.word, dict))
      .filter(Boolean)
      .join(" ");

  const focus = whole || parts.find((part) => part.exampleZh) || parts[0];
  const example =
    focus?.exampleZh
      ? { exampleZh: focus.exampleZh, exampleEn: focus.exampleEn }
      : fallbackExample(chinese, english);

  return {
    chinese,
    jyutping,
    english,
    exampleZh: example.exampleZh,
    exampleEn: example.exampleEn,
    parts,
  };
}
