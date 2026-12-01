import { escapeHtml } from "./utils.js";

export function renderArtists(artists, onArtistClick) {
  const container = document.getElementById("artistList");
  if (!container) return;
  container.innerHTML = "";
  if (artists.length === 0) {
    container.innerHTML = `<div class="empty-state-content" style="grid-column: 1 / -1;">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="64" height="64">
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
        <circle cx="12" cy="7" r="4"/>
      </svg>
      <h3>No Artists Found</h3>
      <p>Artists will appear here after scanning your music</p>
    </div>`;
    return;
  }
  artists.forEach((artist, index) => {
    const card = document.createElement("div");
    card.className = "artist-card anim-stagger-item";
    card.setAttribute("role", "button");
    card.setAttribute("tabindex", "0");
    card.setAttribute("aria-label", `Open artist ${artist.name}`);
    card.style.setProperty("--i", String(index));
    card.innerHTML = `
      <div class="artist-card-avatar">
        ${artist.coverSongId ? `<img src="/api/cover/${artist.coverSongId}" alt="${escapeHtml(artist.name)}" loading="lazy" class="artist-card-img" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">` : ""}
        <span class="material-symbols-rounded icon" aria-hidden="true" style="${artist.coverSongId ? "display: none;" : ""}">person</span>
      </div>
      <div class="artist-card-info">
        <h3 class="artist-card-name" title="${escapeHtml(artist.name)}">${escapeHtml(artist.name)}</h3>
        <p class="artist-card-meta">${artist.songCount || 0} songs • ${artist.albumCount || 0} albums</p>
      </div>
    `;
    card.addEventListener("click", () => onArtistClick(artist.name));
    card.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        onArtistClick(artist.name);
      }
    });
    container.appendChild(card);
  });
}
