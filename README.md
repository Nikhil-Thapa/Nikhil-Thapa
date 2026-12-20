# Which card for this purchase?

Hong Kong card app. Ranking uses the reviewed card snapshot checked on 20 December 2026. Sample wallet cards stay in place.

## Install on a phone with Android Studio

1. Open the `android` folder in Android Studio.
2. Connect a phone with USB debugging, or start an emulator.
3. Run the app.

The Android app asks for location so it can match a nearby sample store. If location is denied or no sample store is within 150 m, Home shows the common Hong Kong store list.

A debug build from `android/` is `./gradlew assembleDebug`. The APK is `android/app/build/outputs/apk/debug/app-debug.apk`.

## Open the web files in a browser

1. Serve this folder over HTTP, for example `python3 -m http.server 4173 --bind 0.0.0.0`.
2. Open the served URL in the phone browser.
3. Use Home, location or the store list, purchase, ranking, and Wallet.

GPS needs the phone browser to allow location. HTTPS is required for location on a real phone, except on localhost.

## Tests

```
node rank.test.js
node locate.test.js
node plain.test.js
```
