# Which card for this purchase?

Hong Kong phone web app. Ranking uses the reviewed card snapshot checked on 20 December 2026. Sample wallet cards stay in place.

## Open on a phone

1. Serve this folder over HTTP, for example `python3 -m http.server 4173 --bind 0.0.0.0`.
2. Open the served URL in the phone browser.
3. Use Home, location or the store list, purchase, ranking, and Wallet.
4. Add to the home screen:
   - iPhone Safari: Share → Add to Home Screen
   - Android Chrome: menu → Install app or Add to Home screen

GPS needs the phone browser to allow location. If location is denied or no sample store is within 150 m, Home shows the common Hong Kong store list. HTTPS is required for location and install on a real phone, except on localhost.

## Tests

```
node rank.test.js
node locate.test.js
node plain.test.js
```
