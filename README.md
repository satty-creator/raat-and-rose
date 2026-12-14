# Raat & Rose

A small e-commerce storefront for a mulberry-silk pillowcase brand, with a lightweight backend and basic metrics. No build step, one runtime dependency (Express).

## Run

```bash
npm install
npm start      # http://localhost:3000
```

## Pages

- `/` — homepage (live moon phase, hour-by-hour ritual, newsletter)
- `/product` — product page (variant / colour / quantity / gift note / add to basket)
- `/story` — brand story
- `/metrics` — live metrics dashboard

## Backend (`server.js`)

- `POST /api/track` — records a metrics event (`pageview`, `add_to_basket`, `cta_click`, `subscribe`)
- `POST /api/subscribe` — newsletter signup (validates email, de-dupes)
- `GET /api/metrics` — aggregated stats for the dashboard

Storage is append-only NDJSON under `data/` (git-ignored, created on first run). Each visitor gets a first-party `rr_vid` cookie (a random UUID, no personal data) so unique visitors can be counted.

Design recreated from the reference canvas: fonts Fraunces + DM Sans, dusty-rose / plum / night-purple palette.

Photography is free-licensed stock from [Pexels](https://www.pexels.com/license/) (free for commercial use, no attribution required), hot-linked from the Pexels CDN. Swap any `images.pexels.com` URL for your own product photos when you have them.
