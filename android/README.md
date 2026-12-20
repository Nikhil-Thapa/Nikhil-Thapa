# Which card — Android

Android Studio project that shows the Hong Kong card app. Ranking uses the reviewed snapshot checked on 20 December 2026. Sample wallet cards stay in place.

## Install with Android Studio

1. Open the `android` folder in Android Studio.
2. Connect a phone with USB debugging, or start an emulator.
3. Run the app.

On first launch the app asks for location so it can match a nearby sample store. If location is denied, Home shows the common Hong Kong store list.

## Debug APK

From this folder:

```
./gradlew assembleDebug
```

The debug APK is written to `app/build/outputs/apk/debug/app-debug.apk`.
