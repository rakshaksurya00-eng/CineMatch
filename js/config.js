/* ==========================================================================
   CineMatch Configuration
   ========================================================================== */

const CINEMATCH_CONFIG = {
  // =========================================================================
  // 1) GET YOUR FREE KEY: https://www.themoviedb.org/settings/api
  // 2) PASTE YOUR TMDB v3 API KEY BETWEEN THE QUOTES BELOW:
  // =========================================================================
  TMDB_API_KEY: "",

  TMDB_BASE_URL: "https://api.themoviedb.org/3",
  TMDB_IMAGE_BASE: "https://image.tmdb.org/t/p",
  DEFAULT_WATCH_REGION: "IN",
  STORAGE_KEYS: {
    API_KEY_OVERRIDE: "cinematch_tmdb_api_key",
    WATCHLIST: "cinematch_watchlist_v1",
    WATCH_REGION: "cinematch_watch_region_v1"
  }
};

/**
 * Mood options mapped directly to TMDB Genre IDs:
 * 12 Adventure, 14 Fantasy, 16 Animation, 18 Drama, 27 Horror, 28 Action,
 * 35 Comedy, 36 History, 53 Thriller, 80 Crime, 99 Documentary,
 * 878 Sci-Fi, 9648 Mystery, 10402 Music, 10749 Romance, 10751 Family, 10752 War
 */
const MOOD_OPTIONS = [
  { id: "any", label: "Any Mood", genres: [] },
  { id: "feel_good", label: "Feel-Good & Warm", genres: [35, 10751, 10402, 16] },
  { id: "thrilling", label: "Edge-of-Seat Thrilling", genres: [53, 28, 9648, 80] },
  { id: "mind_bending", label: "Mind-Bending", genres: [878, 9648, 53] },
  { id: "emotional", label: "Deeply Emotional", genres: [18, 10749] },
  { id: "dark_gritty", label: "Dark & Gritty", genres: [80, 27, 53, 10752] },
  { id: "epic", label: "Epic & Adventurous", genres: [12, 14, 28] },
  { id: "laugh", label: "Laugh Out Loud", genres: [35] },
  { id: "thoughtful", label: "Thought-Provoking", genres: [99, 36, 18] }
];

const LANGUAGE_OPTIONS = [
  { code: "any", label: "Any Language" },
  { code: "en", label: "English" },
  { code: "hi", label: "Hindi" },
  { code: "ta", label: "Tamil" },
  { code: "te", label: "Telugu" },
  { code: "ml", label: "Malayalam" },
  { code: "kn", label: "Kannada" },
  { code: "bn", label: "Bengali" },
  { code: "mr", label: "Marathi" },
  { code: "ko", label: "Korean" },
  { code: "ja", label: "Japanese" },
  { code: "fr", label: "French" },
  { code: "es", label: "Spanish" }
];

const ERA_OPTIONS = [
  { id: "any", label: "Any Era" },
  { id: "2020s", label: "2020s (2020–Present)", gte: "2020-01-01" },
  { id: "2010s", label: "2010s (2010–2019)", gte: "2010-01-01", lte: "2019-12-31" },
  { id: "2000s", label: "2000s (2000–2009)", gte: "2000-01-01", lte: "2009-12-31" },
  { id: "1990s", label: "90s Classics (1990–1999)", gte: "1990-01-01", lte: "1999-12-31" },
  { id: "classic", label: "Retro Classics (Before 1990)", lte: "1989-12-31" }
];

const RATING_OPTIONS = [
  { value: "0", label: "Any Rating" },
  { value: "6", label: "6.0+ Good" },
  { value: "7", label: "7.0+ Great" },
  { value: "7.5", label: "7.5+ Acclaimed" },
  { value: "8", label: "8.0+ Masterpiece" }
];

const WATCH_REGIONS = [
  { code: "IN", name: "India" },
  { code: "US", name: "United States" },
  { code: "GB", name: "United Kingdom" },
  { code: "CA", name: "Canada" },
  { code: "AU", name: "Australia" },
  { code: "DE", name: "Germany" },
  { code: "FR", name: "France" },
  { code: "JP", name: "Japan" },
  { code: "SG", name: "Singapore" },
  { code: "AE", name: "United Arab Emirates" }
];

/**
 * Resolves a reliable search URL on the OTT platform for a given movie title.
 * If no reliable search URL exists for that platform, falls back to TMDB's
 * JustWatch-powered watch link.
 */
function buildProviderLaunchUrl(provider, movieTitle, tmdbWatchLink, regionCode) {
  const encodedTitle = encodeURIComponent(movieTitle || "");
  const id = Number(provider && provider.provider_id);
  const name = ((provider && provider.provider_name) || "").toLowerCase();

  // Netflix
  if (id === 8 || id === 1796 || name.includes("netflix")) {
    return {
      url: `https://www.netflix.com/search?q=${encodedTitle}`,
      isPlatformSearch: true
    };
  }

  // Amazon Prime Video / Amazon Video
  if (id === 119 || id === 9 || id === 10 || id === 2100 || name.includes("prime video") || name === "amazon video") {
    return {
      url: `https://www.primevideo.com/search/ref=atv_nb_sr?phrase=${encodedTitle}`,
      isPlatformSearch: true
    };
  }

  // JioHotstar / Disney+ Hotstar (India)
  if (id === 122 || id === 2336 || name.includes("hotstar")) {
    return {
      url: `https://www.hotstar.com/in/explore?search_query=${encodedTitle}`,
      isPlatformSearch: true
    };
  }

  // Disney+
  if (id === 337 || name === "disney plus" || name === "disney+") {
    return {
      url: `https://www.disneyplus.com/search?q=${encodedTitle}`,
      isPlatformSearch: true
    };
  }

  // JioCinema
  if (id === 220 || name.includes("jiocinema")) {
    return {
      url: `https://www.jiocinema.com/search/${encodedTitle}`,
      isPlatformSearch: true
    };
  }

  // SonyLIV
  if (id === 237 || name.includes("sonyliv")) {
    return {
      url: `https://www.sonyliv.com/search?query=${encodedTitle}`,
      isPlatformSearch: true
    };
  }

  // ZEE5
  if (id === 232 || name.includes("zee5")) {
    return {
      url: `https://www.zee5.com/search?q=${encodedTitle}`,
      isPlatformSearch: true
    };
  }

  // Apple TV / Apple TV+
  if (id === 2 || id === 350 || name.includes("apple tv")) {
    return {
      url: `https://tv.apple.com/search?term=${encodedTitle}`,
      isPlatformSearch: true
    };
  }

  // Google Play Movies
  if (id === 3 || name.includes("google play")) {
    return {
      url: `https://play.google.com/store/search?q=${encodedTitle}&c=movies`,
      isPlatformSearch: true
    };
  }

  // YouTube / YouTube Movies
  if (id === 192 || id === 188 || name.includes("youtube")) {
    return {
      url: `https://www.youtube.com/results?search_query=${encodedTitle}+movie`,
      isPlatformSearch: true
    };
  }

  // MUBI
  if (id === 11 || name.includes("mubi")) {
    return {
      url: `https://mubi.com/en/search/films?query=${encodedTitle}`,
      isPlatformSearch: true
    };
  }

  // Hulu
  if (id === 15 || name === "hulu") {
    return {
      url: `https://www.hulu.com/search?q=${encodedTitle}`,
      isPlatformSearch: true
    };
  }

  // Max / HBO Max
  if (id === 1899 || name === "max" || name.includes("hbo")) {
    return {
      url: `https://play.max.com/search?q=${encodedTitle}`,
      isPlatformSearch: true
    };
  }

  // Crunchyroll
  if (id === 283 || name.includes("crunchyroll")) {
    return {
      url: `https://www.crunchyroll.com/search?q=${encodedTitle}`,
      isPlatformSearch: true
    };
  }

  // Plex
  if (id === 538 || name === "plex") {
    return {
      url: `https://watch.plex.tv/search?q=${encodedTitle}`,
      isPlatformSearch: true
    };
  }

  // Fallback to TMDB's official watch page link (powered by JustWatch)
  return {
    url: tmdbWatchLink || "https://www.themoviedb.org/",
    isPlatformSearch: false
  };
}

function getActiveTmdbApiKey() {
  const configured = (CINEMATCH_CONFIG.TMDB_API_KEY || "").trim();
  if (configured) return configured;

  try {
    return (localStorage.getItem(CINEMATCH_CONFIG.STORAGE_KEYS.API_KEY_OVERRIDE) || "").trim();
  } catch {
    return "";
  }
}
