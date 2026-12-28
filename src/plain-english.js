import { kidLookup } from "./kid-words.js";

const EVERYDAY = {
  以上: "above",
  字詞: "words",
  讀出: "read aloud",
  以上字詞: "the words above",
  今日: "today",
  功課: "homework",
  中文: "Chinese",
};

function firstSense(text) {
  return (text || "")
    .split(/[;；]/)[0]
    .replace(/\([^)]*\)/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function lookupEntry(word, dict) {
  const trad = dict.words?.[word] ? word : dict.simp?.[word] || word;
  return dict.words?.[trad] || dict.words?.[word] || null;
}

export function everydayMeaning(word, dict) {
  if (!word) return "";
  if (EVERYDAY[word]) return EVERYDAY[word];
  const kid = kidLookup(word);
  if (kid?.en) return firstSense(kid.en);
  const entry = lookupEntry(word, dict);
  if (!entry) return "";
  return firstSense(entry.d?.[0] || "");
}

function stripTo(gloss) {
  return gloss.replace(/^to\s+/i, "").trim();
}

function withArticle(gloss) {
  if (!gloss) return "";
  if (/^(a|an|the|my|your|our)\b/i.test(gloss)) return gloss;
  if (/^(i|you|he|she|we|they|mum|dad|please)\b/i.test(gloss)) return gloss;
  if (/\s/.test(gloss)) return gloss;
  return gloss;
}

function composeParts(parts, dict) {
  if (!parts.length) return "";
  const words = parts.map((part) => part.word);
  const meanings = parts.map((part) => everydayMeaning(part.word, dict) || part.word);

  if (words[0] === "請" && words.length > 1) {
    const rest = composeParts(parts.slice(1), dict);
    return `Please ${rest.charAt(0).toLowerCase()}${rest.slice(1)}`;
  }

  if (words[0] === "我" && words.length > 1) {
    const rest = parts.slice(1);
    const verb = stripTo(everydayMeaning(rest[0].word, dict) || rest[0].word);
    const after = rest
      .slice(1)
      .map((part) => everydayMeaning(part.word, dict))
      .filter(Boolean)
      .join(" ");
    return ["I", verb, after].filter(Boolean).join(" ");
  }

  if (words.includes("以上") && words.length > 1) {
    const index = words.indexOf("以上");
    const before = index > 0 ? composeParts(parts.slice(0, index), dict) : "";
    const after = parts
      .slice(index + 1)
      .map((part) => everydayMeaning(part.word, dict))
      .filter(Boolean)
      .join(" ");
    if (after) {
      return [before, `the ${after} above`].filter(Boolean).join(" ");
    }
  }

  if (parts.length === 1) {
    return withArticle(meanings[0]);
  }

  return meanings
    .map((meaning, index) => (index === 0 ? meaning : stripTo(meaning)))
    .filter(Boolean)
    .join(" ");
}

function capitalize(text) {
  if (!text) return "";
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function finishSentence(text) {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return "";
  const sentence = capitalize(clean);
  return /[.!?]$/.test(sentence) ? sentence : `${sentence}.`;
}

export function explainLine(line, dict, segment, toTraditional, onlyChinese) {
  const chinese = toTraditional(onlyChinese(line), dict);
  if (!chinese) return "";
  if (EVERYDAY[chinese] || kidLookup(chinese)) {
    return finishSentence(everydayMeaning(chinese, dict));
  }
  const parts = segment(chinese, dict).map((word) => ({ word }));
  return finishSentence(composeParts(parts, dict));
}

export function explainPage(lines, dict, helpers) {
  const explained = lines
    .map((line) => explainLine(line, dict, helpers.segment, helpers.toTraditional, helpers.onlyChinese))
    .filter(Boolean);
  if (!explained.length) return "";
  if (explained.length === 1) return explained[0];
  return explained.join(" ");
}
