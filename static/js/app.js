document.addEventListener('DOMContentLoaded', () => {
    const searchInput = document.getElementById('searchInput');
    const searchBtn = document.getElementById('searchBtn');
    const autocompleteDropdown = document.getElementById('autocomplete-results');
    const resultsSection = document.getElementById('results-section');
    const moviesGrid = document.getElementById('movies-grid');
    const loadingSpinner = document.getElementById('loading-spinner');
    const resultsTitle = document.getElementById('results-title');

    let debounceTimer;

    searchInput.addEventListener('input', (e) => {
        clearTimeout(debounceTimer);
        const query = e.target.value.trim();

        if (query.length < 2) {
            autocompleteDropdown.innerHTML = '';
            autocompleteDropdown.classList.add('hidden');
            return;
        }

        debounceTimer = setTimeout(() => {
            fetch(`/api/search?q=${encodeURIComponent(query)}`)
                .then(res => res.json())
                .then(data => {
                    renderAutocomplete(data);
                })
                .catch(err => console.error('Error fetching autocomplete:', err));
        }, 300);
    });

    searchBtn.addEventListener('click', () => {
        const query = searchInput.value.trim();
        if (query) {

            fetch(`/api/search?q=${encodeURIComponent(query)}`)
                .then(res => res.json())
                .then(data => {
                    if (data.length > 0) {
                        getRecommendations(data[0].title);
                    } else {
                        showError("Movie not found. Please try another one.");
                    }
                });
        }
    });

    function renderAutocomplete(movies) {
        autocompleteDropdown.innerHTML = '';

        if (movies.length === 0) {
            autocompleteDropdown.classList.add('hidden');
            return;
        }

        autocompleteDropdown.classList.remove('hidden');

        movies.forEach(movie => {
            const item = document.createElement('div');
            item.className = 'autocomplete-item';
            item.innerHTML = `
                <div class="autocomplete-title">${movie.title} <span class="language-badge">${movie.language}</span></div>
                <div class="autocomplete-genres">${movie.genres}</div>
            `;

            item.addEventListener('click', () => {
                searchInput.value = movie.title;
                autocompleteDropdown.classList.add('hidden');
                getRecommendations(movie.title);
            });

            autocompleteDropdown.appendChild(item);
        });
    }

    document.addEventListener('click', (e) => {
        if (!searchInput.contains(e.target) && !autocompleteDropdown.contains(e.target)) {
            autocompleteDropdown.classList.add('hidden');
        }
    });

    function getRecommendations(title) {

        resultsSection.classList.remove('hidden');
        moviesGrid.innerHTML = '';
        loadingSpinner.classList.remove('hidden');
        resultsTitle.innerHTML = `Because you liked <strong>${title}</strong>`;

        resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });

        fetch(`/api/recommend/content?title=${encodeURIComponent(title)}`)
            .then(res => res.json())
            .then(data => {
                loadingSpinner.classList.add('hidden');

                if (data.error) {
                    showError(data.error);
                } else {
                    renderMovies(data);
                }
            })
            .catch(err => {
                loadingSpinner.classList.add('hidden');
                showError("An error occurred while fetching recommendations.");
                console.error(err);
            });
    }

    function renderMovies(movies) {
        moviesGrid.innerHTML = '';

        movies.forEach((movie, index) => {
            const card = document.createElement('div');
            card.className = 'movie-card';

            card.style.animationDelay = `${index * 0.1}s`;

            const matchPercentage = Math.round(movie.score * 100);

            card.innerHTML = `
                <div class="movie-title">${movie.title}</div>
                <div class="movie-language-badge">${movie.language}</div>
                <div class="movie-genres">${movie.genres}</div>
                <div class="movie-score">${matchPercentage > 0 ? matchPercentage + '% Match' : 'Recommended'}</div>
            `;

            moviesGrid.appendChild(card);
        });
    }

    function showError(message) {
        moviesGrid.innerHTML = `<div style="text-align: center; grid-column: 1 / -1; color: #f87171;">${message}</div>`;
    }
});
