/* ==========================================================================
   CineMatch TMDB API Client
   Uses real TMDB v3 REST API endpoints only.
   ========================================================================== */

class TmdbApiError extends Error {
  constructor(message, code, status = 0) {
    super(message);
    this.name = "TmdbApiError";
    this.code = code; // 'MISSING_KEY' | 'INVALID_KEY' | 'RATE_LIMIT' | 'NETWORK' | 'HTTP_ERROR'
    this.status = status;
  }
}

const CineMatchApi = (() => {
  let cachedGenres = null; // Array<{ id, name }>
  let genreMap = new Map(); // id -> name

  function getImageUrl(path, size = "w500") {
    if (!path) return "";
    return `${CINEMATCH_CONFIG.TMDB_IMAGE_BASE}/${size}${path}`;
  }

  async function request(endpoint, params = {}, options = {}) {
    const apiKey = getActiveTmdbApiKey();
    if (!apiKey) {
      throw new TmdbApiError(
        "TMDB API key is missing. Add your v3 key in js/config.js or via the API Key setup button.",
        "MISSING_KEY",
        0
      );
    }

    const url = new URL(`${CINEMATCH_CONFIG.TMDB_BASE_URL}${endpoint}`);
    const headers = { Accept: "application/json" };

    // Support both TMDB v3 API keys (?api_key=) and v4 Read Access Tokens (Bearer JWT)
    if (apiKey.startsWith("eyJ")) {
      headers.Authorization = `Bearer ${apiKey}`;
    } else {
      url.searchParams.set("api_key", apiKey);
    }

    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, String(value));
      }
    });

    let response;
    try {
      response = await fetch(url.toString(), {
        signal: options.signal,
        headers
      });
    } catch (err) {
      if (err && err.name === "AbortError") {
        throw err;
      }
      throw new TmdbApiError(
        "Network error while contacting TMDB. Please check your internet connection.",
        "NETWORK",
        0
      );
    }

    if (!response.ok) {
      if (response.status === 401) {
        throw new TmdbApiError(
          "Your TMDB API key appears invalid or revoked (HTTP 401). Please verify your v3 API key.",
          "INVALID_KEY",
          401
        );
      }
      if (response.status === 429) {
        throw new TmdbApiError(
          "TMDB rate limit reached (HTTP 429). Please wait a few seconds and try again.",
          "RATE_LIMIT",
          429
        );
      }
      throw new TmdbApiError(
        `TMDB request failed (HTTP ${response.status}).`,
        "HTTP_ERROR",
        response.status
      );
    }

    return response.json();
  }

  async function fetchGenres() {
    if (cachedGenres) return cachedGenres;
    const data = await request("/genre/movie/list", { language: "en-US" });
    cachedGenres = Array.isArray(data.genres) ? data.genres : [];
    genreMap = new Map(cachedGenres.map((g) => [g.id, g.name]));
    return cachedGenres;
  }

  function getGenreNames(genreIds = []) {
    return genreIds
      .map((id) => genreMap.get(id))
      .filter(Boolean);
  }

  function getGenreNameById(id) {
    return genreMap.get(Number(id)) || "";
  }

  async function fetchTrendingMovies() {
    const data = await request("/trending/movie/week", { language: "en-US" });
    return Array.isArray(data.results) ? data.results : [];
  }

  async function fetchTopRatedMovies() {
    const data = await request("/movie/top_rated", { language: "en-US", page: 1 });
    return Array.isArray(data.results) ? data.results : [];
  }

  async function fetchIndianCinemaMovies() {
    const data = await request("/discover/movie", {
      with_origin_country: "IN",
      sort_by: "popularity.desc",
      include_adult: "false",
      "vote_count.gte": 40,
      page: 1
    });
    return Array.isArray(data.results) ? data.results : [];
  }

  async function searchMovies(query, signal) {
    const clean = (query || "").trim();
    if (!clean) return [];
    const data = await request(
      "/search/movie",
      {
        query: clean,
        include_adult: "false",
        language: "en-US",
        page: 1
      },
      { signal }
    );
    return Array.isArray(data.results) ? data.results : [];
  }

  /**
   * Converts quiz selections into TMDB /discover/movie filters.
   * Returns { results, broadenedNote }
   */
  async function discoverByQuiz(filters) {
    const { moodId, genreId, language, eraId, minRating } = filters;

    const moodObj = MOOD_OPTIONS.find((m) => m.id === moodId) || MOOD_OPTIONS[0];
    const eraObj = ERA_OPTIONS.find((e) => e.id === eraId) || ERA_OPTIONS[0];
    const minRatingNum = Number(minRating || 0);

    const baseParams = {
      include_adult: "false",
      include_video: "false",
      language: "en-US",
      sort_by: minRatingNum >= 7.5 ? "vote_average.desc" : "popularity.desc",
      page: 1
    };

    if (language && language !== "any") {
      baseParams.with_original_language = language;
    }

    if (eraObj.gte) {
      baseParams["primary_release_date.gte"] = eraObj.gte;
    }
    if (eraObj.lte) {
      baseParams["primary_release_date.lte"] = eraObj.lte;
    }

    if (minRatingNum > 0) {
      baseParams["vote_average.gte"] = minRatingNum;
      // Avoid 1-vote outliers unless regional niche query needs broadening
      baseParams["vote_count.gte"] = language && language !== "en" && language !== "any" ? 20 : 80;
    } else {
      baseParams["vote_count.gte"] = 15;
    }

    const numericGenre = genreId && genreId !== "any" ? Number(genreId) : null;
    const moodGenres = moodObj.genres || [];
    let broadenedNote = "";

    // Build genre parameter from mood + specific genre
    if (numericGenre && moodGenres.length > 0) {
      if (moodGenres.includes(numericGenre)) {
        baseParams.with_genres = String(numericGenre);
      } else {
        baseParams.with_genres = `${numericGenre},${moodGenres[0]}`;
      }
    } else if (numericGenre) {
      baseParams.with_genres = String(numericGenre);
    } else if (moodGenres.length > 0) {
      baseParams.with_genres = moodGenres.join("|");
    }

    let data = await request("/discover/movie", baseParams);
    let results = Array.isArray(data.results) ? data.results : [];

    // Fallback 1: If strict Genre + Mood returned fewer than 4 results, keep chosen Genre and prioritize mood matches
    if (results.length < 4 && numericGenre && moodGenres.length > 0 && !moodGenres.includes(numericGenre)) {
      const relaxedParams = { ...baseParams, with_genres: String(numericGenre) };
      const relaxedData = await request("/discover/movie", relaxedParams);
      const relaxedResults = Array.isArray(relaxedData.results) ? relaxedData.results : [];
      if (relaxedResults.length > results.length) {
        const moodSet = new Set(moodGenres);
        results = relaxedResults.sort((a, b) => {
          const aMatch = (a.genre_ids || []).some((id) => moodSet.has(id)) ? 1 : 0;
          const bMatch = (b.genre_ids || []).some((id) => moodSet.has(id)) ? 1 : 0;
          return bMatch - aMatch;
        });
        broadenedNote = `Showing top ${getGenreNameById(numericGenre) || "genre"} picks (broadened mood overlap for more choices).`;
      }
    }

    // Fallback 2: If regional language or older era returned 0 due to vote_count.gte, retry with vote_count.gte = 1
    if (results.length === 0 && baseParams["vote_count.gte"] > 1) {
      const lowVoteParams = { ...baseParams, "vote_count.gte": 1 };
      const retryData = await request("/discover/movie", lowVoteParams);
      results = Array.isArray(retryData.results) ? retryData.results : [];
      if (results.length > 0 && !broadenedNote) {
        broadenedNote = "Included lesser-known titles with fewer TMDB votes to match all your filters.";
      }
    }

    return {
      results: results.slice(0, 20),
      broadenedNote
    };
  }

  async function fetchMovieDetails(movieId) {
    return request(`/movie/${movieId}`, {
      language: "en-US",
      append_to_response: "videos,credits,recommendations,similar,watch/providers"
    });
  }

  function clearCache() {
    cachedGenres = null;
    genreMap = new Map();
  }

  return {
    getImageUrl,
    fetchGenres,
    getGenreNames,
    getGenreNameById,
    fetchTrendingMovies,
    fetchTopRatedMovies,
    fetchIndianCinemaMovies,
    searchMovies,
    discoverByQuiz,
    fetchMovieDetails,
    clearCache
  };
})();
