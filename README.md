# 🎬 CineMatch — AI Movie Recommendation System

CineMatch is a modern, high-end, full-stack movie recommendation system. It leverages content-based filtering (via cosine similarity on movie metadata) to recommend movies, wrapped in a premium, responsive user interface featuring glassmorphic design principles, smooth micro-interactions, and live autocomplete search.

---

## ✨ Features

- **🧠 Content-Based Recommendation Engine:** Uses a pre-trained cosine similarity matrix to recommend the top 8 most similar movies based on genres, keywords, cast, crew, and overview.
- **🔮 Premium Glassmorphism UI:** Built with custom, sophisticated CSS variables, frosted-glass components, deep purple cinematic color palettes, subtle glowing gradients, and responsive layouts.
- **⚡ Dynamic DOM Interactions:** Live search autocomplete with keyboard navigation, 3D card tilt effects (using CSS/JS), and smooth fade-in animations on scroll.
- **🌐 Real-Time TMDB Integration:** Enriched with live poster art, movie overview metadata, release dates, ratings, and genres fetched via the TMDB API.
- **🛡️ Robust API Throttling & Caching:** Includes smart in-memory caching and request throttling to handle TMDB API rate-limiting elegantly.
- **🔔 Toast Notification System:** Beautiful feedback alerts for API status, errors, or empty recommendations.

---

## 🛠️ Tech Stack

- **Backend:** Flask (Python 3.11), Pandas, NumPy, Requests
- **Machine Learning:** Cosine Similarity, Pickle (Serialised Pandas Dataframe & Matrix)
- **Frontend:** Vanilla HTML5, Premium CSS3 (Glassmorphism & animations), Vanilla JavaScript (Canvas particles, Intersection Observer)
- **Third-Party APIs:** The Movie Database (TMDB) API for live media assets

---

## 📂 Project Structure

```text
Movie-Recommendation-System/
├── app.py                  # Flask Application Backend
├── movie_dict.pkl          # Serialised movie dataset dictionary (2.3 MB)
├── similarity.pkl          # Cosine similarity matrix (185 MB - gitignored)
├── .gitignore              # Git ignore rules for large files & environments
├── README.md               # Project documentation
├── static/
│   ├── css/
│   │   └── style.css       # Custom Glassmorphic CSS Stylesheet
│   ├── js/
│   │   └── app.js          # Autocomplete, particle engine, and UI logic
│   └── images/
│       └── hero-bg.png     # Custom cinematic background image
└── templates/
    └── index.html          # Single Page Application Dashboard Layout
```

---

## 🚀 Getting Started

### 1. Prerequisites
- Python 3.9 or higher installed.
- Pre-trained model pickle files (`movie_dict.pkl` and `similarity.pkl`).

### 2. Clone the Repository
```bash
git clone https://github.com/babbaransh12-ux/Movie-Recommendation-System.git
cd Movie-Recommendation-System
```

### 3. Install Dependencies
Install the required packages using pip:
```bash
pip install flask pandas numpy requests
```

### 4. Add the Pre-Trained ML Files
> [!IMPORTANT]
> The `similarity.pkl` file is approximately **185MB**, which exceeds GitHub's standard file size limit (100MB). Therefore, it has been excluded from the repository via `.gitignore`.
> 
> **You must place your pre-trained `similarity.pkl` and `movie_dict.pkl` files into the root of this project directory before starting the app.**

### 5. Run the Application
Start the Flask development server:
```bash
python app.py
```

Open your browser and navigate to:
```text
http://127.0.0.1:5000
```

---

## ⚙️ How it Works

1. **Model Loading:** On startup, the Flask backend reads the `movie_dict.pkl` dictionary to reconstruct the Pandas DataFrame, and `similarity.pkl` to load the 4809x4809 cosine similarity matrix.
2. **Autocomplete:** As you type, the frontend calls `/api/movies` to feed the live autocomplete search list.
3. **Similarity Recommendation:** When a movie is searched, the engine:
   - Locates its index in the movie database.
   - Retrieves the similarity scores array for that index.
   - Sorts the scores to find the most similar entries.
   - Resolves the movie details (overview, genres, posters) asynchronously from TMDB, throttled at 0.15-second intervals to satisfy API policies.
4. **Responsive Rendering:** The layout responds smoothly across mobile, tablet, and desktop viewports, with falling-back image templates if any poster is missing.
