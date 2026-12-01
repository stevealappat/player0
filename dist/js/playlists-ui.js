import { escapeHtml } from './utils.js';
import { getPlaylistCover } from './app/playlistCovers.js';

function getRandomPastelColor(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  const h = Math.abs(hash) % 360;
  return `hsl(${h}, 70%, 85%)`;
}

export function renderPlaylists(playlists) {
  const grid = document.getElementById('playlistGrid');
  if (!grid) return;
  grid.innerHTML = '';

  if (!playlists || playlists.length === 0) {
    grid.innerHTML = `
      <div class="empty-state-content" style="grid-column: 1 / -1;">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="64" height="64">
          <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>
        </svg>
        <h3>No Playlists Yet</h3>
        <p>Create your first playlist to organize your music</p>
      </div>`;
    return;
  }

  (playlists || []).forEach((playlist, index) => {
    const card = document.createElement('div');
    card.className = 'playlist-card';
    card.classList.add('anim-stagger-item');
    card.style.setProperty('--i', String(index));
    card.dataset.playlistId = playlist.id;
    card.dataset.pinned = playlist.pinned ? '1' : '0';
    const fallbackBg = getRandomPastelColor(playlist.id || playlist.name || String(index));
    card.innerHTML = `
      <button class="playlist-pin-btn" type="button" data-playlist-id="${playlist.id}" data-pinned="${playlist.pinned ? '1' : '0'}" aria-label="${playlist.pinned ? 'Unpin playlist' : 'Pin playlist'}" title="${playlist.pinned ? 'Pinned' : 'Pin'}">
        <svg viewBox="0 0 24 24" fill="${playlist.pinned ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" width="18" height="18">
          <path d="M12 17l-5 3 1.5-5.5L4 10.5l5.7-.4L12 5l2.3 5.1 5.7.4-4.5 4 1.5 5.5z"/>
        </svg>
      </button>
      <div class="playlist-cover" id="playlist-cover-${playlist.id}" style="background:${fallbackBg};">
        <svg viewBox="0 0 48 48" width="48" height="48">
          <g><path d="M15 12H6v3h9v-3zm0 6H6v3h9v-3zM6 30h6v-3H6v3zm12-18v12.27c-.31-.11-.65-.18-1-.18-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3V15h6v-3h-8z" fill="rgba(16,22,36,0.55)"/></g>
        </svg>
      </div>
      <div class="playlist-info">
        <h3>${escapeHtml(playlist.name)}</h3>
        <p>${playlist.songCount || 0} songs</p>
      </div>
    `;
    card.addEventListener('click', () => {
      if (window.loadPlaylistDetail) {
        window.loadPlaylistDetail(playlist.id);
      }
    });
    grid.appendChild(card);
    // Async load cover
    getPlaylistCover(playlist.id).then(dataUrl => {
      if (dataUrl) {
        const coverDiv = card.querySelector('.playlist-cover');
        if (coverDiv) {
          coverDiv.innerHTML = `<img src="${dataUrl}" alt="Playlist Cover" />`;
        }
      }
    }).catch(() => {});
  });
}
