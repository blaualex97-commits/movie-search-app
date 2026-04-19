const searchInput = document.getElementById("searchInput");
const searchBtn = document.getElementById("searchBtn");
const moviesContainer = document.getElementById("moviesContainer");
const favoritesContainer = document.getElementById("favoritesContainer");
const message = document.getElementById("message");

const movieModal = document.getElementById("movieModal");
const modalBody = document.getElementById("modalBody");
const closeModal = document.getElementById("closeModal");

const apiKey = "4ea8352d";
const tmdbApiKey = "69e3d559e52b96f57da05601727e98e1";

function showMessage(text, type) {
    message.innerText = text;
    message.className = "";

    if (type === "success") {
        message.classList.add("success-message");
    }

    if (type === "error") {
        message.classList.add("error-message");
    }

    message.scrollIntoView({ behavior: "smooth", block: "center" });
}

async function searchMovies() {
    const searchText = searchInput.value.trim();

    if (searchText === "") {
        showMessage("Please enter a movie name.", "error");
        moviesContainer.innerHTML = "";
        return;
    }

    message.className = "";
    message.innerText = "Loading...";
    moviesContainer.innerHTML = "";

    try {
        const response = await fetch(`https://www.omdbapi.com/?apikey=${apiKey}&s=${searchText}`);
        const data = await response.json();

        if (data.Response === "False") {
            showMessage(data.Error, "error");
            return;
        }

        message.innerText = "";
        message.className = "";
        displayMovies(data.Search);

        searchInput.value = "";
        moviesContainer.scrollIntoView({ behavior: "smooth" });
    } catch (error) {
        showMessage("Something went wrong. Please try again.", "error");
    }
}

async function getTrailerUrl(title, year) {
    try {
        const searchResponse = await fetch(
            `https://api.themoviedb.org/3/search/movie?api_key=${tmdbApiKey}&query=${encodeURIComponent(title)}&year=${year}`
        );
        const searchData = await searchResponse.json();

        if (!searchData.results || searchData.results.length === 0) {
            return null;
        }

        const movieId = searchData.results[0].id;

        const videosResponse = await fetch(
            `https://api.themoviedb.org/3/movie/${movieId}/videos?api_key=${tmdbApiKey}`
        );
        const videosData = await videosResponse.json();

        if (!videosData.results || videosData.results.length === 0) {
            return null;
        }

        const trailer = videosData.results.find(video =>
            video.site === "YouTube" &&
            video.type === "Trailer"
        );

        if (!trailer) {
            return null;
        }

        return `https://www.youtube.com/embed/${trailer.key}`;
    } catch (error) {
        return null;
    }
}

async function getMovieDetails(imdbID) {
    try {
        modalBody.innerHTML = "<p>Loading details...</p>";
        movieModal.style.display = "flex";

        const response = await fetch(`https://www.omdbapi.com/?apikey=${apiKey}&i=${imdbID}&plot=full`);
        const data = await response.json();

        if (data.Response === "False") {
            modalBody.innerHTML = "<p>Movie details not found.</p>";
            return;
        }

        const poster = data.Poster !== "N/A"
            ? data.Poster
            : "https://via.placeholder.com/300x450?text=No+Image";

        const trailerUrl = await getTrailerUrl(data.Title, data.Year);

        modalBody.innerHTML = `
            <div class="modal-body">
                <img src="${poster}" alt="${data.Title}">
                <div class="modal-info">
                    <h2>${data.Title}</h2>

                    <div class="details-badges">
                        <span>${data.Year}</span>
                        <span>${data.Runtime}</span>
                        <span>IMDb: ${data.imdbRating}</span>
                    </div>

                    <p><strong>Genre:</strong> ${data.Genre}</p>
                    <p><strong>Plot:</strong> ${data.Plot}</p>

                    <div class="trailer">
                        <h3>Trailer</h3>
                        ${
                            trailerUrl
                    ? `<iframe
                           src="${trailerUrl}?origin=${encodeURIComponent(window.location.origin)}"
                           title="${data.Title} Trailer"
                           frameborder="0"
                           allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                           allowfullscreen>
                        </iframe>`
                                : `<p class="empty-state">Trailer not available.</p>`
                        }
                    </div>
                </div>
            </div>
        `;
    } catch (error) {
        modalBody.innerHTML = "<p>Something went wrong while loading details.</p>";
    }
}

function displayMovies(movies) {
    moviesContainer.innerHTML = "";

    movies.forEach(movie => {
        const card = document.createElement("div");
        card.classList.add("movie-card");

        const poster = movie.Poster !== "N/A"
            ? movie.Poster
            : "https://via.placeholder.com/300x450?text=No+Image";

        card.innerHTML = `
            <img src="${poster}" alt="${movie.Title}">
            <div class="movie-info">
                <h3>${movie.Title}</h3>
                <p>${movie.Year}</p>
                <button class="favorite-btn">Add to Favorites</button>
            </div>
        `;

        const favoriteBtn = card.querySelector(".favorite-btn");
        favoriteBtn.addEventListener("click", function (event) {
            event.stopPropagation();
            addToFavorites(movie);
        });

        card.addEventListener("click", function () {
            getMovieDetails(movie.imdbID);
        });

        moviesContainer.appendChild(card);
    });
}

function getFavorites() {
    return JSON.parse(localStorage.getItem("favoriteMovies")) || [];
}

function saveFavorites(favorites) {
    localStorage.setItem("favoriteMovies", JSON.stringify(favorites));
}

function addToFavorites(movie) {
    let favorites = getFavorites();

    const alreadyExists = favorites.some(fav => fav.imdbID === movie.imdbID);

    if (alreadyExists) {
        showMessage("This movie is already in favorites.", "error");
        return;
    }

    favorites.push(movie);
    saveFavorites(favorites);
    displayFavorites();
    showMessage(`"${movie.Title}" added to favorites.`, "success");
}

function removeFromFavorites(imdbID) {
    let favorites = getFavorites();

    favorites = favorites.filter(movie => movie.imdbID !== imdbID);

    saveFavorites(favorites);
    displayFavorites();
    showMessage("Movie removed from favorites.", "success");
}

function displayFavorites() {
    const favorites = getFavorites();
    favoritesContainer.innerHTML = "";

    if (favorites.length === 0) {
        favoritesContainer.innerHTML = '<p class="empty-state">No favorite movies yet.</p>';
        return;
    }

    favorites.forEach(movie => {
        const card = document.createElement("div");
        card.classList.add("movie-card");

        const poster = movie.Poster !== "N/A"
            ? movie.Poster
            : "https://via.placeholder.com/300x450?text=No+Image";

        card.innerHTML = `
            <img src="${poster}" alt="${movie.Title}">
            <div class="movie-info">
                <h3>${movie.Title}</h3>
                <p>${movie.Year}</p>
                <button class="remove-btn">Remove</button>
            </div>
        `;

        const removeBtn = card.querySelector(".remove-btn");
        removeBtn.addEventListener("click", function (event) {
            event.stopPropagation();
            removeFromFavorites(movie.imdbID);
        });

        card.addEventListener("click", function () {
            getMovieDetails(movie.imdbID);
        });

        favoritesContainer.appendChild(card);
    });
}

searchBtn.addEventListener("click", searchMovies);

searchInput.addEventListener("keydown", function (event) {
    if (event.key === "Enter") {
        searchMovies();
    }
});

closeModal.addEventListener("click", function () {
    movieModal.style.display = "none";
});

window.addEventListener("click", function (event) {
    if (event.target === movieModal) {
        movieModal.style.display = "none";
    }
});

displayFavorites();