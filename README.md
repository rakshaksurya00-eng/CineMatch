# CineMatch

A responsive, zero-build movie recommendation and OTT discovery web application built with **HTML, CSS, and vanilla JavaScript**, powered by the live **TMDB API** and **JustWatch** streaming availability.

- **Live Demo:** [cinematchbyrakshak.netlify.app](https://cinematchbyrakshak.netlify.app/)
- **Author:** Rakshak MK

---

## Features
- **Hero & Debounced Live Search:** Slowly scrolling TMDB film-poster backdrop, debounced search (`AbortController` for stale requests), and a **Find my movie** jump-to-quiz CTA.
- **3-Step Flow:** Clear *Choose Your Taste → Get Matched → Watch on OTT* overview.
- **Taste & Mood Matcher Quiz:** Combines Mood (mapped to TMDB genres), Genre, Language, Release Era, and Minimum Rating with smart fallbacks and a **"Why we picked this"** rationale on every match.
- **Curated Discovery Rows:** Weekly **Trending**, **Top Rated**, and **Indian Cinema Spotlight** rows.
- **Rich Movie Details Popup:** Poster, official YouTube trailer (with fallback link), top cast, runtime, overview, similar recommendations, and **Where to Watch** OTT links.
- **OTT Platform Availability (JustWatch via TMDB):** Defaults to **India (`IN`)** with a multi-country selector, grouped by **Stream**, **Rent**, and **Buy**, linking to platform search pages (or TMDB's watch page when no direct search URL exists).
- **Local Watchlist:** Persistent browser `localStorage` watchlist with card and modal toggles.
- **Accessible & Motion-Aware:** Keyboard navigation, focus-trapped modals, mobile first-tap preview / desktop hover preview, and full `prefers-reduced-motion` support.

---

## Project Structure

```text
cinematch/
├── index.html          # Semantic markup, sections, and accessible modals
├── css/
│   └── styles.css      # Dark cinematic theme, responsive layout, and animations
├── js/
│   ├── config.js       # TMDB key config, mood/era/language mappings, OTT URLs
│   ├── api.js          # TMDB v3 REST client with error handling & genre cache
│   ├── animations.js   # Hero marquee, scroll reveal, 3D hover tilt, reduced motion
│   └── app.js          # Quiz logic, search, cards, OTT modal, and watchlist
├── LICENSE             # MIT License
└── README.md
```

---

## Getting Started

### 1. Get a Free TMDB API Key
1. Sign up or log in at [themoviedb.org](https://www.themoviedb.org/).
2. Go to **Settings → API** ([themoviedb.org/settings/api](https://www.themoviedb.org/settings/api)) and generate a free Developer key.
3. Open [`js/config.js`](js/config.js) and paste your TMDB v3 API key (or v4 Read Access Token) into `TMDB_API_KEY`:
   ```js
   const CINEMATCH_CONFIG = {
     TMDB_API_KEY: "your_tmdb_api_key_here",
     ...
   };
   ```
   *(You can also enter a key directly in the browser via the **API Key** button in the header, which stores it in `localStorage`.)*

### 2. Run Locally (No Build Step)
```bash
# Using Node.js
npx serve .

# Or using Python
python -m http.server 5500
```
Then open `http://localhost:5500` in your browser.

---

## Deploying for Free
Since CineMatch has no build step, deploy the folder directly to any static host:
- **Netlify:** Drag and drop the folder at [app.netlify.com/drop](https://app.netlify.com/drop) or run `netlify deploy --prod`.
- **GitHub Pages:** Enable **Settings → Pages** from `main` (`/root`).
- **Cloudflare Pages / Vercel:** Deploy the root directory with no build command and output directory `.`.

---

## Credits
- Film metadata, posters, trailers, cast, and ratings provided by [TMDB](https://www.themoviedb.org/). *This product uses the TMDB API but is not endorsed or certified by TMDB.*
- Streaming, rent, and buy availability data powered by [JustWatch](https://www.justwatch.com/) via TMDB Watch Providers.
