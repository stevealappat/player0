/**
 * ============================================
 * UI Features Module
 * ============================================
 *
 * Provides optional UI features:
 * - Album art blur background
 * - Dynamic colors from album art
 * - Smooth view transitions
 * - Context menus
 * - Search filter pills
 * - Similar songs suggestions
 * - Activity heatmap
 * - Top cards
 * - Mini player
 * - Swipe gestures
 * - Toast notifications
 */

import { AppState } from "../state.js";
import { songCoverUrl } from "../api.js";
import { escapeHtml } from "../utils.js";

// Helper to get cover URL
const API = {
  getCoverUrl: (songId) => songCoverUrl(songId),
};

// ============================================
// Album Art Blur Background
// ============================================
export function initBlurBackground() {
  const blurBg = document.createElement("div");
  blurBg.className = "album-blur-bg";
  document.body.prepend(blurBg);

  // Update blur background when song changes
  document.addEventListener("songChanged", (e) => {
    const song = e.detail;
    if (song && song.id) {
      const coverUrl = API.getCoverUrl(song.id);
      blurBg.style.setProperty("--album-bg-image", `url('${coverUrl}')`);
      blurBg.classList.add("has-image");
    } else {
      blurBg.classList.remove("has-image");
    }
  });
}

// ============================================
// Dynamic Colors from Album Art
// ============================================
let colorWorker = null;

export function extractDominantColors(imageUrl) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "Anonymous";

    img.onload = () => {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");

      // Sample at small size for performance
      canvas.width = 50;
      canvas.height = 50;
      ctx.drawImage(img, 0, 0, 50, 50);

      try {
        const imageData = ctx.getImageData(0, 0, 50, 50).data;
        const colors = analyzeColors(imageData);
        resolve(colors);
      } catch (e) {
        resolve({
          primary: "rgb(248, 250, 252)",
          secondary: "rgb(161, 161, 170)",
          tertiary: "rgb(113, 113, 122)",
        });
      }
    };

    img.onerror = () => {
      resolve({
        primary: "rgb(248, 250, 252)",
        secondary: "rgb(161, 161, 170)",
        tertiary: "rgb(113, 113, 122)",
      });
    };

    img.src = imageUrl;
  });
}

function analyzeColors(imageData) {
  const colorCounts = {};

  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
  const toRgbString = (c) =>
    `rgb(${Math.round(c.r)}, ${Math.round(c.g)}, ${Math.round(c.b)})`;
  const luminance = (c) => (c.r * 299 + c.g * 587 + c.b * 114) / 1000;

  // Convert RGB to HSL to boost saturation and ensure bright, popping colors
  const rgbToHsl = ({ r, g, b }) => {
    r /= 255;
    g /= 255;
    b /= 255;
    const max = Math.max(r, g, b),
      min = Math.min(r, g, b);
    let h,
      s,
      l = (max + min) / 2;
    if (max === min) {
      h = s = 0;
    } else {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case r:
          h = (g - b) / d + (g < b ? 6 : 0);
          break;
        case g:
          h = (b - r) / d + 2;
          break;
        case b:
          h = (r - g) / d + 4;
          break;
      }
      h /= 6;
    }
    return { h, s, l };
  };

  const hslToRgb = ({ h, s, l }) => {
    let r, g, b;
    if (s === 0) {
      r = g = b = l;
    } else {
      const hue2rgb = (p, q, t) => {
        if (t < 0) t += 1;
        if (t > 1) t -= 1;
        if (t < 1 / 6) return p + (q - p) * 6 * t;
        if (t < 1 / 2) return q;
        if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
        return p;
      };
      const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
      const p = 2 * l - q;
      r = hue2rgb(p, q, h + 1 / 3);
      g = hue2rgb(p, q, h);
      b = hue2rgb(p, q, h - 1 / 3);
    }
    return {
      r: Math.round(r * 255),
      g: Math.round(g * 255),
      b: Math.round(b * 255),
    };
  };

  // Make colors pop: high saturation, medium-high lightness
  const makePopping = (c) => {
    const hsl = rgbToHsl(c);
    hsl.s = Math.max(0.75, Math.min(1.0, hsl.s * 1.5)); // Boost saturation
    hsl.l = Math.max(0.48, Math.min(0.68, hsl.l)); // Keep vibrant & readable
    return hslToRgb(hsl);
  };

  const distance = (a, b) => {
    const dr = a.r - b.r;
    const dg = a.g - b.g;
    const db = a.b - b.b;
    return Math.sqrt(dr * dr + dg * dg + db * db);
  };

  for (let i = 0; i < imageData.length; i += 4) {
    const r = imageData[i];
    const g = imageData[i + 1];
    const b = imageData[i + 2];

    // Skip very dark or dull grayscale
    const maxVal = Math.max(r, g, b);
    const minVal = Math.min(r, g, b);
    const saturation = maxVal === 0 ? 0 : (maxVal - minVal) / maxVal;
    const brightness = (r + g + b) / 3;

    if (brightness < 40 || brightness > 235 || saturation < 0.15) continue;

    // Quantize
    const qr = Math.round(r / 24) * 24;
    const qg = Math.round(g / 24) * 24;
    const qb = Math.round(b / 24) * 24;

    const key = `${qr},${qg},${qb}`;
    // Give weight to higher saturation
    colorCounts[key] = (colorCounts[key] || 0) + (1 + saturation);
  }

  // Sort by weighted frequency
  const sortedColors = Object.entries(colorCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([color]) => {
      const [r, g, b] = color.split(",").map(Number);
      return { r, g, b };
    });

  if (sortedColors.length === 0) {
    return {
      primary: "rgb(255, 230, 0)",
      secondary: "rgb(255, 82, 56)",
      tertiary: "rgb(0, 229, 255)",
    };
  }

  const primaryRaw = sortedColors[0];
  const pickDistinct = (candidates, against, minDist) => {
    for (const c of candidates) {
      if (against.every((a) => distance(c, a) >= minDist)) return c;
    }
    return null;
  };

  const secondaryRaw =
    pickDistinct(sortedColors, [primaryRaw], 60) ||
    sortedColors[1] ||
    primaryRaw;
  const tertiaryRaw =
    pickDistinct(sortedColors, [primaryRaw, secondaryRaw], 60) ||
    sortedColors[2] ||
    secondaryRaw;

  const primaryOut = makePopping(primaryRaw);
  const secondaryOut = makePopping(secondaryRaw);
  const tertiaryOut = makePopping(tertiaryRaw);

  return {
    primary: toRgbString(primaryOut),
    secondary: toRgbString(secondaryOut),
    tertiary: toRgbString(tertiaryOut),
  };
}

export function applyDynamicColors(colors) {
  // Settings: allow users to disable dynamic colors.
  try {
    const raw = localStorage.getItem("player0.dynamicColorsEnabled.v1");
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.enabled === false) {
        return;
      }
    }
  } catch {
    // ignore
  }

  const root = document.documentElement;
  root.style.setProperty("--dynamic-primary", colors.primary);
  root.style.setProperty("--dynamic-secondary", colors.secondary);
  root.style.setProperty("--dynamic-tertiary", colors.tertiary);
  root.style.setProperty("--dynamic-accent", colors.primary);
  root.style.setProperty(
    "--dynamic-muted",
    `color-mix(in srgb, ${colors.tertiary} 22%, transparent)`,
  );

  // Don't override global --primary to avoid contrast issues
  // Instead use dedicated dynamic vars that are applied thoughtfully
  document.body.classList.add("dynamic-themed");
}

// ============================================
// View Transitions
// ============================================
export function initViewTransitions() {
  let currentView = null;

  const observer = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      if (mutation.type === "childList" && mutation.addedNodes.length > 0) {
        mutation.addedNodes.forEach((node) => {
          if (
            node.nodeType === 1 &&
            node.classList?.contains("view-container")
          ) {
            node
              .querySelectorAll(".album-card, .artist-item, .playlist-card")
              .forEach((item, i) => {
                item.style.animationDelay = `${Math.min(i * 0.03, 0.3)}s`;
              });
          }
        });
      }
    });
  });

  const mainContent = document.querySelector(".main-content");
  if (mainContent) {
    observer.observe(mainContent, { childList: true, subtree: true });
  }
}

// ============================================
// Context Menu
// ============================================
let activeContextMenu = null;

export function showContextMenu(x, y, items) {
  hideContextMenu();

  const menu = document.createElement("div");
  menu.className = "context-menu";

  items.forEach((item) => {
    if (item.separator) {
      const sep = document.createElement("div");
      sep.className = "context-menu-separator";
      menu.appendChild(sep);
    } else {
      const btn = document.createElement("button");
      btn.className = "context-menu-item";
      btn.innerHTML = `
        ${item.icon ? `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">${item.icon}</svg>` : ""}
        <span>${item.label}</span>
      `;
      btn.onclick = () => {
        hideContextMenu();
        item.action?.();
      };
      menu.appendChild(btn);
    }
  });

  document.body.appendChild(menu);
  activeContextMenu = menu;

  // Position menu
  const rect = menu.getBoundingClientRect();
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;

  // Mobile: bottom sheet style
  if (viewportWidth <= 700) {
    menu.style.left = "0";
    menu.style.bottom = "0";
    menu.style.top = "auto";

    // Add backdrop
    const backdrop = document.createElement("div");
    backdrop.className = "context-menu-backdrop";
    backdrop.style.cssText =
      "position:fixed;inset:0;background:rgba(0,0,0,0.5);z-index:9999;";
    backdrop.onclick = hideContextMenu;
    document.body.appendChild(backdrop);
    menu._backdrop = backdrop;
  } else {
    // Desktop: position near cursor
    let posX = x;
    let posY = y;

    if (x + rect.width > viewportWidth) {
      posX = viewportWidth - rect.width - 10;
    }
    if (y + rect.height > viewportHeight) {
      posY = viewportHeight - rect.height - 10;
    }

    menu.style.left = `${posX}px`;
    menu.style.top = `${posY}px`;
  }

  // Close on click outside
  setTimeout(() => {
    document.addEventListener("click", handleOutsideClick);
    document.addEventListener("contextmenu", hideContextMenu);
  }, 0);
}

function handleOutsideClick(e) {
  if (activeContextMenu && !activeContextMenu.contains(e.target)) {
    hideContextMenu();
  }
}

export function hideContextMenu() {
  if (activeContextMenu) {
    if (activeContextMenu._backdrop) {
      activeContextMenu._backdrop.remove();
    }
    activeContextMenu.remove();
    activeContextMenu = null;
  }
  document.removeEventListener("click", handleOutsideClick);
  document.removeEventListener("contextmenu", hideContextMenu);
}

export function initContextMenus() {
  document.addEventListener("contextmenu", (e) => {
    // Don't intercept clicks on action buttons, dropdowns, or other interactive elements
    if (
      e.target.closest(
        ".actions-btn, .dropdown, .dropdown-menu, button, a, input, select",
      )
    ) {
      return;
    }

    // Find song row
    const songRow = e.target.closest(".song-row, .queue-item");
    if (!songRow) return;

    e.preventDefault();

    const songId = songRow.dataset.id || songRow.dataset.songId;
    const song = AppState.library?.songs?.find((s) => s.id === songId);

    if (!song) return;

    showContextMenu(e.clientX, e.clientY, [
      {
        label: "Play Now",
        icon: '<polygon points="5 3 19 12 5 21 5 3"/>',
        action: () =>
          document.dispatchEvent(new CustomEvent("playSong", { detail: song })),
      },
      {
        label: "Add to Queue",
        icon: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
        action: () => {
          document.dispatchEvent(
            new CustomEvent("addToQueue", { detail: song }),
          );
          showToast("Added to queue", "success");
        },
      },
      {
        label: "Play Next",
        icon: '<polyline points="13 17 18 12 13 7"/><polyline points="6 17 11 12 6 7"/>',
        action: () => {
          document.dispatchEvent(new CustomEvent("playNext", { detail: song }));
          showToast("Will play next", "success");
        },
      },
      { separator: true },
      {
        label: "Go to Album",
        icon: '<rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>',
        action: () => {
          if (song.album) {
            const albumArtist =
              song.albumArtist || song.artist || "Unknown Artist";
            window.location.hash = `#/album/${encodeURIComponent(albumArtist)}/${encodeURIComponent(song.album)}`;
          }
        },
      },
      {
        label: "Go to Artist",
        icon: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
        action: () => {
          if (song.artist) {
            window.location.hash = `#/artist/${encodeURIComponent(song.artist)}`;
          }
        },
      },
      { separator: true },
      {
        label: "Add to Playlist",
        icon: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>',
        action: () => {
          window.openAddToPlaylistModal?.(song.id);
        },
      },
    ]);
  });
}

// ============================================
// Search Filter Pills
// ============================================
let activeFilters = [];
let filtersContainer = null;

export function initSearchFilters() {
  filtersContainer = document.createElement("div");
  filtersContainer.className = "search-filters-active";
  filtersContainer.style.display = "none";

  const mainContent = document.querySelector(".main-content");
  const contentArea = mainContent?.querySelector(".content-area");
  if (mainContent && contentArea) {
    mainContent.insertBefore(filtersContainer, contentArea);
  }
}

export function addSearchFilter(type, value) {
  // Check if filter already exists
  const exists = activeFilters.find(
    (f) => f.type === type && f.value === value,
  );
  if (exists) return;

  activeFilters.push({ type, value });
  renderFilterPills();

  // Trigger search with filters
  document.dispatchEvent(
    new CustomEvent("searchWithFilters", { detail: activeFilters }),
  );
}

export function removeSearchFilter(type, value) {
  activeFilters = activeFilters.filter(
    (f) => !(f.type === type && f.value === value),
  );
  renderFilterPills();

  document.dispatchEvent(
    new CustomEvent("searchWithFilters", { detail: activeFilters }),
  );
}

export function clearSearchFilters() {
  activeFilters = [];
  renderFilterPills();

  document.dispatchEvent(new CustomEvent("searchWithFilters", { detail: [] }));
}

function renderFilterPills() {
  if (!filtersContainer) return;

  if (activeFilters.length === 0) {
    filtersContainer.style.display = "none";
    return;
  }

  filtersContainer.style.display = "flex";
  filtersContainer.innerHTML = activeFilters
    .map(
      (filter) => `
    <span class="filter-pill">
      <span class="filter-pill-label">${escapeHtml(filter.type)}:</span>
      ${escapeHtml(filter.value)}
      <button class="filter-pill-remove" data-type="${escapeHtml(filter.type)}" data-value="${escapeHtml(filter.value)}">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
        </svg>
      </button>
    </span>
  `,
    )
    .join("");

  // Add remove handlers
  filtersContainer.querySelectorAll(".filter-pill-remove").forEach((btn) => {
    btn.onclick = () => removeSearchFilter(btn.dataset.type, btn.dataset.value);
  });
}

// ============================================
// Similar Songs
// ============================================
export function getSimilarSongs(song, library, limit = 6) {
  if (!song || !library?.songs) return [];

  const scores = library.songs
    .filter((s) => s.id !== song.id)
    .map((s) => {
      let score = 0;

      // Same artist: high score
      if (s.artist === song.artist) score += 5;

      // Same genre
      if (s.genre && song.genre && s.genre === song.genre) score += 3;

      // Same album: medium score
      if (s.album && song.album && s.album === song.album) score += 2;

      // Similar year
      if (s.year && song.year) {
        const yearDiff = Math.abs(s.year - song.year);
        if (yearDiff <= 2) score += 2;
        else if (yearDiff <= 5) score += 1;
      }

      return { song: s, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((item) => item.song);

  return scores;
}

export function renderSimilarSongs(song, container) {
  const similar = getSimilarSongs(song, AppState.library);

  if (similar.length === 0) {
    container.innerHTML = "";
    return;
  }

  container.innerHTML = `
    <div class="similar-songs-section">
      <div class="similar-songs-header">
        <h3 class="similar-songs-title">
          <span class="material-symbols-rounded" aria-hidden="true">auto_awesome</span>
          Similar Songs
        </h3>
        <span class="similar-songs-badge">${similar.length} songs</span>
      </div>
      <div class="similar-songs-grid">
        ${similar
          .map(
            (s) => `
          <div class="similar-song-card" data-id="${s.id}">
            <div class="similar-song-cover-wrap">
              <img class="similar-song-cover" src="${API.getCoverUrl(s.id)}" alt="${escapeHtml(s.title)}" loading="lazy" onerror="this.style.display='none'">
              <div class="similar-song-play-overlay">
                <span class="material-symbols-rounded">play_arrow</span>
              </div>
            </div>
            <div class="similar-song-info">
              <div class="similar-song-title" title="${escapeHtml(s.title)}">${escapeHtml(s.title)}</div>
              <div class="similar-song-artist" title="${escapeHtml(s.artist || "Unknown")}">${escapeHtml(s.artist || "Unknown")}</div>
            </div>
          </div>
        `,
          )
          .join("")}
      </div>
    </div>
  `;

  // Add click handlers
  container.querySelectorAll(".similar-song-card").forEach((card) => {
    card.onclick = () => {
      const songId = card.dataset.id;
      const songData = AppState.library?.songs?.find((s) => s.id === songId);
      if (songData) {
        document.dispatchEvent(
          new CustomEvent("playSong", { detail: songData }),
        );
      }
    };
  });
}

// ============================================
// Activity Heatmap
// ============================================
export function renderActivityHeatmap(container, playHistory = []) {
  const today = new Date();
  const startDate = new Date(today);
  startDate.setDate(startDate.getDate() - 364); // Go back ~1 year

  // Aggregate plays by local date
  const toLocalDateStr = (dt) => {
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, "0");
    const d = String(dt.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  };

  const playsByDate = {};
  playHistory.forEach((play) => {
    const rawTs = play?.timestamp ?? play?.playedAt;
    if (!rawTs) return;
    const dt = new Date(rawTs);
    if (Number.isNaN(dt.getTime())) return;
    const date = toLocalDateStr(dt);
    playsByDate[date] = (playsByDate[date] || 0) + 1;
  });

  // Find max plays for scaling
  const maxPlays = Math.max(1, ...Object.values(playsByDate));

  // Generate weeks
  const weeks = [];
  let currentDate = new Date(startDate);
  currentDate.setHours(0, 0, 0, 0);

  // Align to Sunday
  currentDate.setDate(currentDate.getDate() - currentDate.getDay());

  while (currentDate <= today) {
    const week = [];
    for (let d = 0; d < 7; d++) {
      const dateStr = toLocalDateStr(currentDate);
      const plays = playsByDate[dateStr] || 0;
      const level =
        plays === 0 ? 0 : Math.min(4, Math.ceil((plays / maxPlays) * 4));

      week.push({
        date: dateStr,
        timestamp: currentDate.getTime(),
        plays,
        level,
        isFuture: currentDate > today,
      });

      currentDate.setDate(currentDate.getDate() + 1);
    }
    weeks.push(week);
  }

  // Generate month labels
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];

  container.innerHTML = `
    <div class="activity-heatmap">
      <div class="activity-heatmap-header">
        <h4>Listening Activity</h4>
        <div class="activity-heatmap-legend">
          <span>Less</span>
          <div class="heatmap-legend-cell" data-level="0"></div>
          <div class="heatmap-legend-cell" data-level="1"></div>
          <div class="heatmap-legend-cell" data-level="2"></div>
          <div class="heatmap-legend-cell" data-level="3"></div>
          <div class="heatmap-legend-cell" data-level="4"></div>
          <span>More</span>
        </div>
      </div>
      <div class="heatmap-container">
        <div class="heatmap-day-labels">
          <span>Sun</span>
          <span>Mon</span>
          <span>Tue</span>
          <span>Wed</span>
          <span>Thu</span>
          <span>Fri</span>
          <span>Sat</span>
        </div>
        <div class="heatmap-grid">
          ${weeks
            .map(
              (week) => `
            <div class="heatmap-week">
              ${week
                .map(
                  (day) => `
                <div class="heatmap-cell ${day.isFuture ? "future" : ""}" 
                     data-level="${day.level}" 
                     data-date="${day.date}"
                     data-timestamp="${day.timestamp}"
                     title="${day.date}: ${day.plays} plays">
                </div>
              `,
                )
                .join("")}
            </div>
          `,
            )
            .join("")}
        </div>
      </div>
    </div>
  `;
  // Highlight today in the heatmap
  setTimeout(() => {
    const today = new Date();
    const y = today.getFullYear();
    const m = today.getMonth();
    const d = today.getDate();
    container.querySelectorAll(".heatmap-cell").forEach((cell) => {
      const ts = cell.dataset.timestamp;
      if (!ts) return;
      const date = new Date(Number(ts));
      if (
        date.getFullYear() === y &&
        date.getMonth() === m &&
        date.getDate() === d
      ) {
        cell.classList.add("today");
      }
    });
  }, 0);
}

// ============================================
// Top Artists/Albums Cards
// ============================================
export function renderTopCards(container, { topArtists = [], topAlbums = [] }) {
  const getRankClass = (i) => {
    if (i === 0) return "gold";
    if (i === 1) return "silver";
    if (i === 2) return "bronze";
    return "";
  };

  // Only render sections that have data
  const artistsSection =
    topArtists.length > 0
      ? `
    <div class="stats-section-title">Top Artists</div>
    <div class="top-cards-grid">
      ${topArtists
        .slice(0, 5)
        .map(
          (artist, i) => `
        <div class="top-card" data-type="artist" data-name="${escapeHtml(artist.name)}">
          <span class="top-card-rank ${getRankClass(i)}">${i + 1}</span>
          <div class="top-card-cover-wrap">
            ${artist.cover ? `<img class="top-card-cover" src="${artist.cover}" alt="Artist cover" loading="lazy" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">` : ""}
            <span class="material-symbols-rounded top-card-placeholder" ${artist.cover ? 'style="display: none;"' : ""}>person</span>
          </div>
          <div class="top-card-info">
            <div class="top-card-title">${escapeHtml(artist.name)}</div>
            <div class="top-card-subtitle">${artist.playCount || 0} plays</div>
          </div>
        </div>
      `,
        )
        .join("")}
    </div>
  `
      : "";

  const albumsSection =
    topAlbums.length > 0
      ? `
    <div class="stats-section-title" style="margin-top: 28px;">Top Albums</div>
    <div class="top-cards-grid">
      ${topAlbums
        .slice(0, 5)
        .map(
          (album, i) => `
        <div class="top-card" data-type="album" data-artist="${escapeHtml(album.artist || "")}" data-album="${escapeHtml(album.name || "")}">
          <span class="top-card-rank ${getRankClass(i)}">${i + 1}</span>
          <div class="top-card-cover-wrap">
            ${album.cover ? `<img class="top-card-cover" src="${album.cover}" alt="Album cover" loading="lazy" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">` : ""}
            <span class="material-symbols-rounded top-card-placeholder" ${album.cover ? 'style="display: none;"' : ""}>album</span>
          </div>
          <div class="top-card-info">
            <div class="top-card-title">${escapeHtml(album.name)}</div>
            <div class="top-card-subtitle">${escapeHtml(album.artist)} • ${album.playCount || 0} plays</div>
          </div>
        </div>
      `,
        )
        .join("")}
    </div>
  `
      : "";

  if (!artistsSection && !albumsSection) {
    container.innerHTML = "";
    return;
  }

  container.innerHTML = `
    <div class="top-cards-section">
      ${artistsSection}
      ${albumsSection}
    </div>
  `;

  // Add click handlers
  container.querySelectorAll(".top-card").forEach((card) => {
    card.onclick = () => {
      if (card.dataset.type === "artist") {
        window.location.hash = `#/artist/${encodeURIComponent(card.dataset.name)}`;
      } else if (card.dataset.type === "album") {
        const artist = card.dataset.artist;
        const album = card.dataset.album;
        if (artist && album) {
          window.location.hash = `#/album/${encodeURIComponent(artist)}/${encodeURIComponent(album)}`;
        }
      }
    };
  });
}

// ============================================
// Mini Player
// ============================================
let miniPlayer = null;
let miniPlayerProgress = null;

export function initMiniPlayer() {
  // Create mini player element
  miniPlayer = document.createElement("div");
  miniPlayer.className = "mini-player";
  miniPlayer.innerHTML = `
    <div class="mini-player-progress">
      <div class="mini-player-progress-fill"></div>
    </div>
    <img class="mini-player-artwork" src="" alt="">
    <div class="mini-player-info">
      <div class="mini-player-title">Not Playing</div>
      <div class="mini-player-artist">-</div>
    </div>
    <div class="mini-player-controls">
      <button class="mini-player-btn" data-action="prev">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
          <polygon points="19 20 9 12 19 4 19 20"/>
          <line x1="5" y1="19" x2="5" y2="5" stroke="currentColor" stroke-width="2"/>
        </svg>
      </button>
      <button class="mini-player-btn play-btn" data-action="toggle">
        <svg class="play-icon" width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
          <polygon points="5 3 19 12 5 21 5 3"/>
        </svg>
        <svg class="pause-icon" width="24" height="24" viewBox="0 0 24 24" fill="currentColor" style="display:none">
          <rect x="6" y="4" width="4" height="16"/>
          <rect x="14" y="4" width="4" height="16"/>
        </svg>
      </button>
      <button class="mini-player-btn" data-action="next">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
          <polygon points="5 4 15 12 5 20 5 4"/>
          <line x1="19" y1="5" x2="19" y2="19" stroke="currentColor" stroke-width="2"/>
        </svg>
      </button>
    </div>
  `;

  document.body.appendChild(miniPlayer);
  miniPlayerProgress = miniPlayer.querySelector(".mini-player-progress-fill");

  // Control button handlers
  miniPlayer.querySelectorAll(".mini-player-btn").forEach((btn) => {
    btn.onclick = (e) => {
      e.stopPropagation();
      const action = btn.dataset.action;
      if (action === "toggle") {
        document.dispatchEvent(new CustomEvent("togglePlayPause"));
      } else if (action === "prev") {
        document.dispatchEvent(new CustomEvent("playPrevious"));
      } else if (action === "next") {
        document.dispatchEvent(new CustomEvent("playNext"));
      }
    };
  });

  // Click mini player to show full player
  miniPlayer.onclick = () => {
    document.dispatchEvent(new CustomEvent("showFullPlayer"));
  };

  // Listen for updates
  document.addEventListener("songChanged", (e) => updateMiniPlayer(e.detail));
  document.addEventListener("playStateChanged", (e) =>
    updateMiniPlayerState(e.detail),
  );
  document.addEventListener("progressUpdated", (e) =>
    updateMiniPlayerProgress(e.detail),
  );
}

export function updateMiniPlayer(song) {
  if (!miniPlayer) return;

  if (song) {
    miniPlayer.querySelector(".mini-player-artwork").src = API.getCoverUrl(
      song.id,
    );
    miniPlayer.querySelector(".mini-player-title").textContent =
      song.title || "Unknown";
    miniPlayer.querySelector(".mini-player-artist").textContent =
      song.artist || "Unknown";
    miniPlayer.classList.add("visible");
  } else {
    miniPlayer.classList.remove("visible");
  }
}

export function updateMiniPlayerState(isPlaying) {
  if (!miniPlayer) return;

  const playIcon = miniPlayer.querySelector(".play-icon");
  const pauseIcon = miniPlayer.querySelector(".pause-icon");

  if (isPlaying) {
    playIcon.style.display = "none";
    pauseIcon.style.display = "block";
  } else {
    playIcon.style.display = "block";
    pauseIcon.style.display = "none";
  }
}

export function updateMiniPlayerProgress(progress) {
  if (miniPlayerProgress) {
    miniPlayerProgress.style.width = `${progress * 100}%`;
  }
}

export function showMiniPlayer() {
  if (miniPlayer) miniPlayer.classList.add("visible");
}

export function hideMiniPlayer() {
  if (miniPlayer) miniPlayer.classList.remove("visible");
}

// ============================================
// Swipe Gestures (Mobile)
// ============================================
export function initSwipeGestures() {
  let touchStartX = 0;
  let touchStartY = 0;
  let touchCurrentX = 0;
  let isSwiping = false;

  const playerArea =
    document.querySelector(".now-playing-sidebar") || document.body;

  playerArea.addEventListener(
    "touchstart",
    (e) => {
      if (e.touches.length !== 1) return;

      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
      touchCurrentX = touchStartX;
      isSwiping = false;
    },
    { passive: true },
  );

  playerArea.addEventListener(
    "touchmove",
    (e) => {
      if (e.touches.length !== 1) return;

      touchCurrentX = e.touches[0].clientX;
      const diffX = touchCurrentX - touchStartX;
      const diffY = Math.abs(e.touches[0].clientY - touchStartY);

      // Only horizontal swipe
      if (Math.abs(diffX) > 30 && diffY < 50) {
        isSwiping = true;
      }
    },
    { passive: true },
  );

  playerArea.addEventListener(
    "touchend",
    (e) => {
      if (!isSwiping) return;

      const diffX = touchCurrentX - touchStartX;
      const threshold = 80;

      if (diffX > threshold) {
        // Swipe right: previous track
        document.dispatchEvent(new CustomEvent("playPrevious"));
        showToast("Previous track", "info");
      } else if (diffX < -threshold) {
        // Swipe left: next track
        document.dispatchEvent(new CustomEvent("playNext"));
        showToast("Next track", "info");
      }

      isSwiping = false;
    },
    { passive: true },
  );
}

// ============================================
// Toast Notifications
// ============================================
let toastContainer = null;

export function initToasts() {
  toastContainer = document.createElement("div");
  toastContainer.className = "toast-container";
  document.body.appendChild(toastContainer);
}

export function showToast(message, type = "info", duration = 3000) {
  if (!toastContainer) initToasts();

  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  toast.textContent = message;

  toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.classList.add("toast-out");
    setTimeout(() => toast.remove(), 200);
  }, duration);
}

// ============================================
// Improved Queue Drag
// ============================================
export function initImprovedQueueDrag() {
  const queueList = document.querySelector(".queue-list");
  if (!queueList) return;

  let draggedItem = null;
  let dragOverItem = null;
  let touchDragClone = null;

  // Desktop drag events
  queueList.addEventListener("dragstart", (e) => {
    const item = e.target.closest(".queue-item");
    if (!item) return;

    draggedItem = item;
    item.classList.add("is-dragging");
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", item.dataset.id);
  });

  queueList.addEventListener("dragover", (e) => {
    e.preventDefault();
    const item = e.target.closest(".queue-item");

    if (item && item !== draggedItem) {
      if (dragOverItem) dragOverItem.classList.remove("is-drag-over");
      item.classList.add("is-drag-over");
      dragOverItem = item;
    }
  });

  queueList.addEventListener("dragend", () => {
    if (draggedItem) draggedItem.classList.remove("is-dragging");
    if (dragOverItem) dragOverItem.classList.remove("is-drag-over");
    draggedItem = null;
    dragOverItem = null;
  });

  queueList.addEventListener("drop", (e) => {
    e.preventDefault();

    if (dragOverItem && draggedItem) {
      const fromId = draggedItem.dataset.id;
      const toId = dragOverItem.dataset.id;

      document.dispatchEvent(
        new CustomEvent("reorderQueue", {
          detail: { fromId, toId },
        }),
      );
    }

    if (dragOverItem) dragOverItem.classList.remove("is-drag-over");
  });

  // Touch drag for mobile
  let touchStartY = 0;
  let touchTimeout = null;

  queueList.addEventListener(
    "touchstart",
    (e) => {
      const handle = e.target.closest(".queue-handle");
      if (!handle) return;

      const item = handle.closest(".queue-item");
      if (!item) return;

      touchStartY = e.touches[0].clientY;

      // Long press to start drag
      touchTimeout = setTimeout(() => {
        draggedItem = item;
        item.classList.add("is-touch-dragging");
        queueList.classList.add("is-touch-dragging");

        // Haptic feedback if available
        if (navigator.vibrate) navigator.vibrate(50);
      }, 200);
    },
    { passive: true },
  );

  queueList.addEventListener(
    "touchmove",
    (e) => {
      if (!draggedItem) {
        // Cancel long press if moved before timeout
        if (touchTimeout) {
          clearTimeout(touchTimeout);
          touchTimeout = null;
        }
        return;
      }

      const touch = e.touches[0];
      const targetItem = document
        .elementFromPoint(touch.clientX, touch.clientY)
        ?.closest(".queue-item");

      if (targetItem && targetItem !== draggedItem) {
        if (dragOverItem) dragOverItem.classList.remove("is-drag-over");
        targetItem.classList.add("is-drag-over");
        dragOverItem = targetItem;
      }
    },
    { passive: true },
  );

  queueList.addEventListener(
    "touchend",
    () => {
      if (touchTimeout) {
        clearTimeout(touchTimeout);
        touchTimeout = null;
      }

      if (draggedItem && dragOverItem) {
        const fromId = draggedItem.dataset.id;
        const toId = dragOverItem.dataset.id;

        document.dispatchEvent(
          new CustomEvent("reorderQueue", {
            detail: { fromId, toId },
          }),
        );
      }

      if (draggedItem) draggedItem.classList.remove("is-touch-dragging");
      if (dragOverItem) dragOverItem.classList.remove("is-drag-over");
      queueList.classList.remove("is-touch-dragging");

      draggedItem = null;
      dragOverItem = null;
    },
    { passive: true },
  );
}

// ============================================
// Initialize UI Features
// ============================================
export function initUIFeatures() {
  // Keep UI flat (no album-art blur layer behind the app).
  // This can look like a gradient/overlay even when gradients are removed.
  initViewTransitions();
  initContextMenus();
  initSearchFilters();
  // Skip custom mini player - use existing one
  // initMiniPlayer();
  initSwipeGestures();
  initToasts();

  // Listen for song changes to apply dynamic colors
  document.addEventListener("songChanged", async (e) => {
    const song = e.detail;
    if (song && song.id) {
      // If disabled, make sure any prior session's class isn't sticking.
      try {
        const raw = localStorage.getItem("player0.dynamicColorsEnabled.v1");
        const parsed = raw ? JSON.parse(raw) : null;
        if (parsed && parsed.enabled === false) {
          document.body.classList.remove("dynamic-themed");
          return;
        }
      } catch {
        // ignore
      }

      try {
        const colors = await extractDominantColors(API.getCoverUrl(song.id));
        applyDynamicColors(colors);
      } catch (err) {
        console.log("Could not extract colors:", err);
      }
    }
  });

  document.addEventListener("player0:viewChanged", async (e) => {
    const detail = e?.detail || {};
    if (detail.view !== "albumDetailView") return;

    try {
      const raw = localStorage.getItem("player0.dynamicColorsEnabled.v1");
      const parsed = raw ? JSON.parse(raw) : null;
      if (parsed && parsed.enabled === false) return;
    } catch {
      // ignore
    }

    const cover = document.getElementById("albumDetailCover");
    const src = cover?.getAttribute("src");
    if (!src || src.includes("/assets/default-cover.svg")) return;

    try {
      const colors = await extractDominantColors(src);
      applyDynamicColors(colors);
    } catch (err) {
      console.log("Could not extract album colors:", err);
    }
  });

  console.log("[UI] Initialized optional UI features");
}

export default {
  initUIFeatures,
  initBlurBackground,
  extractDominantColors,
  applyDynamicColors,
  initViewTransitions,
  showContextMenu,
  hideContextMenu,
  initContextMenus,
  addSearchFilter,
  removeSearchFilter,
  clearSearchFilters,
  getSimilarSongs,
  renderSimilarSongs,
  renderActivityHeatmap,
  renderTopCards,
  initMiniPlayer,
  updateMiniPlayer,
  updateMiniPlayerState,
  showMiniPlayer,
  hideMiniPlayer,
  initSwipeGestures,
  showToast,
  initImprovedQueueDrag,
};
