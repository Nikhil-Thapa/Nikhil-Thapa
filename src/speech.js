let voicesReady = null;
let speakToken = 0;

function loadVoices() {
  if (voicesReady) return voicesReady;
  voicesReady = new Promise((resolve) => {
    const existing = speechSynthesis.getVoices();
    if (existing.length) {
      resolve(existing);
      return;
    }
    const done = () => resolve(speechSynthesis.getVoices());
    speechSynthesis.addEventListener("voiceschanged", done, { once: true });
    setTimeout(done, 800);
  });
  return voicesReady;
}

function pickVoice(voices, prefs) {
  const lowered = prefs.map((item) => item.toLowerCase());
  for (const pref of lowered) {
    const exact = voices.find((voice) => voice.lang.toLowerCase() === pref);
    if (exact) return exact;
  }
  for (const pref of lowered) {
    const partial = voices.find((voice) => voice.lang.toLowerCase().startsWith(pref));
    if (partial) return partial;
  }
  return null;
}

function speakOnce(text, lang, voice) {
  return new Promise((resolve) => {
    if (!text) {
      resolve();
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    if (voice) utterance.voice = voice;
    utterance.rate = 0.92;
    utterance.onend = () => resolve();
    utterance.onerror = () => resolve();
    console.info("speak", lang, text);
    speechSynthesis.speak(utterance);
  });
}

export function unlockSpeech() {
  if (!("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  const warm = new SpeechSynthesisUtterance(" ");
  warm.volume = 0;
  speechSynthesis.speak(warm);
  loadVoices();
}

export async function speakRecognition(chinese, english) {
  if (!("speechSynthesis" in window) || !chinese) {
    return { cantonese: false, english: false };
  }
  const token = ++speakToken;
  speechSynthesis.cancel();
  const voices = await loadVoices();
  if (token !== speakToken) return { cantonese: false, english: false };

  const cantoneseVoice = pickVoice(voices, ["zh-hk", "yue-hk", "yue", "zh-hant-hk"]);
  const englishVoice = pickVoice(voices, ["en-hk", "en-gb", "en-us", "en"]);

  if (cantoneseVoice) {
    await speakOnce(chinese, cantoneseVoice.lang || "zh-HK", cantoneseVoice);
  } else {
    console.info("speak-missing", "zh-HK", chinese);
  }
  if (token !== speakToken) return { cantonese: Boolean(cantoneseVoice), english: false };

  if (english) {
    await speakOnce(english, englishVoice?.lang || "en-US", englishVoice);
  }
  return { cantonese: Boolean(cantoneseVoice), english: Boolean(english) };
}
