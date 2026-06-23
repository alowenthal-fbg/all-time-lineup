# All-Time Lineup

Functional prototype of **Concept 3 — All-Time Lineup** from the [New Collect FTP Game Concepts](https://betfanatics.atlassian.net/wiki/spaces/FAN/pages/3169222921) brief.

## What it is
A persistent personalization game (not a daily puzzle). User picks one real autographed card per basketball position (PG / SG / SF / PF / C) from live Fanatics Collect inventory, names their lineup, and saves. Each saved card becomes a Notify Me entry — the lineup is a watchlist disguised as a fantasy roster.

This sits alongside [Mystery Signature](https://github.com/alowenthal-fbg/mystery-signature) and [Card Detective](https://github.com/alowenthal-fbg/card-detective) as the third in the FanApp x Collect FTP prototype series.

## Live demo
👉 **https://alowenthal-fbg.github.io/all-time-lineup/**

## Run locally
```
pip install -r requirements.txt
python app.py
# open http://localhost:5052
```

## Architecture
Two builds in one repo:
- `app.py` + `templates/` + `static/` — Flask version for local dev (port 5052).
- `docs/` — fully static port for GitHub Pages. Lineup state lives in `localStorage`.

### Card sourcing pipeline
- `scripts/scrape_cards.py` hits Fanatics Collect's public Algolia search index and pulls auto card listings.
- `data/cards.json` is hand-curated to 15 cards (3 per position) covering iconic GOATs (Jordan, Kobe, LeBron, Kareem), modern stars (Curry, Giannis, Wemby, Ant Edwards), and one wildcard per slot.
- The static port copies card images into `docs/cards/` and the dataset into `docs/cards.json`.

## Notes & caveats
- Backend is intentionally thin; saved lineups never leave the device. In production this would persist server-side and trigger real Notify Me push events.
- Listing URLs in `cards.json` are search-style links into the Weekly Auctions surface; production would deep-link to the canonical listing.
- Inventory is a frozen snapshot. A live build would refresh weekly to keep the picker grid stocked with available auctions.
