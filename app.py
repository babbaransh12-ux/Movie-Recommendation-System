"""
Movie Recommendation System — Flask Backend
Loads pre-trained similarity model and serves recommendations via REST API.
"""

import pickle
import random
import time

import numpy as np
import pandas as pd
import requests
from flask import Flask, jsonify, render_template, request

# ──────────────────────────────────────────────
# App Configuration
# ──────────────────────────────────────────────
app = Flask(__name__)

TMDB_API_KEY = "8265bd1679663a7ea12ac168da84d2e8"  # Public demo key
TMDB_POSTER_BASE = "https://image.tmdb.org/t/p/w500"
TMDB_BACKDROP_BASE = "https://image.tmdb.org/t/p/w780"

# In-memory cache for TMDB responses to avoid repeated API calls
tmdb_cache = {}

# ──────────────────────────────────────────────
# Load ML Model (once at startup)
# ──────────────────────────────────────────────
print("[*] Loading movie data...")
movies_dict = pickle.load(open("movie_dict.pkl", "rb"))
movies_df = pd.DataFrame(movies_dict)

print("[*] Loading similarity matrix...")
similarity = pickle.load(open("similarity.pkl", "rb"))
print(f"[OK] Loaded {len(movies_df)} movies | Similarity matrix: {similarity.shape}")


# ──────────────────────────────────────────────
# Helper Functions
# ──────────────────────────────────────────────
EMPTY_DETAILS = {
    "poster": None,
    "backdrop": None,
    "overview": "",
    "rating": 0,
    "vote_count": 0,
    "release_date": "",
    "genres": [],
    "runtime": 0,
}


def fetch_tmdb_details(movie_id, retries=2):
    """Fetch poster URL, overview, rating, and genres from TMDB API.
    Uses an in-memory cache and retries with backoff on rate-limit (429).
    """
    # Return cached result if available
    if movie_id in tmdb_cache:
        return tmdb_cache[movie_id]

    url = f"https://api.themoviedb.org/3/movie/{movie_id}?api_key={TMDB_API_KEY}&language=en-US"

    for attempt in range(retries + 1):
        try:
            response = requests.get(url, timeout=8)

            if response.status_code == 200:
                data = response.json()
                poster = (TMDB_POSTER_BASE + data["poster_path"]) if data.get("poster_path") else None
                backdrop = (TMDB_BACKDROP_BASE + data["backdrop_path"]) if data.get("backdrop_path") else None
                genres = [g["name"] for g in data.get("genres", [])]
                result = {
                    "poster": poster,
                    "backdrop": backdrop,
                    "overview": data.get("overview", ""),
                    "rating": data.get("vote_average", 0),
                    "vote_count": data.get("vote_count", 0),
                    "release_date": data.get("release_date", ""),
                    "genres": genres,
                    "runtime": data.get("runtime", 0),
                }
                tmdb_cache[movie_id] = result
                return result

            if response.status_code == 429:  # Rate limited
                wait = float(response.headers.get("Retry-After", 1))
                time.sleep(min(wait, 3))
                continue

        except Exception:
            if attempt < retries:
                time.sleep(0.5)
                continue

    tmdb_cache[movie_id] = EMPTY_DETAILS
    return EMPTY_DETAILS


def get_recommendations(movie_title, num=8):
    """Return top-N recommended movies based on cosine similarity."""
    try:
        idx = movies_df[movies_df["title"] == movie_title].index[0]
    except IndexError:
        return []

    distances = similarity[idx]
    # Get top N+1 (exclude self), sorted by descending similarity
    movie_list = sorted(list(enumerate(distances)), reverse=True, key=lambda x: x[1])[1 : num + 1]

    recommendations = []
    for i, score in movie_list:
        movie_id = int(movies_df.iloc[i]["movie_id"])
        title = movies_df.iloc[i]["title"]
        details = fetch_tmdb_details(movie_id)
        recommendations.append(
            {
                "movie_id": movie_id,
                "title": title,
                "similarity": round(float(score), 4),
                **details,
            }
        )
        time.sleep(0.15)  # Throttle to avoid TMDB rate limits
    return recommendations


# ──────────────────────────────────────────────
# Routes
# ──────────────────────────────────────────────
@app.route("/")
def index():
    """Serve the main dashboard."""
    return render_template("index.html")


@app.route("/api/movies")
def api_movies():
    """Return all movie titles for autocomplete."""
    titles = movies_df["title"].tolist()
    return jsonify({"movies": sorted(titles)})


@app.route("/api/recommend")
def api_recommend():
    """Return recommendations for a given movie."""
    movie = request.args.get("movie", "").strip()
    if not movie:
        return jsonify({"error": "Please provide a movie title"}), 400

    # Check if movie exists
    if movie not in movies_df["title"].values:
        return jsonify({"error": f"Movie '{movie}' not found"}), 404

    results = get_recommendations(movie, num=8)
    return jsonify({"movie": movie, "recommendations": results})


@app.route("/api/trending")
def api_trending():
    """Return a set of popular/curated movies for the landing page."""
    # Pick well-known movies that are likely in the dataset
    popular_titles = [
        "Avatar", "The Dark Knight", "Inception", "Interstellar",
        "The Avengers", "Titanic", "Jurassic Park", "The Matrix",
        "Forrest Gump", "Gladiator", "The Lion King", "Toy Story",
        "Fight Club", "Pulp Fiction", "The Godfather",
        "The Shawshank Redemption",
    ]

    trending = []
    for title in popular_titles:
        match = movies_df[movies_df["title"] == title]
        if not match.empty:
            movie_id = int(match.iloc[0]["movie_id"])
            details = fetch_tmdb_details(movie_id)
            trending.append({"movie_id": movie_id, "title": title, **details})
            time.sleep(0.15)  # Throttle to avoid TMDB rate limits

    # Shuffle for variety each load
    random.shuffle(trending)
    return jsonify({"trending": trending[:12]})


@app.route("/api/movie/<int:movie_id>")
def api_movie_detail(movie_id):
    """Return detailed info for a single movie."""
    match = movies_df[movies_df["movie_id"] == movie_id]
    if match.empty:
        return jsonify({"error": "Movie not found"}), 404

    title = match.iloc[0]["title"]
    details = fetch_tmdb_details(movie_id)
    return jsonify({"movie_id": movie_id, "title": title, **details})


# ──────────────────────────────────────────────
# Entry Point
# ──────────────────────────────────────────────
if __name__ == "__main__":
    app.run(debug=True, port=5000)
