/* ==========================================================================
   CineMatch Animations
   1. Hero slowly moving film-poster background
   2. Cards fade & slide in on scroll + 3D tilt on hover
   3. Film-reel loader (CSS + reduced-motion aware)
   ========================================================================== */

const CineMatchAnimations = (() => {
  const reducedMotionQuery =
    typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)")
      : null;

  const hoverCapableQuery =
    typeof window.matchMedia === "function"
      ? window.matchMedia("(hover: hover) and (pointer: fine)")
      : null;

  let revealObserver = null;

  function prefersReducedMotion() {
    return Boolean(reducedMotionQuery && reducedMotionQuery.matches);
  }

  function supportsHoverTilt() {
    return !prefersReducedMotion() && Boolean(hoverCapableQuery && hoverCapableQuery.matches);
  }

  function ensureRevealObserver() {
    if (revealObserver) return revealObserver;

    if (typeof IntersectionObserver !== "function") {
      return null;
    }

    revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -24px 0px" }
    );

    return revealObserver;
  }

  function registerRevealCard(card, index = 0) {
    if (!card) return;
    card.classList.add("reveal-card");

    if (prefersReducedMotion()) {
      card.classList.add("is-visible");
      return;
    }

    const delayMs = Math.min(index % 8, 7) * 45;
    card.style.transitionDelay = `${delayMs}ms`;

    const observer = ensureRevealObserver();
    if (observer) {
      observer.observe(card);
    } else {
      card.classList.add("is-visible");
    }
  }

  function attachCardTilt(card) {
    if (!card) return;

    const resetTilt = () => {
      card.style.setProperty("--rx", "0deg");
      card.style.setProperty("--ry", "0deg");
    };

    card.addEventListener("mousemove", (event) => {
      if (!supportsHoverTilt()) return;
      const rect = card.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      const relX = (event.clientX - rect.left) / rect.width - 0.5;
      const relY = (event.clientY - rect.top) / rect.height - 0.5;

      // Subtle, tasteful 3D tilt (max ~6deg)
      const rotateY = (relX * 11).toFixed(2);
      const rotateX = (-relY * 11).toFixed(2);

      card.style.setProperty("--rx", `${rotateX}deg`);
      card.style.setProperty("--ry", `${rotateY}deg`);
    });

    card.addEventListener("mouseleave", resetTilt);
    card.addEventListener("blur", resetTilt);
  }

  /**
   * Animation 1: Populates the hero background marquee with real TMDB posters
   * (or neutral cinema film frames if TMDB data isn't loaded yet).
   */
  function renderHeroBackdrop(marqueeEl, movies = []) {
    if (!marqueeEl) return;
    marqueeEl.innerHTML = "";

    const validPosters = movies
      .filter((m) => m && m.poster_path)
      .map((m) => ({
        src: CineMatchApi.getImageUrl(m.poster_path, "w342"),
        title: m.title || ""
      }));

    const buildRow = (items, directionClass) => {
      const row = document.createElement("div");
      row.className = `poster-marquee-row ${directionClass}`;

      // Duplicate items twice so translate3d(-50%) loops seamlessly
      const sequence = [...items, ...items];
      sequence.forEach((item) => {
        const tile = document.createElement("div");
        tile.className = "marquee-poster-tile";

        if (item && item.src) {
          const img = document.createElement("img");
          img.src = item.src;
          img.alt = "";
          img.loading = "lazy";
          img.decoding = "async";
          tile.appendChild(img);
        } else {
          const placeholder = document.createElement("div");
          placeholder.className = "marquee-frame-placeholder";
          tile.appendChild(placeholder);
        }
        row.appendChild(tile);
      });

      return row;
    };

    if (validPosters.length >= 6) {
      const half = Math.ceil(validPosters.length / 2);
      const rowOneItems = validPosters.slice(0, half);
      const rowTwoItems = validPosters.slice(half);
      // Ensure enough tiles to exceed wide viewports
      while (rowOneItems.length < 10) rowOneItems.push(...validPosters.slice(0, half));
      while (rowTwoItems.length < 10) rowTwoItems.push(...validPosters.slice(half));

      marqueeEl.appendChild(buildRow(rowOneItems, "row-forward"));
      marqueeEl.appendChild(buildRow(rowTwoItems, "row-reverse"));
      marqueeEl.appendChild(buildRow([...rowOneItems].reverse(), "row-forward"));
    } else {
      const neutralFrames = Array.from({ length: 12 }, () => null);
      marqueeEl.appendChild(buildRow(neutralFrames, "row-forward"));
      marqueeEl.appendChild(buildRow(neutralFrames, "row-reverse"));
      marqueeEl.appendChild(buildRow(neutralFrames, "row-forward"));
    }
  }

  if (reducedMotionQuery && typeof reducedMotionQuery.addEventListener === "function") {
    reducedMotionQuery.addEventListener("change", () => {
      if (prefersReducedMotion()) {
        document.querySelectorAll(".reveal-card").forEach((el) => {
          el.classList.add("is-visible");
        });
        document.querySelectorAll(".movie-card").forEach((el) => {
          el.style.setProperty("--rx", "0deg");
          el.style.setProperty("--ry", "0deg");
        });
      }
    });
  }

  return {
    prefersReducedMotion,
    registerRevealCard,
    attachCardTilt,
    renderHeroBackdrop
  };
})();
