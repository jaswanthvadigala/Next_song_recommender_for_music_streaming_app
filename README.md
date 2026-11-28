<!-- ### ADD BANNER IMAGE HERE: a wide image (about 1200x400) saved as screenshots/banner.png, or delete the next 3 lines if you don't have one ### -->
<p align="center">
  <img src="screenshots/banner.png" alt="Next Song Recommender banner" width="100%">
</p>

<h1 align="center">🎵 Next Song Recommender</h1>

<p align="center">
  A content-based music recommender that finds songs with similar lyrics,<br>
  built with TF-IDF, cosine similarity, Flask and a custom interactive frontend.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Python-3.10+-3776AB?logo=python&logoColor=white" alt="Python">
  <img src="https://img.shields.io/badge/Flask-3.x-000000?logo=flask&logoColor=white" alt="Flask">
  <img src="https://img.shields.io/badge/scikit--learn-TF--IDF-F7931E?logo=scikitlearn&logoColor=white" alt="scikit-learn">
  <img src="https://img.shields.io/badge/JavaScript-Vanilla-F7DF1E?logo=javascript&logoColor=black" alt="JavaScript">
  <img src="https://img.shields.io/badge/License-MIT-green" alt="License">
</p>

<!-- ### PASTE YOUR VERCEL LINK HERE: replace https://your-project.vercel.app in BOTH places below with your deployed website link ### -->
<p align="center">
  <a href="https://your-project.vercel.app"><b>🚀 Live Demo</b></a>
  &nbsp;·&nbsp;
  <a href="#getting-started"><b>⚙️ Run Locally</b></a>
  &nbsp;·&nbsp;
  <a href="#api-reference"><b>📡 API</b></a>
</p>

<!-- ### ADD MAIN SCREENSHOT HERE: screenshots/home.png (the page showing the selected song and its recommendations) ### -->
<p align="center">
  <img src="screenshots/home.png" alt="Next Song Recommender screenshot" width="90%">
</p>

---

## 📑 Table of Contents

- [About the Project](#-about-the-project)
- [Live Demo](#-live-demo)
- [Features](#-features)
- [Screenshots](#-screenshots)
- [Tech Stack](#-tech-stack)
- [How It Works](#-how-it-works)
- [Project Structure](#-project-structure)
- [Getting Started](#getting-started)
- [Usage](#-usage)
- [API Reference](#api-reference)
- [Dataset](#-dataset)
- [Limitations](#-limitations)
- [Roadmap](#-roadmap)
- [Contributing](#-contributing)
- [License](#-license)
- [Author](#-author)

---

## 📖 About the Project

Music streaming apps need to answer one question well: **"what should the listener play next?"**

This project answers it using the songs' lyrics. You select a song, and the app finds the songs whose lyrics are most similar, ranked by a similarity score. Every song and every recommendation is shown with its album cover, so exploring feels like using a real music app.

The recommendation model was developed in a Jupyter notebook (TF-IDF vectorization and cosine similarity). It is connected to a **Flask** backend that exposes a JSON API, and a custom **HTML/CSS/JavaScript** frontend that consumes it.

---

## 🚀 Live Demo

<!-- ### PASTE YOUR VERCEL LINK HERE AGAIN (replace the URL in the line below) ### -->
👉 **[https://your-project.vercel.app](https://your-project.vercel.app)**

---

## ✨ Features

- 🎯 **Lyrics-based recommendations** using TF-IDF and cosine similarity
- 📋 **Dropdown with the full dataset**: choose any of the 3,153 songs
- 🔎 **Live search with autocomplete** and keyboard navigation (↑ ↓ Enter Esc)
- 🖼️ **Album cover art** for the selected song and every recommendation
- 📊 **Similarity score** displayed on every recommended song
- 🎛️ **Controls**: choose 6, 9 or 12 recommendations, and optionally hide songs by the same artist
- 🔁 **Explore endlessly**: click any recommendation to get recommendations for it, with a "trail" of visited songs
- 📱 **Responsive design** that works on desktop and mobile
- ⚡ **Fast**: similarity is computed on demand from a sparse matrix, with no large precomputed similarity file

---

## 📸 Screenshots

<!-- ### ADD SCREENSHOT HERE: screenshots/landing.png (landing page with the random songs grid) ### -->
**Landing page**

<img src="screenshots/landing.png" alt="Landing page" width="90%">

<!-- ### ADD SCREENSHOT HERE: screenshots/dropdown.png (the song dropdown opened) ### -->
**Song dropdown (full dataset)**

<img src="screenshots/dropdown.png" alt="Song dropdown" width="90%">

<!-- ### ADD SCREENSHOT HERE: screenshots/search.png (search box with the autocomplete suggestions open) ### -->
**Search with autocomplete**

<img src="screenshots/search.png" alt="Search autocomplete" width="90%">

<!-- ### ADD SCREENSHOT HERE: screenshots/recommendations.png (recommendation cards with covers and similarity bars) ### -->
**Recommendations with cover art and similarity scores**

<img src="screenshots/recommendations.png" alt="Recommendations" width="90%">

<!-- ### ADD SCREENSHOT HERE: screenshots/mobile.png (the website on a phone, optional, delete this block if you don't have it) ### -->
**Mobile view**

<img src="screenshots/mobile.png" alt="Mobile view" width="300">

<!-- ### OPTIONAL: ADD A SCREEN-RECORDING GIF HERE: screenshots/demo.gif (delete these 2 lines if you don't have one) ### -->
**Demo**

<img src="screenshots/demo.gif" alt="Demo" width="90%">

---

## 🛠 Tech Stack

| Layer | Technologies |
|---|---|
| **Machine learning** | scikit-learn (TF-IDF), cosine similarity, pandas, NumPy, SciPy |
| **Backend** | Python 3.10+, Flask |
| **Frontend** | HTML5, CSS3, vanilla JavaScript (fetch API) |
| **Cover art** | iTunes Search API (free, no API key required) |
| **Deployment** | Vercel |

---

## 🧠 How It Works

```
 Song lyrics ──► Cleaning ──► TF-IDF vectors (5,000 features)
                                      │
   User selects a song ──► Cosine similarity vs. all songs ──► Top-N most similar
                                                                      │
                                   Flask JSON API ◄───────────────────┘
                                          │
                              Frontend renders cards + cover art
```

1. **Preprocessing**: lyrics are cleaned and converted into a TF-IDF matrix (3,153 songs × 5,000 features).
2. **Similarity**: when a song is selected, its vector is compared with every other song using cosine similarity. Because sklearn's TF-IDF rows are L2-normalized, this is a simple dot product.
3. **Ranking**: scores are sorted, the selected song is excluded, and the top N results are returned.
4. **Display**: the frontend requests `/api/recommend/<id>` and draws the cards. Cover art is fetched separately and cached on the server.

> **About the score:** the percentage on each card is the exact cosine similarity × 100. The colored bar is scaled up only to make differences visible. The score measures lyric overlap. It is not a probability that the listener will like the song.

---

## 📁 Project Structure

```
next-song-recommender/
├── app.py                      # Flask backend: loads model data, serves the API and frontend
├── requirements.txt            # Python dependencies
├── README.md
├── data/
│   ├── df_cleaned.pkl          # cleaned songs dataframe
│   └── tfidf_matrix.pkl        # TF-IDF matrix
├── static/
│   ├── index.html              # page layout
│   ├── style.css               # styling
│   └── app.js                  # frontend logic (calls the API)
├── screenshots/                # images used in this README
└── Next_song_recommender_for_music_streaming_app.ipynb   # model development notebook
```

---

<a id="getting-started"></a>

## ⚙️ Getting Started

### Prerequisites

- Python **3.10 or newer**
- `pip`
- An internet connection (for album cover art)

### Installation

**1. Clone the repository**

<!-- ### REPLACE <your-username> AND <your-repo> WITH YOUR GITHUB USERNAME AND REPOSITORY NAME ### -->
```bash
git clone https://github.com/<your-username>/<your-repo>.git
cd <your-repo>
```

**2. (Recommended) Create a virtual environment**

```bash
python -m venv venv

# macOS / Linux
source venv/bin/activate

# Windows
venv\Scripts\activate
```

**3. Install dependencies**

```bash
pip install -r requirements.txt
```

**4. Run the app**

```bash
python app.py
```

**5. Open in your browser**

```
http://127.0.0.1:5000
```

---

## 🎮 Usage

1. Open the website.
2. Choose a song from the **dropdown**, or type a song or artist name in the **search box**.
3. The selected song appears with its cover art and lyrics, followed by the **recommended songs** with similarity scores.
4. Click any recommendation to continue exploring.
5. Use **"Hide same artist"** and the **song count** selector to adjust the results.

---

<a id="api-reference"></a>

## 📡 API Reference

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/songs` | All songs `[id, title, artist]`, sorted A–Z (used by the dropdown) |
| `GET` | `/api/search?q=<text>&limit=8` | Autocomplete search by song or artist |
| `GET` | `/api/random?n=12` | Random songs for the landing page |
| `GET` | `/api/recommend/<id>?n=6&exclude_same_artist=false` | Selected song plus its top-N similar songs with scores |
| `GET` | `/api/covers?ids=1,2,3` | Album cover URLs (cached) |
| `GET` | `/api/stats` | Number of songs and artists |

**Example**

```bash
curl "http://127.0.0.1:5000/api/recommend/0?n=3"
```

```json
{
  "song": { "id": 0, "song": "Right Or Wrong", "artist": "Wishbone Ash", "lyrics": "..." },
  "recommendations": [
    { "id": 2065, "song": "Memorabilia", "artist": "Nine Inch Nails", "score": 0.2508 },
    { "id": 2464, "song": "No Authority", "artist": "Face To Face", "score": 0.2241 },
    { "id": 2119, "song": "Right Kind Of Wrong", "artist": "Leann Rimes", "score": 0.2227 }
  ]
}
```

---

## 🗂 Dataset

The model is trained on a Spotify songs dataset with lyrics (`spotify_songs_with_features_20k.csv`). After cleaning, **3,153 songs by 574 artists** are used for recommendations.

<!-- ### ADD A LINK TO THE ORIGINAL DATASET SOURCE HERE (for example the Kaggle page), or delete this line ### -->
Source: *add dataset link here*

---

## ⚠️ Limitations

- Recommendations use **lyrics only**. Genre, mood, tempo and listening history are not considered.
- TF-IDF matches shared vocabulary, so it does not understand meaning, so songs on the same theme with different words may score low.
- Cover art is looked up online by artist and title. If no cover is found, a colored placeholder with the song's initials is shown.

---

## 🗺 Roadmap

- [ ] Combine lyrics with audio features, genre and mood
- [ ] Try semantic embeddings (e.g. sentence transformers) instead of TF-IDF
- [ ] User playlists and listening history
- [ ] Audio preview playback
- [ ] Evaluation metrics for recommendation quality

---

## 🤝 Contributing

Contributions are welcome.

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/your-feature`
3. Commit your changes: `git commit -m "Add your feature"`
4. Push the branch: `git push origin feature/your-feature`
5. Open a Pull Request

---

## 📄 License

Distributed under the MIT License. See `LICENSE` for details.

---

## 👤 Author

<!-- ### REPLACE WITH YOUR NAME AND LINKS (delete any link you don't want) ### -->
**Your Name**

- GitHub: [@your-username](https://github.com/your-username)
- LinkedIn: [your-linkedin](https://www.linkedin.com/in/your-linkedin)
- Email: your.email@example.com

---

<p align="center">
  If you found this project useful, consider giving it a ⭐
</p>
