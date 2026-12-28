# Cantonese Homework Helper

A mobile-first page for a parent helping a K1 or K2 child with Cantonese homework. Open the camera and keep it pointed at the page. The top half stays on the live camera. The bottom half shows the Chinese characters, Cantonese Jyutping, and the English meaning. When a new line is recognized, the phone speaks the Cantonese, then the English meaning. Tap Pause to freeze the current screen and take time with that page. Tap Keep watching to go back to live reading.

No account is needed.

## Use in a browser

```bash
npm install
npm run dev
```

Then open the local address on a phone or tablet. The camera needs HTTPS or localhost.

## Install on a phone with Android Studio

1. Open the `android` folder in Android Studio.
2. Connect a phone with USB debugging, or start an emulator.
3. Run the app.
4. Allow the camera when asked.

The built helper is already inside the Android project, so npm is not needed. The Android app serves that helper inside the app, so the live camera can run on the phone.

## First download

The first visit downloads the PaddleOCR PP-OCRv6 small Traditional Chinese reading models, about 31 MB. After those files are cached, reading runs on the device. The Cantonese dictionary is served with the app.

Speech uses the voices already on the phone. Cantonese speech needs a zh-HK or Cantonese voice.

## Limits

The reading model is strong on printed Traditional Chinese, and weaker on messy handwriting, glare, and tiny text. If the phone has no Cantonese voice, the characters are still shown with Jyutping, and the English meaning can still be spoken.
