"""
Next Song Recommender - backend (Flask)

Loads the trained artifacts (df_cleaned.pkl + tfidf_matrix.pkl), exposes a small
JSON API and serves the frontend in /static.

Run:  python app.py   ->  http://127.0.0.1:5000
"""
import json
import os
import threading
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import joblib
import numpy as np
import requests
from flask import Flask, jsonify, request, send_from_directory
from sklearn.feature_extraction.text import TfidfVectorizer

BASE = Path(__file__).parent
DATA = BASE / "data"
COVER_CACHE_FILE = DATA / "cover_cache.json"

app = Flask(__name__, static_folder="static", static_url_path="")


# ----------------------------------------------------------------------------
# Load model artifacts
# ----------------------------------------------------------------------------
def load_artifacts():
    df = joblib.load(DATA / "df_cleaned.pkl").reset_index(drop=True)
    try:
        tfidf = joblib.load(DATA / "tfidf_matrix.pkl")
        if tfidf.shape[0] != len(df):
            raise ValueError("matrix/dataframe size mismatch")
    except Exception as exc:  # fall back: rebuild the same TF-IDF from cleaned_text
        print(f"[warn] could not use tfidf_matrix.pkl ({exc!r}); rebuilding")
        tfidf = TfidfVectorizer(max_features=5000).fit_transform(df["cleaned_text"])
    return df, tfidf.tocsr()


DF, TFIDF = load_artifacts()
DF["artist"] = DF["artist"].astype(str).str.strip()
DF["song"] = DF["song"].astype(str).str.strip()
SEARCH_KEY = (DF["song"] + " " + DF["artist"]).str.lower().tolist()
print(f"[ok] loaded {len(DF)} songs, matrix {TFIDF.shape}")


def similarity_row(idx: int) -> np.ndarray:
    """Cosine similarity of one song against all songs.
    TF-IDF rows from sklearn are L2-normalised, so cosine == dot product.
    Same result as cosine_similarity(tfidf, tfidf)[idx] in the notebook, but no
    3153x3153 matrix needs to be stored."""
    return (TFIDF @ TFIDF[idx].T).toarray().ravel()


def song_dict(i: int, score: float | None = None, with_lyrics: bool = False) -> dict:
    row = DF.iloc[i]
    d = {"id": int(i), "song": row["song"], "artist": row["artist"]}
    if score is not None:
        d["score"] = round(float(score), 4)
    if with_lyrics:
        d["lyrics"] = str(row["text"])
    return d


# ----------------------------------------------------------------------------
# Cover art (iTunes Search API - free, no key). Cached to disk.
# ----------------------------------------------------------------------------
_cover_lock = threading.Lock()
try:
    COVERS: dict = json.loads(COVER_CACHE_FILE.read_text())
except Exception:
    COVERS = {}


def fetch_cover(i: int) -> str | None:
    key = str(i)
    if key in COVERS:
        return COVERS[key]
    row = DF.iloc[i]
    url = None
    try:
        r = requests.get(
            "https://itunes.apple.com/search",
            params={"term": f"{row['artist']} {row['song']}", "entity": "song", "limit": 5},
            timeout=6,
        )
        results = r.json().get("results", [])
        artist_l = row["artist"].lower()
        pick = next((x for x in results if artist_l in x.get("artistName", "").lower()), None)
        pick = pick or (results[0] if results else None)
        if pick and pick.get("artworkUrl100"):
            url = pick["artworkUrl100"].replace("100x100bb", "400x400bb")
    except Exception:
        return None  # network problem: don't cache, try again later
    with _cover_lock:
        COVERS[key] = url  # cache misses too (None) so we don't re-query
        try:
            COVER_CACHE_FILE.write_text(json.dumps(COVERS))
        except OSError:
            pass
    return url


POOL = ThreadPoolExecutor(max_workers=8)


# ----------------------------------------------------------------------------
# API
# ----------------------------------------------------------------------------
@app.get("/")
def index():
    return send_from_directory(app.static_folder, "index.html")


@app.get("/api/stats")
def stats():
    return jsonify(songs=len(DF), artists=int(DF["artist"].nunique()))

@app.get("/api/songs")
def all_songs():
    """Every song in the dataset (for the dropdown), sorted A-Z by title: [[id, song, artist], ...]"""
    order = sorted(range(len(DF)), key=lambda i: (DF.at[i, "song"].lower(), DF.at[i, "artist"].lower()))
    return jsonify([[i, DF.at[i, "song"], DF.at[i, "artist"]] for i in order])

@app.get("/api/search")
def search():
    q = request.args.get("q", "").strip().lower()
    limit = min(int(request.args.get("limit", 12)), 50)
    if not q:
        return jsonify([])
    terms = q.split()
    hits = []
    for i, key in enumerate(SEARCH_KEY):
        if all(t in key for t in terms):
            # rank: title starts with query first, then title contains, then artist
            title = DF.at[i, "song"].lower()
            rank = 0 if title.startswith(q) else 1 if q in title else 2
            hits.append((rank, title, i))
    hits.sort()
    return jsonify([song_dict(i) for _, _, i in hits[:limit]])


@app.get("/api/random")
def random_songs():
    n = min(int(request.args.get("n", 8)), 24)
    idx = np.random.choice(len(DF), size=n, replace=False)
    return jsonify([song_dict(int(i)) for i in idx])


@app.get("/api/song/<int:i>")
def song(i):
    if not 0 <= i < len(DF):
        return jsonify(error="Song not found"), 404
    return jsonify(song_dict(i, with_lyrics=True))


@app.get("/api/recommend/<int:i>")
def recommend(i):
    if not 0 <= i < len(DF):
        return jsonify(error="Song not found"), 404
    top_n = min(int(request.args.get("n", 6)), 20)
    skip_artist = request.args.get("exclude_same_artist", "false").lower() == "true"

    sims = similarity_row(i)
    sims[i] = -1  # never recommend the song itself
    if skip_artist:
        sims[(DF["artist"] == DF.at[i, "artist"]).to_numpy()] = -1
    top = np.argsort(-sims)[:top_n]
    return jsonify(
        song=song_dict(i, with_lyrics=True),
        recommendations=[song_dict(int(j), sims[j]) for j in top],
    )


@app.get("/api/covers")
def covers():
    """Batch cover lookup: /api/covers?ids=1,2,3 -> {"1": url|null, ...}"""
    ids = [int(x) for x in request.args.get("ids", "").split(",") if x.strip().isdigit()]
    ids = [i for i in ids if 0 <= i < len(DF)][:30]
    urls = list(POOL.map(fetch_cover, ids))
    return jsonify({str(i): u for i, u in zip(ids, urls)})


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=int(os.environ.get("PORT", 5000)), debug=False, threaded=True)
