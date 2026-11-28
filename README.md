<<<<<<< HEAD
# Next Song Recommender (Flask + custom frontend)

Lyrics-based song recommender (TF-IDF + cosine similarity) with an interactive UI.

## Run
```bash
pip install -r requirements.txt
python app.py
```
Open http://127.0.0.1:5000

## Structure
- `app.py`             Flask backend: loads the pickles, serves the API and the frontend
- `static/`            Frontend (index.html, style.css, app.js)
- `data/`              df_cleaned.pkl, tfidf_matrix.pkl (and cover_cache.json, created automatically)

## API
| Endpoint | Purpose |
|---|---|
| `GET /api/search?q=` | Autocomplete by song/artist |
| `GET /api/random?n=` | Random songs for the landing page |
| `GET /api/recommend/<id>?n=6&exclude_same_artist=false` | Selected song + top-N similar songs with scores |
| `GET /api/covers?ids=1,2,3` | Album art URLs (iTunes Search API, cached on disk) |

## Notes
- The dataset has no images, so cover art is looked up online by artist + title. It needs internet; if a cover isn't found, a coloured placeholder is shown.
- `cosine_sim.pkl` is not needed: similarity is computed per request from `tfidf_matrix.pkl`, with identical results.
=======
# Next-Song-Recommendation-System
Lyrics-based song recommender using TF-IDF and cosine similarity, with a Flask backend and an interactive web UI that shows album covers.
>>>>>>> a89c22baaafcd1bc69ef4efcc71d1f1343b28807
