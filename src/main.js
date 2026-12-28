import { explainText, onlyChinese } from "./dictionary.js";
import { loadOcr, readImage } from "./ocr.js";
import { speakRecognition, unlockSpeech } from "./speech.js";

const els = {
  status: document.getElementById("status"),
  preview: document.getElementById("preview"),
  grab: document.getElementById("grab"),
  freezeFrame: document.getElementById("freeze-frame"),
  pauseWatch: document.getElementById("pause-watch"),
  scanFrame: document.getElementById("scan-frame"),
  startCard: document.getElementById("start-card"),
  openCamera: document.getElementById("open-camera"),
  installHint: document.getElementById("install-hint"),
  resultHint: document.getElementById("result-hint"),
  chars: document.getElementById("chars"),
  jyutping: document.getElementById("jyutping"),
  english: document.getElementById("english"),
  speakNote: document.getElementById("speak-note"),
  result: document.getElementById("result"),
};

const state = {
  stream: null,
  scanning: false,
  busy: false,
  lastText: "",
  stableCount: 0,
  shownText: "",
  modelsReady: false,
  paused: false,
};

function setStatus(text) {
  els.status.textContent = text;
}

async function prepareModels() {
  setStatus("Getting the reading model ready…");
  await loadOcr();
  state.modelsReady = true;
}

function showResult(explained, displayText) {
  els.resultHint.hidden = true;
  els.chars.textContent = displayText || explained.chinese;
  els.jyutping.textContent = explained.jyutping || "";
  els.english.textContent = explained.english || "Meaning not found yet.";
}

async function handleRecognized(rawText, displayText = "") {
  if (state.paused) return;
  const chinese = onlyChinese(rawText);
  if (chinese.length < 1) {
    setStatus("Watching the page…");
    return;
  }
  if (chinese === state.lastText) {
    state.stableCount += 1;
  } else {
    state.lastText = chinese;
    state.stableCount = 1;
  }
  if (state.stableCount < 2) {
    setStatus("Reading…");
    return;
  }
  if (chinese === state.shownText) {
    setStatus("Watching live. Move to the next word when you are ready.");
    return;
  }

  const explained = await explainText(chinese, displayText || rawText);
  if (!explained || state.paused) return;
  state.shownText = chinese;
  showResult(explained, displayText);
  setStatus("Speaking the characters and the meaning.");
  speakRecognition(explained.chinese, explained.english).then((spoken) => {
    if (state.shownText !== chinese) return;
    if (state.paused) {
      setStatus("Paused. Take your time with this page.");
      return;
    }
    if (!spoken.cantonese) {
      els.speakNote.hidden = false;
      els.speakNote.textContent =
        "This phone has no Cantonese voice, so the characters were not spoken. Jyutping is shown above. English can still be spoken.";
    } else {
      els.speakNote.hidden = true;
      els.speakNote.textContent = "";
    }
    setStatus("Watching live. Move to the next word when you are ready.");
  });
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

function freezeCamera() {
  const video = els.preview;
  const canvas = els.freezeFrame;
  const width = video.videoWidth;
  const height = video.videoHeight;
  if (width && height) {
    canvas.width = width;
    canvas.height = height;
    canvas.getContext("2d").drawImage(video, 0, 0, width, height);
  }
  canvas.hidden = false;
  els.scanFrame.hidden = true;
  els.preview.pause();
}

function unfreezeCamera() {
  els.freezeFrame.hidden = true;
  if (state.stream) els.scanFrame.hidden = false;
  els.preview.play().catch(() => {});
}

function setPaused(paused) {
  state.paused = paused;
  els.pauseWatch.hidden = false;
  els.pauseWatch.textContent = paused ? "Keep watching" : "Pause";
  els.pauseWatch.setAttribute("aria-pressed", paused ? "true" : "false");
  if (paused) {
    freezeCamera();
    setStatus("Paused. Take your time with this page.");
  } else {
    unfreezeCamera();
    state.lastText = "";
    state.stableCount = 0;
    setStatus("Watching live.");
  }
}

async function scanOnce() {
  if (state.paused || state.busy || !state.modelsReady) return;
  const frame = grabFrame();
  if (!frame) return;
  state.busy = true;
  try {
    const result = await readImage(frame);
    if (state.paused) return;
    const displayText = (result.items || [])
      .map((item) => item.text)
      .filter(Boolean)
      .join("\n");
    console.info("ocr", result.text, result.score);
    await handleRecognized(result.text, displayText);
  } catch (err) {
    console.warn(err);
    setStatus("Could not read this frame. Still watching.");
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
    setTimeout(tick, 450);
  };
  tick();
}

async function openCamera() {
  unlockSpeech();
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
    els.pauseWatch.hidden = false;
    setPaused(false);
    setStatus("Camera is on. Keep it pointed at the homework.");
    await prepareModels();
    if (!state.paused) setStatus("Watching live.");
    startScanLoop();
  } catch (err) {
    console.warn(err);
    els.openCamera.disabled = false;
    setStatus("The camera could not open.");
  }
}

els.result.addEventListener("click", () => {
  if (!state.shownText) return;
  speakRecognition(els.chars.textContent.replace(/\s+/g, ""), els.english.textContent);
});

if (
  window.matchMedia("(display-mode: standalone)").matches ||
  window.navigator.standalone
) {
  els.installHint.hidden = true;
}

els.openCamera.addEventListener("click", () => {
  openCamera();
});

els.pauseWatch.addEventListener("click", () => {
  if (!state.stream) return;
  setPaused(!state.paused);
});

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  navigator.serviceWorker.register("/sw.js").catch(() => {});
}
