import { escapeHtml, lazyImageHtml, setupLazyImages } from './utils.js';
import { albumCoverUrl } from './api.js';

export function renderAlbums(albums, onAlbumClick) {
  const grid = document.getElementById('albumGrid');
  if (!grid) return;
  grid.innerHTML = '';
  if (albums.length === 0) {
    grid.innerHTML = `<div class="empty-state-content" style="grid-column: 1 / -1;">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="64" height="64">
        <circle cx="12" cy="12" r="10"/>
        <circle cx="12" cy="12" r="3"/>
      </svg>
      <h3>No Albums Found</h3>
      <p>Your albums will appear here once you scan your library</p>
    </div>`;
    return;
  }
  albums.forEach((album, index) => {
    const card = document.createElement('div');
    card.className = 'album-card';
    card.classList.add('anim-stagger-item');
    card.style.setProperty('--i', String(index));
    const coverUrl = album.songs && album.songs[0] ? albumCoverUrl(album.songs[0].id) : '';
    const albumTitle = album.album || 'Unknown Album';
    const truncatedTitle = albumTitle.length > 25 ? albumTitle.substring(0, 25) + '...' : albumTitle;
    card.innerHTML = `
      <div class="album-cover-wrapper">
        ${coverUrl ? lazyImageHtml(coverUrl, albumTitle, 'album-artwork') : ''}
        <div class="album-placeholder">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="48" height="48">
            <circle cx="12" cy="12" r="10"/>
            <circle cx="12" cy="12" r="3"/>
          </svg>
        </div>
      </div>
      <h3 title="${escapeHtml(albumTitle)}">${escapeHtml(truncatedTitle)}</h3>
      <p>${escapeHtml(album.artist || 'Unknown Artist')}</p>
      <p style="font-size: 12px; margin-top: 4px;">${album.songCount} songs</p>
    `;
    card.addEventListener('click', () => onAlbumClick(album.artist, album.album));
    grid.appendChild(card);
  });
  setupLazyImages(grid);
}
