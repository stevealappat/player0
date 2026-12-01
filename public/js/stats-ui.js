import { escapeHtml, formatDuration, lazyImageHtml, setupLazyImages } from './utils.js';
import { songCoverUrl } from './api.js';

function formatDurationLong(seconds) {
  const totalSeconds = Number(seconds);
  if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) return '0m';
  const totalMinutes = Math.floor(totalSeconds / 60);
  const mins = totalMinutes % 60;
  const totalHours = Math.floor(totalMinutes / 60);
  const hours = totalHours % 24;
  const days = Math.floor(totalHours / 24);
  if (days > 0) return `${days}d ${hours}h`;
  if (totalHours > 0) return `${totalHours}h ${mins}m`;
  return `${totalMinutes}m`;
}

function getTimeAgo(date) {
  const seconds = Math.floor((new Date() - date) / 1000);
  if (seconds < 60) return 'Just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function renderStats(stats) {
  const layout = document.getElementById('statsLayout');
  if (!layout) return;
  const hasData = stats && stats.totalSongs > 0;
  if (!hasData) {
    layout.innerHTML = `<div class="empty-state-content" style="grid-column: 1 / -1;">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="64" height="64">
        <path d="M3 3v18h18"/>
        <path d="M7 16V9M12 16V6M17 16v-4"/>
      </svg>
      <h3>No Statistics Yet</h3>
      <p>Start playing some music to see your stats</p>
    </div>`;
    return;
  }
  const PREVIEW_COUNT = 5;
  const mostPlayedPreview = (stats.mostPlayed || []).slice(0, PREVIEW_COUNT);
  const recentlyPlayedPreview = (stats.recentlyPlayed || []).slice(0, PREVIEW_COUNT);
  const listeningTimeLabel = formatDurationLong(stats.totalListeningTime || 0);
  layout.innerHTML = `
    <div class="stat-tile tile-most" role="button" tabindex="0" aria-label="Most Played Songs" data-stats-action="modal" data-stats-modal="mostPlayed">
      <div class="stat-tile-header">
        <div class="stat-tile-title">Most Played</div>
        <div class="stat-tile-hint">Open list</div>
      </div>
      <div class="stat-preview">
        ${mostPlayedPreview.length ? mostPlayedPreview.map(song => `
          <div class="stat-preview-item">
            ${lazyImageHtml(songCoverUrl(song.id), song.title, 'stat-preview-cover')}
            <div style="min-width: 0;">
              <div class="stat-preview-primary">${escapeHtml(song.title || 'Unknown')}</div>
              <div class="stat-preview-secondary">${escapeHtml(song.artist || 'Unknown Artist')}</div>
            </div>
            <div class="stat-preview-right">${song.playCount || 0} plays</div>
          </div>
        `).join('') : `
          <div class="stat-preview-item">
            <div style="min-width: 0;">
              <div class="stat-preview-primary">No plays recorded</div>
              <div class="stat-preview-secondary">Play some music to populate this</div>
            </div>
          </div>
        `}
      </div>
    </div>
    <div class="stat-tile tile-songs" role="button" tabindex="0" aria-label="Open Songs" data-stats-action="navigate" data-stats-target="library">
      <div class="stat-tile-header">
        <div class="stat-tile-title">Songs</div>
        <div class="stat-tile-value">${stats.totalSongs || 0}</div>
      </div>
      <div class="stat-tile-hint">Open songs</div>
    </div>
    <div class="stat-tile tile-artists" role="button" tabindex="0" aria-label="Open Artists" data-stats-action="navigate" data-stats-target="artists">
      <div class="stat-tile-header">
        <div class="stat-tile-title">Artists</div>
        <div class="stat-tile-value">${stats.uniqueArtists || 0}</div>
      </div>
      <div class="stat-tile-hint">Open artists</div>
    </div>
    <div class="stat-tile tile-albums" role="button" tabindex="0" aria-label="Open Albums" data-stats-action="navigate" data-stats-target="albums">
      <div class="stat-tile-header">
        <div class="stat-tile-title">Albums</div>
        <div class="stat-tile-value">${stats.uniqueAlbums || 0}</div>
      </div>
      <div class="stat-tile-hint">Open albums</div>
    </div>
    <div class="stat-tile tile-playlists" role="button" tabindex="0" aria-label="Open Playlists" data-stats-action="navigate" data-stats-target="playlists">
      <div class="stat-tile-header">
        <div class="stat-tile-title">Playlists</div>
        <div class="stat-tile-value">${stats.totalPlaylists || 0}</div>
      </div>
      <div class="stat-tile-hint">Open playlists</div>
    </div>
    <div class="stat-tile tile-genres" role="button" tabindex="0" aria-label="Genres" data-stats-action="modal" data-stats-modal="genres">
      <div class="stat-tile-header">
        <div class="stat-tile-title">Genres</div>
        <div class="stat-tile-value">${stats.uniqueGenres || 0}</div>
      </div>
      <div class="stat-tile-hint">Open list</div>
    </div>
    <div class="stat-tile tile-totals" role="button" tabindex="0" aria-label="Totals" data-stats-action="modal" data-stats-modal="summary">
      <div class="stat-tile-header">
        <div class="stat-tile-title">Totals</div>
        <div class="stat-tile-value">${stats.totalPlays || 0}</div>
      </div>
      <div class="stat-tile-hint">Listening: ${escapeHtml(listeningTimeLabel)} • ${escapeHtml(formatDuration(stats.totalDuration || 0))} library • open details</div>
    </div>
    <div class="stat-tile tile-recent" role="button" tabindex="0" aria-label="Recently Played" data-stats-action="modal" data-stats-modal="recentlyPlayed">
      <div class="stat-tile-header">
        <div class="stat-tile-title">Recently Played</div>
        <div class="stat-tile-hint">Open list</div>
      </div>
      <div class="stat-preview">
        ${recentlyPlayedPreview.length ? recentlyPlayedPreview.map(play => {
          const timeAgo = play.playedAt ? getTimeAgo(new Date(play.playedAt)) : '';
          return `
            <div class="stat-preview-item">
              ${lazyImageHtml(songCoverUrl(play.songId), play.title, 'stat-preview-cover')}
              <div style="min-width: 0;">
                <div class="stat-preview-primary">${escapeHtml(play.title || 'Unknown')}</div>
                <div class="stat-preview-secondary">${escapeHtml(play.artist || 'Unknown Artist')}</div>
              </div>
              <div class="stat-preview-right">${escapeHtml(timeAgo)}</div>
            </div>
          `;
        }).join('') : `
          <div class="stat-preview-item">
            <div style="min-width: 0;">
              <div class="stat-preview-primary">No recent plays</div>
              <div class="stat-preview-secondary">Start playing music to populate this</div>
            </div>
          </div>
        `}
      </div>
    </div>
  `;

  setupLazyImages(layout);

  // Render activity heatmap + top artists/albums cards
  import('./app/uiFeatures.js').then(({ renderActivityHeatmap, renderTopCards }) => {
    document.getElementById('statsHeatmap')?.remove();
    document.getElementById('statsTopCards')?.remove();

    const parent = layout.parentElement;
    if (!parent) return;

    const heatmapContainer = document.createElement('div');
    heatmapContainer.id = 'statsHeatmap';
    parent.appendChild(heatmapContainer);

    const playHistory = (stats.recentlyPlayed || []).map(p => ({
      timestamp: p.playedAt
    }));
    renderActivityHeatmap(heatmapContainer, playHistory);

    const topCardsContainer = document.createElement('div');
    topCardsContainer.id = 'statsTopCards';
    parent.appendChild(topCardsContainer);

    const topArtists = (stats.artistReport || []).slice(0, 5).map(a => ({
      name: a.artist,
      playCount: a.totalPlays,
      cover: a.coverSongId ? songCoverUrl(a.coverSongId) : (a.songs && a.songs[0] ? songCoverUrl(a.songs[0].id) : '')
    }));

    const topAlbums = (stats.albumReport || []).slice(0, 5).map(a => ({
      id: a.albumId || encodeURIComponent(a.album || ''),
      name: a.album,
      artist: a.artist,
      playCount: a.totalPlays,
      cover: a.coverSongId ? songCoverUrl(a.coverSongId) : (a.songs && a.songs[0] ? songCoverUrl(a.songs[0].id) : '')
    }));

    if (topArtists.length > 0 || topAlbums.length > 0) {
      renderTopCards(topCardsContainer, { topArtists, topAlbums });
    }
  }).catch(() => { /* optional UI features not available */ });
}
