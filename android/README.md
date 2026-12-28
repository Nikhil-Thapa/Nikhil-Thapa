# Cantonese helper — Android

Android Studio project that installs the Cantonese homework helper on a phone or emulator.

## Install with Android Studio

1. In the project folder, run `npm install` and `npm run build` once, or let Android Studio build the web app if Node.js is installed.
2. Open the `android` folder in Android Studio.
3. Connect a phone with USB debugging, or start an emulator.
4. Run the app.
5. Allow the camera when asked.

The first launch downloads the reading models, about 31 MB. After that, reading stays on the phone.

## Debug APK

From this folder:

```
./gradlew assembleDebug
```

The debug APK is written to `app/build/outputs/apk/debug/app-debug.apk`.
