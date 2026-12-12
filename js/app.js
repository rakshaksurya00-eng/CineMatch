/* ==========================================================================
   CineMatch Application Controller
   ========================================================================== */

(() => {
  "use strict";

  const state = {
    genres: [],
    quiz: {
      moodId: "any",
      genreId: "any",
      language: "any",
      eraId: "any",
      minRating: "0"
    },
    watchlist: [],
    watchRegion: CINEMATCH_CONFIG.DEFAULT_WATCH_REGION,
    activeResultsMode: null, // 'quiz' | 'search' | null
    whyMap: new Map(), // movieId -> why string
    currentModalMovie: null,
    currentModalWhy: "",
    lastFocusedEl: null,
    searchDebounceTimer: null,
    searchAbortController: null,
    searchRequestId: 0,
    quizRequestId: 0,
    modalRequestId: 0,
    toastTimer: null
  };

  // Cached DOM references
  const dom = {};

  function cacheDom() {
    dom.apiBanner = document.getElementById("api-banner");
    dom.apiBannerTitle = document.getElementById("api-banner-title");
    dom.apiBannerMessage = document.getElementById("api-banner-message");
    dom.bannerSetupBtn = document.getElementById("banner-setup-btn");
    dom.openApiModalBtn = document.getElementById("open-api-modal-btn");

    dom.mobileMenuBtn = document.getElementById("mobile-menu-btn");
    dom.mobileNavDrawer = document.getElementById("mobile-nav-drawer");
    dom.navWatchlistCount = document.getElementById("nav-watchlist-count");
    dom.mobileWatchlistCount = document.getElementById("mobile-watchlist-count");

    dom.heroPosterMarquee = document.getElementById("hero-poster-marquee");
    dom.heroSearchForm = document.getElementById("hero-search-form");
    dom.searchInput = document.getElementById("movie-search-input");
    dom.searchClearBtn = document.getElementById("search-clear-btn");
    dom.findMyMovieBtn = document.getElementById("find-my-movie-btn");

    dom.quizForm = document.getElementById("quiz-form");
    dom.moodPills = document.getElementById("mood-pills");
    dom.genrePills = document.getElementById("genre-pills");
    dom.quizLanguage = document.getElementById("quiz-language");
    dom.quizEra = document.getElementById("quiz-era");
    dom.quizRating = document.getElementById("quiz-rating");
    dom.quizResetBtn = document.getElementById("quiz-reset-btn");
    dom.quizActiveSummary = document.getElementById("quiz-active-summary");

    dom.resultsSection = document.getElementById("results-section");
    dom.resultsEyebrow = document.getElementById("results-eyebrow");
    dom.resultsTitle = document.getElementById("results-title");
    dom.resultsSubtitle = document.getElementById("results-subtitle");
    dom.clearResultsBtn = document.getElementById("clear-results-btn");
    dom.reelLoader = document.getElementById("reel-loader");
    dom.reelLoaderText = document.getElementById("reel-loader-text");
    dom.resultsStateBox = document.getElementById("results-state-box");
    dom.resultsGrid = document.getElementById("results-grid");

    dom.trendingTrack = document.getElementById("trending-track");
    dom.topRatedTrack = document.getElementById("top-rated-track");
    dom.indianTrack = document.getElementById("indian-track");

    dom.watchlistEmpty = document.getElementById("watchlist-empty");
    dom.watchlistGrid = document.getElementById("watchlist-grid");
    dom.clearWatchlistBtn = document.getElementById("clear-watchlist-btn");

    // Details Modal
    dom.movieModal = document.getElementById("movie-modal");
    dom.movieModalDialog = document.getElementById("movie-modal-dialog");
    dom.modalCloseBtn = document.getElementById("modal-close-btn");
    dom.modalLoading = document.getElementById("modal-loading");
    dom.modalError = document.getElementById("modal-error");
    dom.modalBody = document.getElementById("modal-body");
    dom.modalHeroBanner = document.getElementById("modal-hero-banner");
    dom.modalPosterWrap = document.getElementById("modal-poster-wrap");
    dom.modalWhyPill = document.getElementById("modal-why-pill");
    dom.modalMovieTitle = document.getElementById("modal-movie-title");
    dom.modalTagline = document.getElementById("modal-tagline");
    dom.modalMetaRow = document.getElementById("modal-meta-row");
    dom.modalGenres = document.getElementById("modal-genres");
    dom.modalOverview = document.getElementById("modal-overview");
    dom.modalWatchlistBtn = document.getElementById("modal-watchlist-btn");
    dom.modalWatchlistLabel = document.getElementById("modal-watchlist-label");
    dom.modalJumpWatchBtn = document.getElementById("modal-jump-watch-btn");
    dom.modalTrailerContainer = document.getElementById("modal-trailer-container");
    dom.watchCountrySelect = document.getElementById("watch-country-select");
    dom.modalProvidersContainer = document.getElementById("modal-providers-container");
    dom.modalCastGrid = document.getElementById("modal-cast-grid");
    dom.modalSimilarGrid = document.getElementById("modal-similar-grid");

    // API Key Modal
    dom.apiKeyModal = document.getElementById("api-key-modal");
    dom.apiKeyDialog = document.getElementById("api-key-dialog");
    dom.apiModalCloseBtn = document.getElementById("api-modal-close-btn");
    dom.apiKeyForm = document.getElementById("api-key-form");
    dom.apiKeyInput = document.getElementById("api-key-input");
    dom.apiInputError = document.getElementById("api-input-error");
    dom.apiKeyClearBtn = document.getElementById("api-key-clear-btn");

    dom.toast = document.getElementById("toast");
  }

  // =========================================================================
  // Utilities
  // =========================================================================

  function showToast(message) {
    if (!dom.toast) return;
    dom.toast.textContent = message;
    dom.toast.hidden = false;
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => {
      dom.toast.hidden = true;
    }, 2600);
  }

  function formatYear(dateStr) {
    if (!dateStr || typeof dateStr !== "string") return "TBA";
    return dateStr.slice(0, 4) || "TBA";
  }

  function formatRating(voteAverage) {
    const num = Number(voteAverage);
    if (!Number.isFinite(num) || num <= 0) return "NR";
    return num.toFixed(1);
  }

  function formatRuntime(minutes) {
    const mins = Number(minutes);
    if (!Number.isFinite(mins) || mins <= 0) return "Runtime N/A";
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (h === 0) return `${m}m`;
    return m === 0 ? `${h}h` : `${h}h ${m}m`;
  }

  function getLanguageLabel(code) {
    const found = LANGUAGE_OPTIONS.find((l) => l.code === code);
    if (found && found.code !== "any") return found.label;
    return code ? code.toUpperCase() : "";
  }

  function createPosterFallback(title) {
    const wrap = document.createElement("div");
    wrap.className = "poster-fallback";

    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", "36");
    svg.setAttribute("height", "36");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.5");
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML =
      '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M7 4v16M17 4v16M2 9h5M2 15h5M17 9h5M17 15h5"/>';

    const label = document.createElement("span");
    label.className = "poster-fallback-title";
    label.textContent = title || "Untitled Film";

    wrap.appendChild(svg);
    wrap.appendChild(label);
    return wrap;
  }

  function renderSkeletons(container, count = 6) {
    if (!container) return;
    container.innerHTML = "";
    for (let i = 0; i < count; i += 1) {
      const card = document.createElement("div");
      card.className = "skeleton-card";
      card.setAttribute("aria-hidden", "true");
      card.innerHTML =
        '<div class="skeleton-poster"></div><div class="skeleton-line"></div><div class="skeleton-line short"></div>';
      container.appendChild(card);
    }
  }

  function showApiBanner(title, message) {
    if (!dom.apiBanner) return;
    dom.apiBannerTitle.textContent = title;
    dom.apiBannerMessage.innerHTML = message;
    dom.apiBanner.hidden = false;
  }

  function hideApiBanner() {
    if (dom.apiBanner) dom.apiBanner.hidden = true;
  }

  // =========================================================================
  // Watchlist (localStorage)
  // =========================================================================

  function loadWatchlist() {
    try {
      const raw = localStorage.getItem(CINEMATCH_CONFIG.STORAGE_KEYS.WATCHLIST);
      const parsed = raw ? JSON.parse(raw) : [];
      state.watchlist = Array.isArray(parsed) ? parsed : [];
    } catch {
      state.watchlist = [];
    }
  }

  function saveWatchlist() {
    try {
      localStorage.setItem(
        CINEMATCH_CONFIG.STORAGE_KEYS.WATCHLIST,
        JSON.stringify(state.watchlist)
      );
    } catch {
      showToast("Could not save watchlist to browser storage.");
    }
  }

  function isInWatchlist(movieId) {
    return state.watchlist.some((item) => item.id === Number(movieId));
  }

  function normalizeMovieForStorage(movie) {
    const genreIds = Array.isArray(movie.genre_ids)
      ? movie.genre_ids
      : Array.isArray(movie.genres)
        ? movie.genres.map((g) => g.id)
        : [];
    return {
      id: Number(movie.id),
      title: movie.title || "Untitled",
      poster_path: movie.poster_path || "",
      release_date: movie.release_date || "",
      vote_average: movie.vote_average || 0,
      overview: movie.overview || "",
      genre_ids: genreIds,
      original_language: movie.original_language || ""
    };
  }

  function toggleWatchlist(movie) {
    const id = Number(movie.id);
    if (isInWatchlist(id)) {
      state.watchlist = state.watchlist.filter((item) => item.id !== id);
      showToast(`Removed "${movie.title}" from Watchlist`);
    } else {
      state.watchlist.unshift(normalizeMovieForStorage(movie));
      showToast(`Saved "${movie.title}" to Watchlist`);
    }
    saveWatchlist();
    syncWatchlistUI();
  }

  function syncWatchlistUI() {
    const count = state.watchlist.length;
    if (dom.navWatchlistCount) dom.navWatchlistCount.textContent = String(count);
    if (dom.mobileWatchlistCount) dom.mobileWatchlistCount.textContent = String(count);

    // Sync all visible card watchlist buttons
    document.querySelectorAll(".card-watchlist-btn").forEach((btn) => {
      const id = Number(btn.dataset.movieId);
      const saved = isInWatchlist(id);
      btn.classList.toggle("is-saved", saved);
      btn.setAttribute("aria-pressed", String(saved));
      btn.setAttribute(
        "aria-label",
        saved ? "Remove from Watchlist" : "Add to Watchlist"
      );
      btn.title = saved ? "Remove from Watchlist" : "Add to Watchlist";
    });

    // Sync modal watchlist button if open
    if (state.currentModalMovie && dom.modalWatchlistBtn) {
      const saved = isInWatchlist(state.currentModalMovie.id);
      dom.modalWatchlistBtn.classList.toggle("btn-primary", !saved);
      dom.modalWatchlistBtn.classList.toggle("btn-outline", saved);
      dom.modalWatchlistLabel.textContent = saved ? "In Watchlist ✓" : "Add to Watchlist";
    }

    renderWatchlistSection();
  }

  function renderWatchlistSection() {
    if (!dom.watchlistGrid || !dom.watchlistEmpty) return;

    if (state.watchlist.length === 0) {
      dom.watchlistEmpty.hidden = false;
      dom.watchlistGrid.innerHTML = "";
      if (dom.clearWatchlistBtn) dom.clearWatchlistBtn.hidden = true;
      return;
    }

    dom.watchlistEmpty.hidden = true;
    if (dom.clearWatchlistBtn) dom.clearWatchlistBtn.hidden = false;
    dom.watchlistGrid.innerHTML = "";

    state.watchlist.forEach((movie, idx) => {
      const card = createMovieCard(movie, { index: idx });
      dom.watchlistGrid.appendChild(card);
    });
  }

  // =========================================================================
  // Recommendation "Why We Picked This" Generator
  // =========================================================================

  function buildWhyPickedLine(movie, quizSnapshot) {
    const parts = [];

    const moodObj = MOOD_OPTIONS.find((m) => m.id === quizSnapshot.moodId);
    const movieGenres = Array.isArray(movie.genre_ids) ? movie.genre_ids : [];
    const genreNames = CineMatchApi.getGenreNames(movieGenres);

    if (moodObj && moodObj.id !== "any") {
      const matchedMoodGenres = (moodObj.genres || [])
        .map((id) => CineMatchApi.getGenreNameById(id))
        .filter((name) => name && genreNames.includes(name));

      if (matchedMoodGenres.length > 0) {
        parts.push(`Fits your ${moodObj.label} mood (${matchedMoodGenres.slice(0, 2).join(", ")})`);
      } else {
        parts.push(`Matched for ${moodObj.label}`);
      }
    }

    if (quizSnapshot.genreId && quizSnapshot.genreId !== "any") {
      const selectedGenreName = CineMatchApi.getGenreNameById(quizSnapshot.genreId);
      if (selectedGenreName) {
        parts.push(selectedGenreName);
      }
    } else if (parts.length === 0 && genreNames.length > 0) {
      parts.push(genreNames.slice(0, 2).join(" & "));
    }

    if (quizSnapshot.language && quizSnapshot.language !== "any") {
      parts.push(`${getLanguageLabel(quizSnapshot.language)} cinema`);
    }

    if (quizSnapshot.eraId && quizSnapshot.eraId !== "any") {
      const year = formatYear(movie.release_date);
      if (year !== "TBA") parts.push(`Released ${year}`);
    }

    const minRating = Number(quizSnapshot.minRating || 0);
    const ratingStr = formatRating(movie.vote_average);
    if (minRating > 0 && ratingStr !== "NR") {
      parts.push(`Rated ${ratingStr}/10 (≥ ${minRating})`);
    } else if (parts.length < 2 && ratingStr !== "NR") {
      parts.push(`Rated ${ratingStr}/10`);
    }

    if (parts.length === 0) {
      return "Popular TMDB pick matching your discovery settings";
    }
    return `Why we picked this: ${parts.join(" · ")}`;
  }

  // =========================================================================
  // Movie Card Rendering (Hover Desktop / First-Tap Mobile / Keyboard)
  // =========================================================================

  function createMovieCard(movie, options = {}) {
    const { index = 0, whyText = "" } = options;
    const card = document.createElement("article");
    card.className = "movie-card";
    card.tabIndex = 0;
    card.setAttribute("role", "button");
    card.setAttribute("aria-label", `View details for ${movie.title || "movie"}`);

    // Poster wrapper
    const posterWrap = document.createElement("div");
    posterWrap.className = "card-poster-wrap";

    if (movie.poster_path) {
      const img = document.createElement("img");
      img.className = "card-poster";
      img.src = CineMatchApi.getImageUrl(movie.poster_path, "w342");
      img.alt = `${movie.title || "Movie"} poster`;
      img.loading = "lazy";
      img.decoding = "async";
      img.addEventListener("error", () => {
        img.replaceWith(createPosterFallback(movie.title));
      });
      posterWrap.appendChild(img);
    } else {
      posterWrap.appendChild(createPosterFallback(movie.title));
    }

    // Rating badge
    const ratingBadge = document.createElement("span");
    ratingBadge.className = "card-rating-badge";
    ratingBadge.innerHTML = `<span aria-hidden="true">&#9733;</span> ${formatRating(movie.vote_average)}`;
    posterWrap.appendChild(ratingBadge);

    // Watchlist button
    const saved = isInWatchlist(movie.id);
    const wlBtn = document.createElement("button");
    wlBtn.type = "button";
    wlBtn.className = `card-watchlist-btn${saved ? " is-saved" : ""}`;
    wlBtn.dataset.movieId = String(movie.id);
    wlBtn.setAttribute("aria-pressed", String(saved));
    wlBtn.setAttribute("aria-label", saved ? "Remove from Watchlist" : "Add to Watchlist");
    wlBtn.title = saved ? "Remove from Watchlist" : "Add to Watchlist";
    wlBtn.innerHTML =
      '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M6 3a2 2 0 0 0-2 2v16l8-4 8 4V5a2 2 0 0 0-2-2H6Z"/></svg>';
    wlBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleWatchlist(movie);
    });
    posterWrap.appendChild(wlBtn);

    // Hover / First-Tap Preview Overlay (rating, year, genre, summary)
    const genreIds = Array.isArray(movie.genre_ids)
      ? movie.genre_ids
      : Array.isArray(movie.genres)
        ? movie.genres.map((g) => g.id)
        : [];
    const genreNames = CineMatchApi.getGenreNames(genreIds);
    const year = formatYear(movie.release_date);

    const preview = document.createElement("div");
    preview.className = "card-preview";

    const previewMeta = document.createElement("div");
    previewMeta.className = "preview-meta";
    previewMeta.textContent = `★ ${formatRating(movie.vote_average)} · ${year}`;

    const previewGenres = document.createElement("div");
    previewGenres.className = "preview-genres";
    previewGenres.textContent = genreNames.length ? genreNames.slice(0, 3).join(" • ") : "Feature Film";

    const previewSummary = document.createElement("p");
    previewSummary.className = "preview-summary";
    previewSummary.textContent =
      movie.overview && movie.overview.trim()
        ? movie.overview.trim()
        : "Click to inspect full details, trailer, cast, and OTT availability.";

    const previewCta = document.createElement("span");
    previewCta.className = "preview-cta";
    previewCta.textContent = "Open Details & OTT →";

    preview.appendChild(previewMeta);
    preview.appendChild(previewGenres);
    preview.appendChild(previewSummary);
    preview.appendChild(previewCta);
    posterWrap.appendChild(preview);

    card.appendChild(posterWrap);

    // Card footer body
    const body = document.createElement("div");
    body.className = "card-body";

    const titleEl = document.createElement("h3");
    titleEl.className = "card-title";
    titleEl.textContent = movie.title || "Untitled";

    const subEl = document.createElement("div");
    subEl.className = "card-sub";
    const langStr = movie.original_language ? ` · ${movie.original_language.toUpperCase()}` : "";
    subEl.textContent = `${year}${genreNames[0] ? ` · ${genreNames[0]}` : ""}${langStr}`;

    body.appendChild(titleEl);
    body.appendChild(subEl);

    if (whyText) {
      const whyEl = document.createElement("p");
      whyEl.className = "card-why";
      whyEl.textContent = whyText;
      body.appendChild(whyEl);
    }

    card.appendChild(body);

    // Touch vs Desktop Interaction:
    // On mobile/touch (hover: none or recent touch), first tap previews; second tap opens details.
    let usedTouch = false;
    card.addEventListener(
      "touchstart",
      () => {
        usedTouch = true;
      },
      { passive: true }
    );

    card.addEventListener("click", () => {
      const isNoHoverDevice =
        typeof window.matchMedia === "function" &&
        window.matchMedia("(hover: none)").matches;

      if ((usedTouch || isNoHoverDevice) && !card.classList.contains("is-previewed")) {
        document.querySelectorAll(".movie-card.is-previewed").forEach((other) => {
          if (other !== card) other.classList.remove("is-previewed");
        });
        card.classList.add("is-previewed");
        usedTouch = false;
        return;
      }

      card.classList.remove("is-previewed");
      usedTouch = false;
      openMovieDetailsModal(movie.id, whyText);
    });

    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        if (document.activeElement === wlBtn) return;
        e.preventDefault();
        openMovieDetailsModal(movie.id, whyText);
      }
    });

    // Animation 2: Scroll reveal + 3D tilt on hover
    CineMatchAnimations.registerRevealCard(card, index);
    CineMatchAnimations.attachCardTilt(card);

    return card;
  }

  // =========================================================================
  // Quiz Initialization & Submission
  // =========================================================================

  function renderQuizControls() {
    // Moods
    dom.moodPills.innerHTML = "";
    MOOD_OPTIONS.forEach((mood) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pill-btn";
      btn.textContent = mood.label;
      btn.dataset.moodId = mood.id;
      btn.setAttribute("role", "radio");
      const active = state.quiz.moodId === mood.id;
      btn.setAttribute("aria-checked", String(active));
      btn.classList.toggle("is-active", active);
      btn.addEventListener("click", () => {
        state.quiz.moodId = mood.id;
        syncQuizPillStates();
      });
      dom.moodPills.appendChild(btn);
    });

    // Languages
    dom.quizLanguage.innerHTML = "";
    LANGUAGE_OPTIONS.forEach((lang) => {
      const opt = document.createElement("option");
      opt.value = lang.code;
      opt.textContent = lang.label;
      dom.quizLanguage.appendChild(opt);
    });
    dom.quizLanguage.value = state.quiz.language;

    // Eras
    dom.quizEra.innerHTML = "";
    ERA_OPTIONS.forEach((era) => {
      const opt = document.createElement("option");
      opt.value = era.id;
      opt.textContent = era.label;
      dom.quizEra.appendChild(opt);
    });
    dom.quizEra.value = state.quiz.eraId;

    // Ratings
    dom.quizRating.innerHTML = "";
    RATING_OPTIONS.forEach((rating) => {
      const opt = document.createElement("option");
      opt.value = rating.value;
      opt.textContent = rating.label;
      dom.quizRating.appendChild(opt);
    });
    dom.quizRating.value = state.quiz.minRating;

    renderGenrePills();
    updateQuizSummaryText();
  }

  function renderGenrePills() {
    dom.genrePills.innerHTML = "";

    const anyBtn = document.createElement("button");
    anyBtn.type = "button";
    anyBtn.className = "pill-btn";
    anyBtn.textContent = "Any Genre";
    anyBtn.dataset.genreId = "any";
    anyBtn.setAttribute("role", "radio");
    const isAny = state.quiz.genreId === "any";
    anyBtn.setAttribute("aria-checked", String(isAny));
    anyBtn.classList.toggle("is-active", isAny);
    anyBtn.addEventListener("click", () => {
      state.quiz.genreId = "any";
      syncQuizPillStates();
    });
    dom.genrePills.appendChild(anyBtn);

    state.genres.forEach((genre) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pill-btn";
      btn.textContent = genre.name;
      btn.dataset.genreId = String(genre.id);
      btn.setAttribute("role", "radio");
      const active = String(state.quiz.genreId) === String(genre.id);
      btn.setAttribute("aria-checked", String(active));
      btn.classList.toggle("is-active", active);
      btn.addEventListener("click", () => {
        state.quiz.genreId = String(genre.id);
        syncQuizPillStates();
      });
      dom.genrePills.appendChild(btn);
    });

    if (state.genres.length === 0) {
      const note = document.createElement("span");
      note.className = "label-note";
      note.style.alignSelf = "center";
      note.textContent = getActiveTmdbApiKey()
        ? "Genres unavailable right now."
        : "Connect your TMDB API key to load live genres.";
      dom.genrePills.appendChild(note);
    }
  }

  function syncQuizPillStates() {
    dom.moodPills.querySelectorAll(".pill-btn").forEach((btn) => {
      const active = btn.dataset.moodId === state.quiz.moodId;
      btn.setAttribute("aria-checked", String(active));
      btn.classList.toggle("is-active", active);
    });

    dom.genrePills.querySelectorAll(".pill-btn").forEach((btn) => {
      const active = btn.dataset.genreId === String(state.quiz.genreId);
      btn.setAttribute("aria-checked", String(active));
      btn.classList.toggle("is-active", active);
    });

    updateQuizSummaryText();
  }

  function updateQuizSummaryText() {
    if (!dom.quizActiveSummary) return;
    const parts = [];
    const mood = MOOD_OPTIONS.find((m) => m.id === state.quiz.moodId);
    if (mood && mood.id !== "any") parts.push(mood.label);

    if (state.quiz.genreId !== "any") {
      const gName = CineMatchApi.getGenreNameById(state.quiz.genreId);
      if (gName) parts.push(gName);
    }

    if (state.quiz.language !== "any") {
      parts.push(getLanguageLabel(state.quiz.language));
    }

    const era = ERA_OPTIONS.find((e) => e.id === state.quiz.eraId);
    if (era && era.id !== "any") parts.push(era.label);

    if (Number(state.quiz.minRating) > 0) {
      parts.push(`${state.quiz.minRating}+ rating`);
    }

    dom.quizActiveSummary.textContent =
      parts.length > 0 ? `Selected: ${parts.join(" · ")}` : "All filters set to Any";
  }

  function resetQuizFilters() {
    state.quiz = {
      moodId: "any",
      genreId: "any",
      language: "any",
      eraId: "any",
      minRating: "0"
    };
    dom.quizLanguage.value = "any";
    dom.quizEra.value = "any";
    dom.quizRating.value = "0";
    syncQuizPillStates();
    showToast("Quiz filters reset");
  }

  async function handleQuizSubmit(e) {
    if (e) e.preventDefault();

    if (!getActiveTmdbApiKey()) {
      openApiKeyModal();
      showToast("Add your TMDB API key first to match movies");
      return;
    }

    const reqId = ++state.quizRequestId;
    const quizSnapshot = { ...state.quiz };
    state.activeResultsMode = "quiz";

    dom.resultsSection.hidden = false;
    dom.resultsEyebrow.textContent = "Tailored For You";
    dom.resultsTitle.textContent = "Your CineMatch Recommendations";
    dom.resultsSubtitle.textContent = "Querying TMDB discover filters...";
    dom.resultsGrid.innerHTML = "";
    dom.resultsStateBox.hidden = true;
    dom.reelLoaderText.textContent = "Spinning up the projector & matching films...";
    dom.reelLoader.hidden = false;

    dom.resultsSection.scrollIntoView({
      behavior: CineMatchAnimations.prefersReducedMotion() ? "auto" : "smooth",
      block: "start"
    });

    const minDelay = CineMatchAnimations.prefersReducedMotion()
      ? Promise.resolve()
      : new Promise((resolve) => setTimeout(resolve, 260));

    try {
      await CineMatchApi.fetchGenres();
      const [discoverOutcome] = await Promise.all([
        CineMatchApi.discoverByQuiz(quizSnapshot),
        minDelay
      ]);

      if (reqId !== state.quizRequestId) return;
      dom.reelLoader.hidden = true;

      const { results, broadenedNote } = discoverOutcome;
      if (!results || results.length === 0) {
        dom.resultsSubtitle.textContent = "No exact matches found for that combination.";
        renderResultsEmpty(
          "No movies matched all of those filters",
          "Try lowering the minimum rating, choosing Any Era, or resetting your taste filters.",
          true
        );
        return;
      }

      const subtitleBits = [`Found ${results.length} matches`];
      if (broadenedNote) subtitleBits.push(broadenedNote);
      dom.resultsSubtitle.textContent = subtitleBits.join(" — ");

      state.whyMap.clear();
      dom.resultsGrid.innerHTML = "";

      results.forEach((movie, idx) => {
        const whyLine = buildWhyPickedLine(movie, quizSnapshot);
        state.whyMap.set(movie.id, whyLine);
        const card = createMovieCard(movie, { index: idx, whyText: whyLine });
        dom.resultsGrid.appendChild(card);
      });
    } catch (err) {
      if (reqId !== state.quizRequestId) return;
      dom.reelLoader.hidden = true;
      handleResultsError(err, () => handleQuizSubmit());
    }
  }

  // =========================================================================
  // Debounced Search
  // =========================================================================

  function handleSearchInput() {
    const query = dom.searchInput.value;
    dom.searchClearBtn.hidden = query.length === 0;

    clearTimeout(state.searchDebounceTimer);

    if (!query.trim()) {
      if (state.searchAbortController) {
        state.searchAbortController.abort();
      }
      if (state.activeResultsMode === "search") {
        clearResultsSection();
      }
      return;
    }

    state.searchDebounceTimer = setTimeout(() => {
      executeSearch(query, false);
    }, 400);
  }

  async function executeSearch(rawQuery, shouldScroll = false) {
    const query = (rawQuery || "").trim();
    if (!query) return;

    if (!getActiveTmdbApiKey()) {
      openApiKeyModal();
      showToast("Add your TMDB API key first to search movies");
      return;
    }

    if (state.searchAbortController) {
      state.searchAbortController.abort();
    }
    state.searchAbortController = new AbortController();
    const reqId = ++state.searchRequestId;
    state.activeResultsMode = "search";

    dom.resultsSection.hidden = false;
    dom.resultsEyebrow.textContent = "Live TMDB Search";
    dom.resultsTitle.textContent = `Search Results for “${query}”`;
    dom.resultsSubtitle.textContent = "Searching TMDB catalog...";
    dom.resultsGrid.innerHTML = "";
    dom.resultsStateBox.hidden = true;
    dom.reelLoaderText.textContent = `Searching reels for “${query}”...`;
    dom.reelLoader.hidden = false;

    if (shouldScroll) {
      dom.resultsSection.scrollIntoView({
        behavior: CineMatchAnimations.prefersReducedMotion() ? "auto" : "smooth",
        block: "start"
      });
    }

    try {
      await CineMatchApi.fetchGenres();
      const results = await CineMatchApi.searchMovies(
        query,
        state.searchAbortController.signal
      );
      if (reqId !== state.searchRequestId) return;

      dom.reelLoader.hidden = true;

      if (!results || results.length === 0) {
        dom.resultsSubtitle.textContent = `0 movies found for “${query}”.`;
        renderResultsEmpty(
          `No results for “${query}”`,
          "Check the spelling or try another movie title.",
          false
        );
        return;
      }

      dom.resultsSubtitle.textContent = `Showing ${results.length} matching titles from TMDB.`;
      dom.resultsGrid.innerHTML = "";
      results.forEach((movie, idx) => {
        const card = createMovieCard(movie, { index: idx });
        dom.resultsGrid.appendChild(card);
      });
    } catch (err) {
      if (err && err.name === "AbortError") return;
      if (reqId !== state.searchRequestId) return;
      dom.reelLoader.hidden = true;
      handleResultsError(err, () => executeSearch(query, false));
    }
  }

  function renderResultsEmpty(title, desc, showResetBtn) {
    dom.resultsStateBox.className = "state-box";
    dom.resultsStateBox.hidden = false;
    dom.resultsStateBox.innerHTML = "";

    const h = document.createElement("p");
    h.className = "state-title";
    h.textContent = title;

    const p = document.createElement("p");
    p.className = "state-desc";
    p.textContent = desc;

    dom.resultsStateBox.appendChild(h);
    dom.resultsStateBox.appendChild(p);

    if (showResetBtn) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn btn-outline btn-sm";
      btn.textContent = "Reset Filters & Retry";
      btn.addEventListener("click", () => {
        resetQuizFilters();
        handleQuizSubmit();
      });
      dom.resultsStateBox.appendChild(btn);
    }
  }

  function handleResultsError(err, retryFn) {
    if (err instanceof TmdbApiError && (err.code === "MISSING_KEY" || err.code === "INVALID_KEY")) {
      showApiBanner(
        err.code === "INVALID_KEY" ? "Invalid TMDB API Key" : "TMDB API Key Needed",
        err.message
      );
    }

    dom.resultsStateBox.className = "state-box is-error";
    dom.resultsStateBox.hidden = false;
    dom.resultsStateBox.innerHTML = "";

    const h = document.createElement("p");
    h.className = "state-title";
    h.textContent = "Could not load movies";

    const p = document.createElement("p");
    p.className = "state-desc";
    p.textContent = err && err.message ? err.message : "An unexpected error occurred.";

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn btn-outline btn-sm";
    btn.textContent = "Retry";
    btn.addEventListener("click", retryFn);

    dom.resultsStateBox.appendChild(h);
    dom.resultsStateBox.appendChild(p);
    dom.resultsStateBox.appendChild(btn);
  }

  function clearResultsSection() {
    state.activeResultsMode = null;
    dom.resultsSection.hidden = true;
    dom.resultsGrid.innerHTML = "";
    dom.resultsStateBox.hidden = true;
    dom.reelLoader.hidden = true;
  }

  // =========================================================================
  // Curated Rows (Trending, Top Rated, Indian Cinema) + Hero Backdrop
  // =========================================================================

  function renderRowMessage(trackEl, title, desc, isError = false, retryFn = null) {
    trackEl.innerHTML = "";
    const box = document.createElement("div");
    box.className = `state-box${isError ? " is-error" : ""}`;
    box.style.width = "100%";

    const h = document.createElement("p");
    h.className = "state-title";
    h.textContent = title;

    const p = document.createElement("p");
    p.className = "state-desc";
    p.textContent = desc;

    box.appendChild(h);
    box.appendChild(p);

    if (retryFn) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn btn-outline btn-sm";
      btn.textContent = "Retry";
      btn.addEventListener("click", retryFn);
      box.appendChild(btn);
    }

    trackEl.appendChild(box);
  }

  async function loadRow(trackEl, fetcher, emptyMsg) {
    renderSkeletons(trackEl, 7);
    try {
      const movies = await fetcher();
      if (!movies || movies.length === 0) {
        renderRowMessage(trackEl, "No movies returned", emptyMsg);
        return [];
      }
      trackEl.innerHTML = "";
      movies.forEach((movie, idx) => {
        trackEl.appendChild(createMovieCard(movie, { index: idx }));
      });
      return movies;
    } catch (err) {
      if (err instanceof TmdbApiError && err.code === "INVALID_KEY") {
        showApiBanner(
          "Invalid TMDB API key",
          "TMDB rejected the configured API key (HTTP 401). Please update it in <code>js/config.js</code> or click Enter API Key."
        );
      }
      renderRowMessage(
        trackEl,
        "Unable to load this row",
        err && err.message ? err.message : "Failed to reach TMDB.",
        true,
        () => loadInitialCatalog()
      );
      return [];
    }
  }

  async function loadInitialCatalog() {
    const apiKey = getActiveTmdbApiKey();
    if (!apiKey) {
      showApiBanner(
        "TMDB API key needed",
        "Add your free TMDB v3 API key in <code>js/config.js</code> (under <code>TMDB_API_KEY</code>) to load real movies, ratings, trailers, and streaming availability — or enter one temporarily right now."
      );
      CineMatchAnimations.renderHeroBackdrop(dom.heroPosterMarquee, []);
      renderQuizControls();
      const missingMsg = "Connect your TMDB API key to load live films from TMDB.";
      renderRowMessage(dom.trendingTrack, "Waiting for TMDB API Key", missingMsg);
      renderRowMessage(dom.topRatedTrack, "Waiting for TMDB API Key", missingMsg);
      renderRowMessage(dom.indianTrack, "Waiting for TMDB API Key", missingMsg);
      return;
    }

    hideApiBanner();

    try {
      state.genres = await CineMatchApi.fetchGenres();
      renderQuizControls();
    } catch (err) {
      renderQuizControls();
      if (err instanceof TmdbApiError && err.code === "INVALID_KEY") {
        showApiBanner(
          "Invalid TMDB API key",
          "Your TMDB API key returned HTTP 401 Unauthorized. Check <code>js/config.js</code> or enter a valid v3 key."
        );
      }
    }

    const [trending, , indian] = await Promise.all([
      loadRow(
        dom.trendingTrack,
        CineMatchApi.fetchTrendingMovies,
        "Trending movies are currently unavailable."
      ),
      loadRow(
        dom.topRatedTrack,
        CineMatchApi.fetchTopRatedMovies,
        "Top rated movies are currently unavailable."
      ),
      loadRow(
        dom.indianTrack,
        CineMatchApi.fetchIndianCinemaMovies,
        "Indian cinema spotlight is currently unavailable."
      )
    ]);

    const heroPool = [...trending, ...indian].filter((m) => m && m.poster_path);
    CineMatchAnimations.renderHeroBackdrop(dom.heroPosterMarquee, heroPool);
  }

  // =========================================================================
  // Movie Details Popup Modal & OTT Redirect
  // =========================================================================

  function populateCountrySelector() {
    if (!dom.watchCountrySelect) return;
    dom.watchCountrySelect.innerHTML = "";
    WATCH_REGIONS.forEach((region) => {
      const opt = document.createElement("option");
      opt.value = region.code;
      opt.textContent = `${region.name} (${region.code})`;
      dom.watchCountrySelect.appendChild(opt);
    });

    try {
      const savedRegion = localStorage.getItem(CINEMATCH_CONFIG.STORAGE_KEYS.WATCH_REGION);
      if (savedRegion && WATCH_REGIONS.some((r) => r.code === savedRegion)) {
        state.watchRegion = savedRegion;
      }
    } catch {
      // keep default 'IN'
    }
    dom.watchCountrySelect.value = state.watchRegion;
  }

  async function openMovieDetailsModal(movieId, optionalWhyText = "") {
    if (dom.movieModal.hidden) {
      state.lastFocusedEl = document.activeElement;
    }
    const reqId = ++state.modalRequestId;

    const resolvedWhy = optionalWhyText || state.whyMap.get(Number(movieId)) || "";
    state.currentModalWhy = resolvedWhy;

    dom.movieModal.hidden = false;
    document.body.style.overflow = "hidden";
    dom.modalLoading.hidden = false;
    dom.modalError.hidden = true;
    dom.modalBody.hidden = true;
    dom.movieModalDialog.focus();
    dom.movieModal.scrollTop = 0;

    try {
      await CineMatchApi.fetchGenres();
      const movie = await CineMatchApi.fetchMovieDetails(movieId);
      if (reqId !== state.modalRequestId) return;

      state.currentModalMovie = movie;
      renderModalContent(movie, resolvedWhy);
      dom.modalLoading.hidden = true;
      dom.modalBody.hidden = false;
      syncWatchlistUI();
    } catch (err) {
      if (reqId !== state.modalRequestId) return;
      dom.modalLoading.hidden = true;
      dom.modalError.hidden = false;
      dom.modalError.innerHTML = "";

      const p = document.createElement("p");
      p.textContent =
        err && err.message ? err.message : "Could not load movie details.";
      const retry = document.createElement("button");
      retry.type = "button";
      retry.className = "btn btn-outline btn-sm";
      retry.textContent = "Retry";
      retry.addEventListener("click", () => openMovieDetailsModal(movieId, resolvedWhy));

      dom.modalError.appendChild(p);
      dom.modalError.appendChild(retry);
    }
  }

  function renderModalContent(movie, whyText) {
    // Backdrop
    if (movie.backdrop_path) {
      dom.modalHeroBanner.style.backgroundImage = `url("${CineMatchApi.getImageUrl(movie.backdrop_path, "w1280")}")`;
    } else {
      dom.modalHeroBanner.style.backgroundImage =
        "linear-gradient(135deg, #161925 0%, #090a0f 100%)";
    }

    // Poster
    dom.modalPosterWrap.innerHTML = "";
    if (movie.poster_path) {
      const img = document.createElement("img");
      img.src = CineMatchApi.getImageUrl(movie.poster_path, "w500");
      img.alt = `${movie.title} poster`;
      img.addEventListener("error", () => {
        img.replaceWith(createPosterFallback(movie.title));
      });
      dom.modalPosterWrap.appendChild(img);
    } else {
      dom.modalPosterWrap.appendChild(createPosterFallback(movie.title));
    }

    // Why picked pill
    if (whyText) {
      dom.modalWhyPill.textContent = whyText;
      dom.modalWhyPill.hidden = false;
    } else {
      dom.modalWhyPill.hidden = true;
    }

    // Title & Tagline
    dom.modalMovieTitle.textContent = movie.title || "Untitled";
    dom.modalTagline.textContent = movie.tagline || "";
    dom.modalTagline.hidden = !movie.tagline;

    // Meta row (Rating, Year, Runtime, Language)
    const voteCount = Number(movie.vote_count || 0);
    const metaParts = [
      `<span class="meta-highlight">&#9733; ${formatRating(movie.vote_average)}/10</span> (${voteCount.toLocaleString()} votes)`,
      `<span>${formatYear(movie.release_date)}</span>`,
      `<span>${formatRuntime(movie.runtime)}</span>`
    ];
    if (movie.original_language) {
      metaParts.push(`<span>${getLanguageLabel(movie.original_language)}</span>`);
    }
    dom.modalMetaRow.innerHTML = metaParts.join("<span>&bull;</span>");

    // Genres
    dom.modalGenres.innerHTML = "";
    (movie.genres || []).forEach((g) => {
      const chip = document.createElement("span");
      chip.className = "genre-chip";
      chip.textContent = g.name;
      dom.modalGenres.appendChild(chip);
    });

    // Overview
    dom.modalOverview.textContent =
      movie.overview && movie.overview.trim()
        ? movie.overview.trim()
        : "No overview is available on TMDB for this title.";

    // Trailer
    renderModalTrailer(movie.videos);

    // Where to Watch (OTT)
    renderWatchProviders(movie);

    // Cast
    renderModalCast(movie.credits);

    // Similar Recommendations
    renderSimilarMovies(movie);
  }

  function renderModalTrailer(videosData) {
    dom.modalTrailerContainer.innerHTML = "";
    const list = (videosData && Array.isArray(videosData.results) ? videosData.results : []).filter(
      (v) => v.site === "YouTube" && v.key
    );

    const bestTrailer =
      list.find((v) => v.type === "Trailer" && v.official) ||
      list.find((v) => v.type === "Trailer") ||
      list.find((v) => v.type === "Teaser") ||
      list[0];

    if (!bestTrailer) {
      const box = document.createElement("div");
      box.className = "watch-empty-box";
      box.textContent = "No trailer is listed on TMDB for this film.";
      dom.modalTrailerContainer.appendChild(box);
      return;
    }

    const wrap = document.createElement("div");
    wrap.className = "trailer-frame-wrap";

    const iframe = document.createElement("iframe");
    iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(bestTrailer.key)}?rel=0`;
    iframe.title = `${bestTrailer.name || "Movie Trailer"}`;
    iframe.loading = "lazy";
    iframe.allow =
      "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
    iframe.allowFullscreen = true;

    wrap.appendChild(iframe);
    dom.modalTrailerContainer.appendChild(wrap);

    const ytFallback = document.createElement("p");
    ytFallback.className = "justwatch-credit";
    ytFallback.style.marginTop = "8px";
    ytFallback.innerHTML = `Video unavailable? <a href="https://www.youtube.com/watch?v=${encodeURIComponent(bestTrailer.key)}" target="_blank" rel="noopener noreferrer">Watch trailer on YouTube ↗</a>`;
    dom.modalTrailerContainer.appendChild(ytFallback);
  }

  function renderWatchProviders(movie) {
    dom.modalProvidersContainer.innerHTML = "";
    const regionCode = state.watchRegion || CINEMATCH_CONFIG.DEFAULT_WATCH_REGION;
    const regionObj = WATCH_REGIONS.find((r) => r.code === regionCode);
    const regionName = regionObj ? regionObj.name : regionCode;

    const allResults =
      movie && movie["watch/providers"] && movie["watch/providers"].results
        ? movie["watch/providers"].results
        : {};
    const regionData = allResults[regionCode];

    if (!regionData) {
      const empty = document.createElement("div");
      empty.className = "watch-empty-box";
      empty.innerHTML = `No streaming, rent, or buy platforms are currently listed for <strong>${regionName}</strong> according to JustWatch data. Try switching the country selector above to check another region.`;
      dom.modalProvidersContainer.appendChild(empty);
      return;
    }

    const buckets = [
      {
        label: "Stream",
        items: [
          ...(regionData.flatrate || []).map((p) => ({ ...p, tier: "Stream" })),
          ...(regionData.free || []).map((p) => ({ ...p, tier: "Stream (Free)" })),
          ...(regionData.ads || []).map((p) => ({ ...p, tier: "Stream (With Ads)" }))
        ]
      },
      {
        label: "Rent",
        items: (regionData.rent || []).map((p) => ({ ...p, tier: "Rent" }))
      },
      {
        label: "Buy",
        items: (regionData.buy || []).map((p) => ({ ...p, tier: "Buy" }))
      }
    ];

    const populatedBuckets = buckets
      .map((bucket) => {
        const seen = new Set();
        const unique = bucket.items.filter((p) => {
          if (!p || !p.provider_id || seen.has(p.provider_id)) return false;
          seen.add(p.provider_id);
          return true;
        });
        return { ...bucket, items: unique };
      })
      .filter((bucket) => bucket.items.length > 0);

    if (populatedBuckets.length === 0) {
      const empty = document.createElement("div");
      empty.className = "watch-empty-box";
      empty.innerHTML = `Not currently available to stream, rent, or buy in <strong>${regionName}</strong> according to JustWatch data.`;
      if (regionData.link) {
        const link = document.createElement("a");
        link.href = regionData.link;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.className = "accent-text";
        link.style.marginLeft = "6px";
        link.style.textDecoration = "underline";
        link.textContent = "View TMDB Watch Page ↗";
        empty.appendChild(link);
      }
      dom.modalProvidersContainer.appendChild(empty);
      return;
    }

    const groupsWrap = document.createElement("div");
    groupsWrap.className = "provider-groups";

    populatedBuckets.forEach((bucket) => {
      const group = document.createElement("div");
      const heading = document.createElement("h4");
      heading.className = "provider-group-label";
      heading.textContent = bucket.label;

      const list = document.createElement("div");
      list.className = "provider-list";

      bucket.items.forEach((provider) => {
        const launch = buildProviderLaunchUrl(
          provider,
          movie.title,
          regionData.link,
          regionCode
        );

        const link = document.createElement("a");
        link.className = "provider-card";
        link.href = launch.url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.title = launch.isPlatformSearch
          ? `Search "${movie.title}" on ${provider.provider_name}`
          : `Open TMDB watch page for ${movie.title}`;

        if (provider.logo_path) {
          const logo = document.createElement("img");
          logo.className = "provider-logo";
          logo.src = CineMatchApi.getImageUrl(provider.logo_path, "w92");
          logo.alt = provider.provider_name;
          logo.loading = "lazy";
          link.appendChild(logo);
        }

        const info = document.createElement("span");
        info.className = "provider-info";

        const name = document.createElement("span");
        name.className = "provider-name";
        name.textContent = `${provider.provider_name} ↗`;

        const sub = document.createElement("span");
        sub.className = "provider-type";
        sub.textContent = launch.isPlatformSearch
          ? `${provider.tier} · Search title`
          : `${provider.tier} · TMDB Watch link`;

        info.appendChild(name);
        info.appendChild(sub);
        link.appendChild(info);
        list.appendChild(link);
      });

      group.appendChild(heading);
      group.appendChild(list);
      groupsWrap.appendChild(group);
    });

    dom.modalProvidersContainer.appendChild(groupsWrap);
  }

  function renderModalCast(credits) {
    dom.modalCastGrid.innerHTML = "";
    const cast = credits && Array.isArray(credits.cast) ? credits.cast.slice(0, 10) : [];

    if (cast.length === 0) {
      dom.modalCastGrid.innerHTML =
        '<p class="section-subtitle">Cast information is not available for this title.</p>';
      return;
    }

    cast.forEach((person) => {
      const card = document.createElement("div");
      card.className = "cast-card";

      if (person.profile_path) {
        const img = document.createElement("img");
        img.className = "cast-photo";
        img.src = CineMatchApi.getImageUrl(person.profile_path, "w185");
        img.alt = person.name || "Actor";
        img.loading = "lazy";
        card.appendChild(img);
      } else {
        const initials = document.createElement("div");
        initials.className = "cast-initials";
        initials.setAttribute("aria-hidden", "true");
        initials.textContent = (person.name || "?")
          .split(" ")
          .map((part) => part[0])
          .slice(0, 2)
          .join("")
          .toUpperCase();
        card.appendChild(initials);
      }

      const meta = document.createElement("div");
      meta.className = "cast-meta";

      const name = document.createElement("p");
      name.className = "cast-name";
      name.textContent = person.name || "Unknown";

      const char = document.createElement("p");
      char.className = "cast-char";
      char.textContent = person.character || "";

      meta.appendChild(name);
      meta.appendChild(char);
      card.appendChild(meta);
      dom.modalCastGrid.appendChild(card);
    });
  }

  function renderSimilarMovies(movie) {
    dom.modalSimilarGrid.innerHTML = "";
    const recs =
      movie.recommendations && Array.isArray(movie.recommendations.results)
        ? movie.recommendations.results
        : [];
    const fallbackSimilar =
      movie.similar && Array.isArray(movie.similar.results)
        ? movie.similar.results
        : [];
    const list = (recs.length > 0 ? recs : fallbackSimilar).slice(0, 8);

    if (list.length === 0) {
      dom.modalSimilarGrid.innerHTML =
        '<p class="section-subtitle">No similar recommendations available on TMDB yet.</p>';
      return;
    }

    list.forEach((sim) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "similar-card";
      btn.addEventListener("click", () => {
        openMovieDetailsModal(sim.id, "");
      });

      const pWrap = document.createElement("div");
      pWrap.className = "similar-poster-wrap";
      if (sim.poster_path) {
        const img = document.createElement("img");
        img.src = CineMatchApi.getImageUrl(sim.poster_path, "w342");
        img.alt = `${sim.title || "Similar movie"} poster`;
        img.loading = "lazy";
        pWrap.appendChild(img);
      } else {
        pWrap.appendChild(createPosterFallback(sim.title));
      }

      const info = document.createElement("div");
      info.className = "similar-info";

      const t = document.createElement("p");
      t.className = "similar-title";
      t.textContent = sim.title || "Untitled";

      const m = document.createElement("p");
      m.className = "similar-meta";
      m.textContent = `★ ${formatRating(sim.vote_average)} · ${formatYear(sim.release_date)}`;

      info.appendChild(t);
      info.appendChild(m);
      btn.appendChild(pWrap);
      btn.appendChild(info);
      dom.modalSimilarGrid.appendChild(btn);
    });
  }

  function closeMovieModal() {
    if (dom.movieModal.hidden) return;
    dom.movieModal.hidden = true;
    document.body.style.overflow = "";
    // Stop trailer iframe playback on close
    dom.modalTrailerContainer.innerHTML = "";
    state.currentModalMovie = null;

    if (state.lastFocusedEl && typeof state.lastFocusedEl.focus === "function") {
      state.lastFocusedEl.focus();
    }
  }

  // =========================================================================
  // API Key Setup Modal
  // =========================================================================

  function openApiKeyModal() {
    state.lastFocusedEl = document.activeElement;
    dom.apiInputError.hidden = true;
    dom.apiKeyInput.value = getActiveTmdbApiKey();
    dom.apiKeyModal.hidden = false;
    document.body.style.overflow = "hidden";
    dom.apiKeyInput.focus();
  }

  function closeApiKeyModal() {
    if (dom.apiKeyModal.hidden) return;
    dom.apiKeyModal.hidden = true;
    document.body.style.overflow = "";
    if (state.lastFocusedEl && typeof state.lastFocusedEl.focus === "function") {
      state.lastFocusedEl.focus();
    }
  }

  function handleApiKeySave(e) {
    e.preventDefault();
    const val = dom.apiKeyInput.value.trim();
    if (!val || val.length < 16) {
      dom.apiInputError.textContent = "Please enter a valid TMDB v3 API key.";
      dom.apiInputError.hidden = false;
      return;
    }

    try {
      localStorage.setItem(CINEMATCH_CONFIG.STORAGE_KEYS.API_KEY_OVERRIDE, val);
    } catch {
      dom.apiInputError.textContent =
        "Browser storage is disabled. Please paste the key directly in js/config.js.";
      dom.apiInputError.hidden = false;
      return;
    }

    CineMatchApi.clearCache();
    closeApiKeyModal();
    showToast("TMDB API key saved — loading real catalog");
    loadInitialCatalog();
  }

  function handleApiKeyClear() {
    try {
      localStorage.removeItem(CINEMATCH_CONFIG.STORAGE_KEYS.API_KEY_OVERRIDE);
    } catch {
      // ignore
    }
    dom.apiKeyInput.value = "";
    CineMatchApi.clearCache();
    closeApiKeyModal();
    showToast("Saved browser API key cleared");
    loadInitialCatalog();
  }

  // =========================================================================
  // Accessibility Helpers (Modal Focus Trap + Mobile Menu)
  // =========================================================================

  function trapModalFocus(modalEl, event) {
    if (event.key !== "Tab" || modalEl.hidden) return;
    const focusables = modalEl.querySelectorAll(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    );
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function toggleMobileMenu(forceState) {
    const isOpen =
      typeof forceState === "boolean"
        ? forceState
        : dom.mobileNavDrawer.hidden;
    dom.mobileNavDrawer.hidden = !isOpen;
    dom.mobileMenuBtn.setAttribute("aria-expanded", String(isOpen));
  }

  // =========================================================================
  // Event Binding & Boot
  // =========================================================================

  function bindEvents() {
    // Mobile nav
    dom.mobileMenuBtn.addEventListener("click", () => toggleMobileMenu());
    dom.mobileNavDrawer.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => toggleMobileMenu(false));
    });

    // API key controls
    dom.openApiModalBtn.addEventListener("click", openApiKeyModal);
    dom.bannerSetupBtn.addEventListener("click", openApiKeyModal);
    dom.apiModalCloseBtn.addEventListener("click", closeApiKeyModal);
    dom.apiKeyModal.addEventListener("click", (e) => {
      if (e.target === dom.apiKeyModal) closeApiKeyModal();
    });
    dom.apiKeyForm.addEventListener("submit", handleApiKeySave);
    dom.apiKeyClearBtn.addEventListener("click", handleApiKeyClear);

    // Search
    dom.searchInput.addEventListener("input", handleSearchInput);
    dom.searchClearBtn.addEventListener("click", () => {
      dom.searchInput.value = "";
      dom.searchClearBtn.hidden = true;
      dom.searchInput.focus();
      if (state.activeResultsMode === "search") {
        clearResultsSection();
      }
    });
    dom.heroSearchForm.addEventListener("submit", (e) => {
      e.preventDefault();
      clearTimeout(state.searchDebounceTimer);
      executeSearch(dom.searchInput.value, true);
    });

    // Find my movie CTA
    dom.findMyMovieBtn.addEventListener("click", () => {
      const quizSection = document.getElementById("quiz-section");
      if (quizSection) {
        quizSection.scrollIntoView({
          behavior: CineMatchAnimations.prefersReducedMotion() ? "auto" : "smooth",
          block: "start"
        });
      }
      const firstPill = dom.moodPills.querySelector("button");
      if (firstPill) {
        setTimeout(() => firstPill.focus({ preventScroll: true }), 250);
      }
    });

    // Quiz selects & form
    dom.quizLanguage.addEventListener("change", () => {
      state.quiz.language = dom.quizLanguage.value;
      updateQuizSummaryText();
    });
    dom.quizEra.addEventListener("change", () => {
      state.quiz.eraId = dom.quizEra.value;
      updateQuizSummaryText();
    });
    dom.quizRating.addEventListener("change", () => {
      state.quiz.minRating = dom.quizRating.value;
      updateQuizSummaryText();
    });
    dom.quizResetBtn.addEventListener("click", resetQuizFilters);
    dom.quizForm.addEventListener("submit", handleQuizSubmit);
    dom.clearResultsBtn.addEventListener("click", clearResultsSection);

    // Row horizontal scroll buttons
    document.querySelectorAll("[data-scroll-row]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const track = document.getElementById(btn.dataset.scrollRow);
        if (!track) return;
        const dir = Number(btn.dataset.dir || 1);
        const amount = Math.max(track.clientWidth * 0.78, 320);
        track.scrollBy({
          left: dir * amount,
          behavior: CineMatchAnimations.prefersReducedMotion() ? "auto" : "smooth"
        });
      });
    });

    // Watchlist actions
    dom.clearWatchlistBtn.addEventListener("click", () => {
      state.watchlist = [];
      saveWatchlist();
      syncWatchlistUI();
      showToast("Watchlist cleared");
    });

    // Movie Details Modal
    dom.modalCloseBtn.addEventListener("click", closeMovieModal);
    dom.movieModal.addEventListener("click", (e) => {
      if (e.target === dom.movieModal) closeMovieModal();
    });
    dom.modalWatchlistBtn.addEventListener("click", () => {
      if (state.currentModalMovie) {
        toggleWatchlist(state.currentModalMovie);
      }
    });
    dom.modalJumpWatchBtn.addEventListener("click", (e) => {
      e.preventDefault();
      const target = document.getElementById("modal-watch-section");
      if (target) {
        target.scrollIntoView({
          behavior: CineMatchAnimations.prefersReducedMotion() ? "auto" : "smooth",
          block: "start"
        });
      }
    });
    dom.watchCountrySelect.addEventListener("change", () => {
      state.watchRegion = dom.watchCountrySelect.value;
      try {
        localStorage.setItem(
          CINEMATCH_CONFIG.STORAGE_KEYS.WATCH_REGION,
          state.watchRegion
        );
      } catch {
        // ignore
      }
      if (state.currentModalMovie) {
        renderWatchProviders(state.currentModalMovie);
      }
    });

    // Global keyboard listeners (Escape + modal focus trap)
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (!dom.apiKeyModal.hidden) {
          closeApiKeyModal();
        } else if (!dom.movieModal.hidden) {
          closeMovieModal();
        } else if (!dom.mobileNavDrawer.hidden) {
          toggleMobileMenu(false);
        }
      }
      trapModalFocus(dom.movieModal, e);
      trapModalFocus(dom.apiKeyModal, e);
    });

    // Tap outside movie card clears mobile preview state
    document.addEventListener("click", (e) => {
      if (!e.target.closest(".movie-card")) {
        document.querySelectorAll(".movie-card.is-previewed").forEach((c) => {
          c.classList.remove("is-previewed");
        });
      }
    });
  }

  function init() {
    cacheDom();
    loadWatchlist();
    populateCountrySelector();
    bindEvents();
    syncWatchlistUI();
    loadInitialCatalog();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
