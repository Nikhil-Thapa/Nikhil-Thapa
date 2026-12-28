import { explainText, onlyChinese } from "./dictionary.js";
import { loadOcr, readImage } from "./ocr.js";
import { loadTranslator, translateChinese } from "./translate.js";

const els = {
  status: document.getElementById("status"),
  preview: document.getElementById("preview"),
  grab: document.getElementById("grab"),
  scanFrame: document.getElementById("scan-frame"),
  startCard: document.getElementById("start-card"),
  openCamera: document.getElementById("open-camera"),
  photoInput: document.getElementById("photo-input"),
  resultHint: document.getElementById("result-hint"),
  chars: document.getElementById("chars"),
  jyutping: document.getElementById("jyutping"),
  english: document.getElementById("english"),
  neural: document.getElementById("neural"),
  exampleBox: document.getElementById("example-box"),
  exampleZh: document.getElementById("example-zh"),
  exampleEn: document.getElementById("example-en"),
  wordList: document.getElementById("word-list"),
  setup: document.getElementById("setup"),
  setupText: document.getElementById("setup-text"),
  setupBar: document.getElementById("setup-bar"),
};

const state = {
  stream: null,
  scanning: false,
  busy: false,
  lastText: "",
  stableCount: 0,
  shownText: "",
  modelsReady: false,
};

function setStatus(text) {
  els.status.textContent = text;
}

function setSetup(message, progress, ready = false) {
  els.setupText.textContent = message;
  els.setupBar.style.width = `${Math.round(Math.max(0, Math.min(1, progress)) * 100)}%`;
  els.setup.classList.toggle("ready", ready);
}

function onModelProgress(event) {
  setSetup(event.message, event.progress, event.progress >= 1);
}

async function prepareModels() {
  setSetup(
    "First visit: downloading the reading and translation models. After that they stay on this phone.",
    0.02,
  );
  await loadOcr(onModelProgress);
  state.modelsReady = true;
  setStatus("Watching the page. Hold it steady.");
  loadTranslator(onModelProgress)
    .then(() => {
      setSetup(
        "Models are on this phone. After this first download, reading and translation can work offline.",
        1,
        true,
      );
    })
    .catch((err) => {
      console.warn(err);
      setSetup(
        "The reading model is ready. Sentence translation could not download, so meanings will come from the Cantonese dictionary.",
        0.85,
      );
    });
}

function showResult(explained, neuralEnglish, displayText) {
  els.resultHint.hidden = true;
  els.chars.textContent = displayText || explained.chinese;
  els.jyutping.textContent = explained.jyutping || "";
  els.english.textContent =
    explained.english || neuralEnglish || "Meaning not found yet.";
  if (neuralEnglish && neuralEnglish !== explained.english) {
    els.neural.hidden = false;
    els.neural.textContent = `Whole page: ${neuralEnglish}`;
  } else {
    els.neural.hidden = true;
    els.neural.textContent = "";
  }
  els.exampleZh.textContent = explained.exampleZh;
  els.exampleEn.textContent = explained.exampleEn;
  els.exampleBox.hidden = false;
  els.wordList.replaceChildren();
  if (explained.parts.length > 1) {
    for (const part of explained.parts) {
      if (!part.english) continue;
      const item = document.createElement("li");
      item.textContent = `${part.word}  ${part.english}`;
      els.wordList.append(item);
    }
  }
}

async function handleRecognized(rawText, { immediate = false, displayText = "" } = {}) {
  const chinese = onlyChinese(rawText);
  if (chinese.length < 1) {
    setStatus("Hold the page steady so the words can be read.");
    return;
  }
  if (chinese === state.lastText) {
    state.stableCount += 1;
  } else {
    state.lastText = chinese;
    state.stableCount = 1;
  }
  if (!immediate && state.stableCount < 2 && chinese !== state.shownText) {
    setStatus("Reading… keep the page still.");
    return;
  }
  if (chinese === state.shownText) {
    setStatus("Got it. You can move to the next line.");
    return;
  }

  const explained = await explainText(chinese);
  if (!explained) return;
  state.shownText = chinese;
  showResult(explained, "", displayText);
  setStatus("Here is what the page says.");

  if (chinese.length >= 2) {
    try {
      const translated = await translateChinese(explained.chinese);
      if (state.shownText === chinese && translated.english) {
        showResult(explained, translated.english, displayText);
      }
    } catch (err) {
      console.warn(err);
    }
  }
}

function grabFrame() {
  const video = els.preview;
  const canvas = els.grab;
  const width = video.videoWidth;
  const height = video.videoHeight;
  if (!width || !height) return null;
  const maxSide = 960;
  const scale = Math.min(1, maxSide / Math.max(width, height));
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  return canvas;
}

async function scanOnce() {
  if (state.busy || !state.modelsReady) return;
  const frame = grabFrame();
  if (!frame) return;
  state.busy = true;
  try {
    const result = await readImage(frame);
    const displayText = (result.items || [])
      .map((item) => item.text)
      .filter(Boolean)
      .join("\n");
    console.info("ocr", result.text, result.score);
    await handleRecognized(result.text, { displayText });
  } catch (err) {
    console.warn(err);
    setStatus("Could not read this frame. Try again.");
  } finally {
    state.busy = false;
  }
}

function startScanLoop() {
  if (state.scanning) return;
  state.scanning = true;
  const tick = async () => {
    if (!state.scanning) return;
    await scanOnce();
    setTimeout(tick, 700);
  };
  tick();
}

async function openCamera() {
  els.openCamera.disabled = true;
  setStatus("Opening the camera…");
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {
        facingMode: { ideal: "environment" },
        width: { ideal: 1280 },
        height: { ideal: 720 },
      },
    });
    state.stream = stream;
    els.preview.srcObject = stream;
    await els.preview.play();
    els.startCard.hidden = true;
    els.scanFrame.hidden = false;
    setStatus("Camera is on. Point it at the homework.");
    await prepareModels();
    startScanLoop();
  } catch (err) {
    console.warn(err);
    els.openCamera.disabled = false;
    setStatus("The camera could not open. You can choose a photo instead.");
  }
}

async function readPhoto(file) {
  setStatus("Reading the photo…");
  try {
    await prepareModels();
    const bitmap = await createImageBitmap(file);
    const result = await readImage(bitmap);
    state.lastText = "";
    state.stableCount = 2;
    const displayText = (result.items || [])
      .map((item) => item.text)
      .filter(Boolean)
      .join("\n");
    await handleRecognized(result.text, { immediate: true, displayText });
  } catch (err) {
    console.warn(err);
    setStatus("Could not read that photo.");
  }
}

els.openCamera.addEventListener("click", () => {
  openCamera();
});

els.photoInput.addEventListener("change", () => {
  const file = els.photoInput.files?.[0];
  if (file) readPhoto(file);
});

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  navigator.serviceWorker.register("/sw.js").catch(() => {});
}
