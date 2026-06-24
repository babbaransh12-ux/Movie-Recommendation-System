/**
 * CineMatch — Interactive DOM Logic
 * Live search, recommendations, particle background, tilt effects, toast notifications
 */

// ═══════════════════════════════════════════
// State
// ═══════════════════════════════════════════
let allMovies = [];
let activeAutocompleteIndex = -1;
let currentModalMovie = null;

// ═══════════════════════════════════════════
// DOM References
// ═══════════════════════════════════════════
const searchInput = document.getElementById("search-input");
const searchBtn = document.getElementById("search-btn");
const autocompleteList = document.getElementById("autocomplete-list");
const recommendationsSection = document.getElementById("recommendations-section");
const recommendationsGrid = document.getElementById("recommendations-grid");
const recMovieTitle = document.getElementById("rec-movie-title");
const trendingGrid = document.getElementById("trending-grid");
const modalOverlay = document.getElementById("modal-overlay");
const modalClose = document.getElementById("modal-close");
const modalPoster = document.getElementById("modal-poster");
const modalBackdrop = document.getElementById("modal-backdrop");
const modalTitle = document.getElementById("modal-title");
const modalMeta = document.getElementById("modal-meta");
const modalGenres = document.getElementById("modal-genres");
const modalOverview = document.getElementById("modal-overview");
const modalRecommendBtn = document.getElementById("modal-recommend-btn");
const toastContainer = document.getElementById("toast-container");
const navbar = document.getElementById("navbar");
const particleCanvas = document.getElementById("particle-canvas");

// ═══════════════════════════════════════════
// Initialization
// ═══════════════════════════════════════════
document.addEventListener("DOMContentLoaded", () => {
    initParticles();
    initRevealAnimations();
    initNavbarScroll();
    fetchMovies();
    fetchTrending();
    bindEvents();
});

// ═══════════════════════════════════════════
// Particle Background
// ═══════════════════════════════════════════
function initParticles() {
    const ctx = particleCanvas.getContext("2d");
    let particles = [];
    const PARTICLE_COUNT = 60;

    function resize() {
        particleCanvas.width = window.innerWidth;
        particleCanvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener("resize", resize);

    class Particle {
        constructor() {
            this.reset();
        }
        reset() {
            this.x = Math.random() * particleCanvas.width;
            this.y = Math.random() * particleCanvas.height;
            this.size = Math.random() * 2 + 0.5;
            this.speedX = (Math.random() - 0.5) * 0.3;
            this.speedY = (Math.random() - 0.5) * 0.3;
            this.opacity = Math.random() * 0.5 + 0.1;
            this.hue = 260 + Math.random() * 40; // purple range
        }
        update() {
            this.x += this.speedX;
            this.y += this.speedY;
            if (this.x < 0 || this.x > particleCanvas.width) this.speedX *= -1;
            if (this.y < 0 || this.y > particleCanvas.height) this.speedY *= -1;
        }
        draw() {
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            ctx.fillStyle = `hsla(${this.hue}, 80%, 70%, ${this.opacity})`;
            ctx.fill();
        }
    }

    for (let i = 0; i < PARTICLE_COUNT; i++) {
        particles.push(new Particle());
    }

    function animate() {
        ctx.clearRect(0, 0, particleCanvas.width, particleCanvas.height);

        // Draw connections
        for (let i = 0; i < particles.length; i++) {
            for (let j = i + 1; j < particles.length; j++) {
                const dx = particles[i].x - particles[j].x;
                const dy = particles[i].y - particles[j].y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist < 150) {
                    ctx.beginPath();
                    ctx.strokeStyle = `rgba(168, 85, 247, ${0.06 * (1 - dist / 150)})`;
                    ctx.lineWidth = 0.5;
                    ctx.moveTo(particles[i].x, particles[i].y);
                    ctx.lineTo(particles[j].x, particles[j].y);
                    ctx.stroke();
                }
            }
        }

        particles.forEach((p) => {
            p.update();
            p.draw();
        });

        requestAnimationFrame(animate);
    }
    animate();
}

// ═══════════════════════════════════════════
// Reveal on Scroll (Intersection Observer)
// ═══════════════════════════════════════════
function initRevealAnimations() {
    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add("visible");
                }
            });
        },
        { threshold: 0.15 }
    );

    document.querySelectorAll(".reveal-up").forEach((el) => observer.observe(el));
}

// ═══════════════════════════════════════════
// Navbar Scroll Effect
// ═══════════════════════════════════════════
function initNavbarScroll() {
    window.addEventListener("scroll", () => {
        if (window.scrollY > 60) {
            navbar.classList.add("scrolled");
        } else {
            navbar.classList.remove("scrolled");
        }
    });
}

// ═══════════════════════════════════════════
// Fetch All Movie Titles (for autocomplete)
// ═══════════════════════════════════════════
async function fetchMovies() {
    try {
        const res = await fetch("/api/movies");
        const data = await res.json();
        allMovies = data.movies || [];
    } catch (err) {
        console.error("Failed to load movies:", err);
    }
}

// ═══════════════════════════════════════════
// Fetch Trending Movies
// ═══════════════════════════════════════════
async function fetchTrending() {
    // Show skeletons
    trendingGrid.innerHTML = createSkeletons(8);

    try {
        const res = await fetch("/api/trending");
        const data = await res.json();
        renderMovieCards(trendingGrid, data.trending || [], false);
    } catch (err) {
        console.error("Failed to load trending:", err);
        trendingGrid.innerHTML = '<p style="text-align:center;color:var(--text-muted);grid-column:1/-1;">Failed to load trending movies.</p>';
    }
}

// ═══════════════════════════════════════════
// Fetch Recommendations
// ═══════════════════════════════════════════
async function fetchRecommendations(movieTitle) {
    // Show section with skeletons
    recommendationsSection.style.display = "block";
    recMovieTitle.textContent = movieTitle;
    recommendationsGrid.innerHTML = createSkeletons(8);

    // Smooth scroll to section
    recommendationsSection.scrollIntoView({ behavior: "smooth", block: "start" });

    try {
        const res = await fetch(`/api/recommend?movie=${encodeURIComponent(movieTitle)}`);
        const data = await res.json();

        if (data.error) {
            showToast(data.error, "error");
            recommendationsSection.style.display = "none";
            return;
        }

        renderMovieCards(recommendationsGrid, data.recommendations || [], true);
        showToast(`Found ${data.recommendations.length} recommendations!`, "success");
    } catch (err) {
        showToast("Failed to get recommendations. Please try again.", "error");
        recommendationsSection.style.display = "none";
    }
}

// ═══════════════════════════════════════════
// Render Movie Cards
// ═══════════════════════════════════════════
function renderMovieCards(container, movies, showSimilarity) {
    container.innerHTML = "";

    movies.forEach((movie, index) => {
        const card = document.createElement("div");
        card.className = "movie-card";
        card.style.animation = `cardFadeIn 0.5s ease ${index * 0.08}s both`;

        const FALLBACK_POSTER = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="500" height="750" viewBox="0 0 500 750"><rect fill="%23161535" width="500" height="750"/><text x="250" y="360" text-anchor="middle" fill="%237c3aed" font-family="sans-serif" font-size="28" opacity="0.7">No Poster</text><text x="250" y="400" text-anchor="middle" fill="%23555" font-family="sans-serif" font-size="16">🎬</text></svg>')}`;
        const posterUrl = movie.poster || FALLBACK_POSTER;
        const year = movie.release_date ? movie.release_date.split("-")[0] : "N/A";
        const rating = movie.rating ? movie.rating.toFixed(1) : "\u2014";
        const genres = (movie.genres || []).slice(0, 3);
        const overview = movie.overview || "No overview available.";
        const similarity = movie.similarity ? Math.round(movie.similarity * 100) : null;

        card.innerHTML = `
            ${showSimilarity && similarity ? `<div class="similarity-badge">${similarity}% Match</div>` : ""}
            <div class="movie-card-poster">
                <img src="${posterUrl}" alt="${movie.title}" loading="lazy" onerror="this.onerror=null;this.src='${FALLBACK_POSTER}';" />
                <div class="movie-card-overlay">
                    <div class="overlay-content">
                        <div class="overlay-genres">
                            ${genres.map((g) => `<span class="genre-tag">${g}</span>`).join("")}
                        </div>
                        <p class="overlay-overview">${overview}</p>
                    </div>
                </div>
            </div>
            <div class="movie-card-info">
                <h3 class="movie-card-title" title="${movie.title}">${movie.title}</h3>
                <div class="movie-card-meta">
                    <div class="movie-rating">
                        <svg viewBox="0 0 24 24"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>
                        <span>${rating}</span>
                    </div>
                    <span class="movie-year">${year}</span>
                </div>
            </div>
        `;

        // Card click → open modal
        card.addEventListener("click", () => openModal(movie));

        // 3D tilt effect
        card.addEventListener("mousemove", (e) => {
            const rect = card.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            const centerX = rect.width / 2;
            const centerY = rect.height / 2;
            const rotateX = ((y - centerY) / centerY) * -5;
            const rotateY = ((x - centerX) / centerX) * 5;
            card.style.transform = `translateY(-8px) perspective(800px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
        });

        card.addEventListener("mouseleave", () => {
            card.style.transform = "translateY(0)";
        });

        container.appendChild(card);
    });
}

// ═══════════════════════════════════════════
// Skeleton Loaders
// ═══════════════════════════════════════════
function createSkeletons(count) {
    let html = "";
    for (let i = 0; i < count; i++) {
        html += `
            <div class="skeleton-card" style="animation: cardFadeIn 0.5s ease ${i * 0.08}s both;">
                <div class="skeleton-poster"></div>
                <div class="skeleton-info">
                    <div class="skeleton-line"></div>
                    <div class="skeleton-line short"></div>
                </div>
            </div>
        `;
    }
    return html;
}

// ═══════════════════════════════════════════
// Autocomplete
// ═══════════════════════════════════════════
function showAutocomplete(query) {
    if (!query.trim()) {
        hideAutocomplete();
        return;
    }

    const q = query.toLowerCase();
    const filtered = allMovies
        .filter((m) => m.toLowerCase().includes(q))
        .slice(0, 10);

    if (filtered.length === 0) {
        hideAutocomplete();
        return;
    }

    autocompleteList.innerHTML = "";
    filtered.forEach((title, i) => {
        const li = document.createElement("li");
        li.className = "autocomplete-item";
        if (i === activeAutocompleteIndex) li.classList.add("active");

        // Highlight matching text
        const idx = title.toLowerCase().indexOf(q);
        if (idx >= 0) {
            li.innerHTML =
                escapeHtml(title.substring(0, idx)) +
                "<mark>" + escapeHtml(title.substring(idx, idx + q.length)) + "</mark>" +
                escapeHtml(title.substring(idx + q.length));
        } else {
            li.textContent = title;
        }

        li.addEventListener("click", () => {
            searchInput.value = title;
            hideAutocomplete();
            fetchRecommendations(title);
        });

        autocompleteList.appendChild(li);
    });

    autocompleteList.classList.add("active");
}

function hideAutocomplete() {
    autocompleteList.classList.remove("active");
    activeAutocompleteIndex = -1;
}

function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
}

// ═══════════════════════════════════════════
// Modal
// ═══════════════════════════════════════════
function openModal(movie) {
    currentModalMovie = movie;

    const FALLBACK = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="500" height="750" viewBox="0 0 500 750"><rect fill="%23161535" width="500" height="750"/><text x="250" y="360" text-anchor="middle" fill="%237c3aed" font-family="sans-serif" font-size="28" opacity="0.7">No Poster</text></svg>')}`;
    const posterUrl = movie.poster || FALLBACK;
    const backdropUrl = movie.backdrop || "";
    const year = movie.release_date ? movie.release_date.split("-")[0] : "N/A";
    const rating = movie.rating ? movie.rating.toFixed(1) : "—";
    const runtime = movie.runtime ? `${movie.runtime} min` : "";
    const genres = movie.genres || [];

    modalPoster.src = posterUrl;
    modalPoster.alt = movie.title;
    modalTitle.textContent = movie.title;
    modalOverview.textContent = movie.overview || "No overview available.";

    if (backdropUrl) {
        modalBackdrop.style.backgroundImage = `url(${backdropUrl})`;
    } else {
        modalBackdrop.style.backgroundImage = "none";
        modalBackdrop.style.background = "linear-gradient(135deg, var(--bg-secondary), var(--bg-tertiary))";
    }

    // Meta
    let metaHtml = `<span class="meta-rating">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="#fbbf24"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>
        ${rating}
    </span>`;
    if (year !== "N/A") metaHtml += `<span>📅 ${year}</span>`;
    if (runtime) metaHtml += `<span>⏱️ ${runtime}</span>`;
    if (movie.vote_count) metaHtml += `<span>${movie.vote_count.toLocaleString()} votes</span>`;
    modalMeta.innerHTML = metaHtml;

    // Genres
    modalGenres.innerHTML = genres
        .map((g) => `<span class="modal-genre-tag">${g}</span>`)
        .join("");

    modalOverlay.classList.add("active");
    document.body.style.overflow = "hidden";
}

function closeModal() {
    modalOverlay.classList.remove("active");
    document.body.style.overflow = "";
    currentModalMovie = null;
}

// ═══════════════════════════════════════════
// Toast Notifications
// ═══════════════════════════════════════════
function showToast(message, type = "info") {
    const toast = document.createElement("div");
    toast.className = `toast ${type}`;

    const icons = { error: "❌", success: "✅", info: "ℹ️" };
    toast.innerHTML = `<span>${icons[type] || "ℹ️"}</span><span>${message}</span>`;

    toastContainer.appendChild(toast);

    setTimeout(() => {
        toast.classList.add("toast-exit");
        toast.addEventListener("animationend", () => toast.remove());
    }, 3500);
}

// ═══════════════════════════════════════════
// Event Bindings
// ═══════════════════════════════════════════
function bindEvents() {
    // Search input — debounced autocomplete
    let debounceTimer;
    searchInput.addEventListener("input", () => {
        clearTimeout(debounceTimer);
        activeAutocompleteIndex = -1;
        debounceTimer = setTimeout(() => {
            showAutocomplete(searchInput.value);
        }, 200);
    });

    // Keyboard navigation for autocomplete
    searchInput.addEventListener("keydown", (e) => {
        const items = autocompleteList.querySelectorAll(".autocomplete-item");
        if (!items.length) return;

        if (e.key === "ArrowDown") {
            e.preventDefault();
            activeAutocompleteIndex = Math.min(activeAutocompleteIndex + 1, items.length - 1);
            updateAutocompleteHighlight(items);
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            activeAutocompleteIndex = Math.max(activeAutocompleteIndex - 1, 0);
            updateAutocompleteHighlight(items);
        } else if (e.key === "Enter") {
            e.preventDefault();
            if (activeAutocompleteIndex >= 0 && items[activeAutocompleteIndex]) {
                items[activeAutocompleteIndex].click();
            } else if (searchInput.value.trim()) {
                hideAutocomplete();
                // Try exact match or closest match
                const exact = allMovies.find(
                    (m) => m.toLowerCase() === searchInput.value.trim().toLowerCase()
                );
                if (exact) {
                    searchInput.value = exact;
                    fetchRecommendations(exact);
                } else {
                    const partial = allMovies.find((m) =>
                        m.toLowerCase().includes(searchInput.value.trim().toLowerCase())
                    );
                    if (partial) {
                        searchInput.value = partial;
                        fetchRecommendations(partial);
                    } else {
                        showToast("Movie not found. Try a different search.", "error");
                    }
                }
            }
        } else if (e.key === "Escape") {
            hideAutocomplete();
        }
    });

    // Search button click
    searchBtn.addEventListener("click", () => {
        const val = searchInput.value.trim();
        if (!val) {
            showToast("Please enter a movie name.", "error");
            return;
        }
        hideAutocomplete();
        const exact = allMovies.find(
            (m) => m.toLowerCase() === val.toLowerCase()
        );
        if (exact) {
            searchInput.value = exact;
            fetchRecommendations(exact);
        } else {
            const partial = allMovies.find((m) =>
                m.toLowerCase().includes(val.toLowerCase())
            );
            if (partial) {
                searchInput.value = partial;
                fetchRecommendations(partial);
            } else {
                showToast("Movie not found. Try a different search.", "error");
            }
        }
    });

    // Close autocomplete on outside click
    document.addEventListener("click", (e) => {
        if (!e.target.closest(".search-wrapper")) {
            hideAutocomplete();
        }
    });

    // Modal close
    modalClose.addEventListener("click", closeModal);
    modalOverlay.addEventListener("click", (e) => {
        if (e.target === modalOverlay) closeModal();
    });
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") closeModal();
    });

    // Modal → get recommendations for this movie
    modalRecommendBtn.addEventListener("click", () => {
        if (currentModalMovie) {
            closeModal();
            searchInput.value = currentModalMovie.title;
            fetchRecommendations(currentModalMovie.title);
        }
    });
}

function updateAutocompleteHighlight(items) {
    items.forEach((item, i) => {
        item.classList.toggle("active", i === activeAutocompleteIndex);
    });
    // Scroll active item into view
    if (items[activeAutocompleteIndex]) {
        items[activeAutocompleteIndex].scrollIntoView({ block: "nearest" });
    }
}
