import { PaddleOCR } from "@paddleocr/paddleocr-js";

const CACHE_NAME = "canto-ocr-models-v1";
const BOS =
  "https://paddle-model-ecology.bj.bcebos.com/paddlex/official_inference_model/paddle3.0.0/";
const HF = "https://huggingface.co/PaddlePaddle/";

const DET_MODEL = "PP-OCRv6_small_det";
const REC_MODEL = "PP-OCRv6_small_rec";

function tarHeader(name, size) {
  const buf = new Uint8Array(512);
  const encoder = new TextEncoder();
  const write = (text, offset, length) => {
    buf.set(encoder.encode(text).slice(0, length), offset);
  };
  write(name, 0, 100);
  write("0000644", 100, 8);
  write("0000000", 108, 8);
  write("0000000", 116, 8);
  write(size.toString(8).padStart(11, "0"), 124, 12);
  write(Math.floor(Date.now() / 1000).toString(8).padStart(11, "0"), 136, 12);
  buf[156] = 48;
  write("ustar", 257, 6);
  write("00", 263, 2);
  let sum = 0;
  for (let i = 0; i < 512; i += 1) sum += i >= 148 && i < 156 ? 32 : buf[i];
  write(sum.toString(8).padStart(6, "0"), 148, 7);
  buf[155] = 32;
  return buf;
}

function buildTar(files) {
  const chunks = [];
  for (const file of files) {
    chunks.push(tarHeader(file.name, file.bytes.length));
    chunks.push(file.bytes);
    const pad = (512 - (file.bytes.length % 512)) % 512;
    if (pad) chunks.push(new Uint8Array(pad));
  }
  chunks.push(new Uint8Array(1024));
  const total = chunks.reduce((n, c) => n + c.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}

async function fetchBytes(url, onProgress) {
  const res = await fetch(url, { mode: "cors" });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  const total = Number(res.headers.get("content-length") || 0);
  if (!res.body || !total) {
    return new Uint8Array(await res.arrayBuffer());
  }
  const reader = res.body.getReader();
  const chunks = [];
  let loaded = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    loaded += value.length;
    onProgress?.(loaded, total);
  }
  const out = new Uint8Array(loaded);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}

async function cacheMatch(key) {
  try {
    const cache = await caches.open(CACHE_NAME);
    return await cache.match(key);
  } catch {
    return null;
  }
}

async function cachePut(key, blob) {
  try {
    const cache = await caches.open(CACHE_NAME);
    await cache.put(key, new Response(blob));
  } catch {
    // Private mode can block Cache Storage; the current session still works.
  }
}

async function loadModelTar(name, onProgress) {
  const key = `/models/${name}.tar`;
  const hit = await cacheMatch(key);
  if (hit) {
    onProgress?.(1, 1, true);
    return URL.createObjectURL(await hit.blob());
  }

  let bytes;
  const bosUrl = `${BOS}${name}_onnx_infer.tar`;
  for (const suffix of ["", `?r=${Math.random().toString(36).slice(2)}`]) {
    try {
      bytes = await fetchBytes(bosUrl + suffix, onProgress);
      break;
    } catch {
      bytes = null;
    }
  }

  if (!bytes) {
    const base = `${HF}${name}_onnx/resolve/main/`;
    const [onnx, yml] = await Promise.all([
      fetchBytes(base + "inference.onnx", onProgress),
      fetchBytes(base + "inference.yml"),
    ]);
    bytes = buildTar([
      { name: "inference.onnx", bytes: onnx },
      { name: "inference.yml", bytes: yml },
    ]);
  }

  const blob = new Blob([bytes]);
  await cachePut(key, blob);
  return URL.createObjectURL(blob);
}

let ocrPromise;

export function loadOcr(onProgress) {
  if (!ocrPromise) {
    ocrPromise = (async () => {
      onProgress?.({ stage: "ocr", message: "Downloading the reading model…", progress: 0.05 });
      const [detUrl, recUrl] = await Promise.all([
        loadModelTar(DET_MODEL, (loaded, total) => {
          onProgress?.({
            stage: "ocr",
            message: "Downloading the reading model…",
            progress: 0.05 + 0.25 * (loaded / Math.max(total, 1)),
          });
        }),
        loadModelTar(REC_MODEL, (loaded, total) => {
          onProgress?.({
            stage: "ocr",
            message: "Downloading the reading model…",
            progress: 0.3 + 0.25 * (loaded / Math.max(total, 1)),
          });
        }),
      ]);
      onProgress?.({ stage: "ocr", message: "Starting the reading model…", progress: 0.58 });
      const ocr = await PaddleOCR.create({
        lang: "chinese_cht",
        ocrVersion: "PP-OCRv6",
        textDetectionModelName: DET_MODEL,
        textDetectionModelAsset: { url: detUrl },
        textRecognitionModelName: REC_MODEL,
        textRecognitionModelAsset: { url: recUrl },
        worker: true,
        ortOptions: {
          backend: "wasm",
          simd: true,
          wasmPaths: "/ort/",
        },
      });
      onProgress?.({ stage: "ocr", message: "Reading model is ready.", progress: 0.62 });
      return ocr;
    })().catch((err) => {
      ocrPromise = null;
      throw err;
    });
  }
  return ocrPromise;
}

export async function readImage(image) {
  const ocr = await loadOcr();
  const [result] = await ocr.predict(image, {
    textDetLimitSideLen: 960,
    textDetBoxThresh: 0.45,
    textRecScoreThresh: 0.45,
  });
  const items = (result?.items || [])
    .filter((item) => item.text && item.score >= 0.45)
    .sort((a, b) => {
      const ay = a.poly?.[0]?.[1] ?? 0;
      const by = b.poly?.[0]?.[1] ?? 0;
      if (Math.abs(ay - by) > 18) return ay - by;
      return (a.poly?.[0]?.[0] ?? 0) - (b.poly?.[0]?.[0] ?? 0);
    });
  const text = items.map((item) => item.text).join("");
  const score =
    items.reduce((sum, item) => sum + (item.score || 0), 0) / Math.max(items.length, 1);
  return { text, score, items };
}
