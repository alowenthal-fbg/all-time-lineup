"""All-Time Lineup — fantasy roster from real Fanatics Collect inventory.

Concept ref: https://betfanatics.atlassian.net/wiki/spaces/FAN/pages/3169222921 (Concept 3)

The mechanic: pick one real auto card per basketball position (PG/SG/SF/PF/C)
from live marketplace inventory. The completed lineup saves locally and turns
into a "Notify Me" feed for that user — every saved card becomes a watchlist
entry that hands off to Collect when its price drops, a new listing appears,
or the auction goes live.

Backend is intentionally thin: it serves the cards manifest. Lineup persistence
lives in localStorage so the static GitHub Pages port behaves identically.
"""
from __future__ import annotations

import json
from pathlib import Path

from flask import Flask, jsonify, render_template, send_from_directory

app = Flask(__name__, static_folder="static")

DATA_PATH = Path(__file__).parent / "data" / "cards.json"


def load_cards() -> list[dict]:
    return json.loads(DATA_PATH.read_text())


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/api/cards")
def api_cards():
    return jsonify(load_cards())


@app.route("/static/<path:p>")
def static_file(p):
    return send_from_directory(app.static_folder, p)


@app.route("/cards/<path:p>")
def card_image(p):
    # Serve card images at /cards/<file> so the dev and static (docs/) builds
    # can use the same relative card_path values from cards.json.
    return send_from_directory(Path(app.static_folder) / "cards", p)


if __name__ == "__main__":
    app.run(debug=True, port=5052)
