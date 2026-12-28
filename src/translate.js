let translatorPromise;
let chromeTranslator = null;

function setProgress(onProgress, message, progress) {
  onProgress?.({ stage: "translate", message, progress });
}

function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      setTimeout(() => reject(new Error("translator timeout")), ms);
    }),
  ]);
}

async function loadChromeTranslator(onProgress) {
  if (!("Translator" in self)) return null;
  try {
    const availability = await withTimeout(
      Translator.availability({
        sourceLanguage: "zh-Hant",
        targetLanguage: "en",
      }),
      2500,
    );
    if (availability === "unavailable") return null;
    setProgress(onProgress, "Preparing the phone translator…", 0.7);
    chromeTranslator = await withTimeout(
      Translator.create({
        sourceLanguage: "zh-Hant",
        targetLanguage: "en",
        monitor(monitor) {
          monitor.addEventListener("downloadprogress", (event) => {
            setProgress(
              onProgress,
              "Downloading the phone translator…",
              0.7 + 0.25 * (event.loaded || 0),
            );
          });
        },
      }),
      8000,
    );
    return chromeTranslator;
  } catch {
    chromeTranslator = null;
    return null;
  }
}

async function loadOpus(onProgress) {
  const { pipeline, env } = await import("@huggingface/transformers");
  env.allowLocalModels = false;
  env.useBrowserCache = true;
  setProgress(onProgress, "Downloading the translation model…", 0.68);
  const translator = await pipeline("translation", "Xenova/opus-mt-zh-en", {
    dtype: "q8",
    progress_callback: (event) => {
      if (event.status === "progress" && event.progress) {
        setProgress(
          onProgress,
          "Downloading the translation model…",
          0.68 + 0.28 * (event.progress / 100),
        );
      }
    },
  });
  return translator;
}

export function loadTranslator(onProgress) {
  if (!translatorPromise) {
    translatorPromise = (async () => {
      const chrome = await loadChromeTranslator(onProgress);
      if (chrome) {
        setProgress(onProgress, "Translator is ready.", 1);
        return { kind: "chrome", run: (text) => chrome.translate(text) };
      }
      const opus = await loadOpus(onProgress);
      setProgress(onProgress, "Translator is ready.", 1);
      return {
        kind: "opus",
        run: async (text) => {
          const output = await opus(text, { max_new_tokens: 80 });
          return output?.[0]?.translation_text || "";
        },
      };
    })().catch((err) => {
      translatorPromise = null;
      throw err;
    });
  }
  return translatorPromise;
}

export async function translateChinese(text, onProgress) {
  const translator = await loadTranslator(onProgress);
  const english = (await translator.run(text)).trim();
  return { english, engine: translator.kind };
}
