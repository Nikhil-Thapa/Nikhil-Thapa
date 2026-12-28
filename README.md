# Cantonese Homework Helper

A mobile-first page for a parent helping a K1 or K2 child with Cantonese homework. Open the camera, point it at the page, and the helper shows the Chinese characters, a short English meaning the parent can read aloud, and a simple example sentence.

No account is needed.

## Use

```bash
npm install
npm run dev
```

Then open the local address on a phone or tablet. The camera needs HTTPS or localhost.

## First download

The first visit downloads:

- PaddleOCR PP-OCRv6 small Traditional Chinese reading models (about 31 MB)
- A Chinese-to-English translation model (about 114 MB for Opus-MT, unless the browser already has an on-device translator)

After those files are cached, reading and translation run on the device. The Cantonese dictionary is served with the app.

## Limits

The reading model is strong on printed Traditional Chinese, and weaker on messy handwriting, glare, and tiny text. The translator is trained mainly on written Chinese, so Cantonese sentences are explained with a Cantonese dictionary first and a written-Chinese translator second.
