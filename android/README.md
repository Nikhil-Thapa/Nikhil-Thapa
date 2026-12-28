# Cantonese helper — Android

Android Studio project that installs the Cantonese homework helper on a phone or emulator. The built helper files are already inside this project, so npm is not needed.

## Install with Android Studio

1. Open the `android` folder in Android Studio.
2. Connect a phone with USB debugging, or start an emulator.
3. Run the app.
4. Allow the camera when asked.

The first launch downloads the reading models, about 31 MB. After that, reading stays on the phone.

## Release APK

From this folder:

```
./gradlew assembleRelease
```

The release APK is signed with the debug key so it can be installed on a phone. It is written to `app/build/outputs/apk/release/app-release.apk`.
