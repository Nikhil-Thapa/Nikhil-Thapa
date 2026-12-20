# Best Bonus — Hong Kong card prototype

Clickable phone-sized UI prototype. No login, no backend, no live bank offers.

Sample wallet cards and bonus rates are hardcoded for flow only. They are not live offers.

## Open locally

From this folder:

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Then open [http://127.0.0.1:8000](http://127.0.0.1:8000) and use a phone-sized viewport (about 390×844).

## Flow

1. Home: search or pick a merchant
2. Purchase: in store vs online, category, optional amount
3. Result: wallet cards ranked by sample bonus
4. Wallet: add or remove cards
5. Card detail: sample categories and cap note
