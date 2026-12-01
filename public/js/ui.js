// UI Rendering Module
import { formatDuration, escapeHtml, setupLazyImages } from './utils.js';
import { albumCoverUrl, updatePlaylist } from './api.js';
import { buildSongRowHtml } from './components/song-row.js';
import { renderAlbums } from './albums-ui.js';
import { renderArtists } from './artists-ui.js';
import { renderPlaylists } from './playlists-ui.js';
import { renderStats } from './stats-ui.js';

export { renderAlbums, renderArtists, renderPlaylists, renderStats };

/**
 * Renders the song list
 * @param {Array<any>} songs - The list of songs to render
 * @param {Function} onPlaySong - Callback when play button is clicked
 */
export function renderSongs(songs, onPlaySong) {
  const tbody = document.getElementById('songTableBody');
  if (!tbody) return;

  tbody.innerHTML = '';

  if (!songs || songs.length === 0) {
    tbody.innerHTML = `
    <tr>
      <td colspan="8" class="empty-state">
        <div class="empty-state-content">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="64" height="64">
            <path d="M9 18V5l12-2v13M9 18l-5 1V6l5-1M9 18l5-1m0-13V6"/>
          </svg>
          <h3>No Songs Found</h3>
          <p>Click "Scan Library" to add your music</p>
        </div>
      </td>
    </tr>`;
    return;
  }

  const fragment = document.createDocumentFragment();
  songs.forEach((song, index) => {
    const tr = document.createElement('tr');
    tr.className = 'song-row anim-stagger-item';
    tr.dataset.songId = song.id;
    tr.style.setProperty('--i', String(index));

    tr.innerHTML = buildSongRowHtml(song, index, {
      context: 'library',
      showTrack: false,
      showDrag: false,
      showPlays: true,
      includeRemoveFromPlaylist: false
    });

    tr.querySelector('.play-button')?.addEventListener('click', () => onPlaySong(index));
    tr.querySelector('.song-row-play-btn')?.addEventListener('click', () => onPlaySong(index));
    tr.addEventListener('dblclick', () => onPlaySong(index));

    fragment.appendChild(tr);
  });

  tbody.appendChild(fragment);
  setupLazyImages(tbody);
}

/**
 * Render album detail view
 * @param {any} album - The album data
 * @param {Function} onPlaySong - Callback when song is played
 */
export function renderAlbumDetail(album, onPlaySong) {
  const titleEl = document.getElementById('albumTitle');
  const artistEl = document.getElementById('albumArtist');
  const metaEl = document.getElementById('albumMeta');
  const albumArtwork = document.getElementById('albumArtwork');
  const tbody = document.getElementById('albumSongTableBody');

  if (titleEl) titleEl.textContent = album.album || 'Unknown Album';
  if (artistEl) artistEl.textContent = album.artist || 'Unknown Artist';
  if (metaEl) {
    const songsList = album.songs || [];
    metaEl.textContent = `${album.year || 'Unknown Year'} • ${songsList.length} songs • ${formatDuration(album.duration)}`;
  }

  if (albumArtwork) {
    albumArtwork.style.display = 'block';
    if (album.songs && album.songs[0]) {
      albumArtwork.onerror = () => {
        albumArtwork.style.display = 'none';
      };
      albumArtwork.src = albumCoverUrl(album.songs[0].id);
    } else {
      albumArtwork.style.display = 'none';
    }
  }

  if (!tbody) return;
  tbody.innerHTML = '';

  const fragment = document.createDocumentFragment();
  (album.songs || []).forEach((song, index) => {
    const tr = document.createElement('tr');
    tr.className = 'song-row anim-stagger-item';
    tr.dataset.songId = song.id;
    tr.style.setProperty('--i', String(index));

    tr.innerHTML = buildSongRowHtml(song, index, {
      context: 'album',
      showTrack: true,
      showDrag: false,
      showPlays: false,
      includeRemoveFromPlaylist: false
    });

    tr.querySelector('.play-button')?.addEventListener('click', () => onPlaySong(index));
    tr.querySelector('.song-row-play-btn')?.addEventListener('click', () => onPlaySong(index));
    tr.addEventListener('dblclick', () => onPlaySong(index));

    fragment.appendChild(tr);
  });

  tbody.appendChild(fragment);
  setupLazyImages(tbody);
}

/**
 * Render playlist detail view
 * @param {any} playlist - The playlist object
 * @param {Array<any>} songs - Resolved songs in playlist order
 */
export function renderPlaylistDetail(playlist, songs) {
  const nameEl = document.getElementById('playlistDetailName');
  const descEl = document.getElementById('playlistDetailDescription');
  const tbody = document.getElementById('playlistDetailTableBody');

  if (!tbody || !nameEl || !descEl) return;

  nameEl.textContent = playlist.name || 'Untitled Playlist';
  const songCountLabel = `${(songs || []).length} songs`;
  const desc = String(playlist.description || '').trim();
  descEl.textContent = desc ? `${desc} • ${songCountLabel}` : songCountLabel;

  tbody.innerHTML = '';

  if (!songs || songs.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="8" class="empty-state">
          <div class="empty-state-content">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="64" height="64">
              <path d="M9 18V5l12-2v13"/>
              <circle cx="6" cy="18" r="3"/>
              <circle cx="18" cy="16" r="3"/>
            </svg>
            <h3>No Songs in This Playlist</h3>
            <p>Add songs using the + button in your library</p>
          </div>
        </td>
      </tr>`;
    return;
  }

  const fragment = document.createDocumentFragment();
  songs.forEach((song, index) => {
    const tr = document.createElement('tr');
    tr.className = 'song-row anim-stagger-item';
    tr.dataset.songId = song.id;
    tr.style.setProperty('--i', String(index));

    tr.innerHTML = buildSongRowHtml(song, index, {
      context: 'playlist',
      showTrack: false,
      showDrag: true,
      showPlays: false,
      includeRemoveFromPlaylist: true
    });

    fragment.appendChild(tr);
  });
  tbody.appendChild(fragment);

  tbody.querySelectorAll('.play-button').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const index = parseInt(btn.dataset.index, 10);
      if (Number.isFinite(index) && window.onPlaySongFromPlaylist) {
        window.onPlaySongFromPlaylist(songs, index);
      }
    });
  });

  tbody.querySelectorAll('.song-row-play-btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const row = btn.closest('tr');
      const playBtn = row?.querySelector?.('.play-button');
      const index = parseInt(playBtn?.dataset?.index, 10);
      if (Number.isFinite(index) && window.onPlaySongFromPlaylist) {
        window.onPlaySongFromPlaylist(songs, index);
      }
    });
  });

  setupLazyImages(tbody);

  let draggingIndex = null;

  function computeDropToIndex(fromIndex, targetIndex, placeAfter) {
    let to = targetIndex + (placeAfter ? 1 : 0);
    if (fromIndex < to) to -= 1;
    return to;
  }

  tbody.querySelectorAll('tr').forEach((row, rowIndex) => {
    const handle = row.querySelector('.playlist-drag-handle');
    if (!handle) return;

    handle.addEventListener('dragstart', (event) => {
      draggingIndex = rowIndex;
      row.classList.add('is-dragging');
      if (event.dataTransfer) {
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain', String(rowIndex));
      }
    });

    handle.addEventListener('dragend', () => {
      draggingIndex = null;
      tbody.querySelectorAll('tr.is-dragging').forEach((el) => el.classList.remove('is-dragging'));
      tbody.querySelectorAll('tr.is-drag-over').forEach((el) => el.classList.remove('is-drag-over'));
    });

    row.addEventListener('dragover', (event) => {
      if (draggingIndex == null) return;
      event.preventDefault();
      tbody.querySelectorAll('tr.is-drag-over').forEach((el) => {
        if (el !== row) el.classList.remove('is-drag-over');
      });
      row.classList.add('is-drag-over');
    });

    row.addEventListener('dragleave', () => {
      row.classList.remove('is-drag-over');
    });

    row.addEventListener('drop', async (event) => {
      event.preventDefault();

      let from = draggingIndex;
      if (from == null) {
        const raw = event.dataTransfer?.getData('text/plain');
        const num = Number(raw);
        from = Number.isFinite(num) ? Math.trunc(num) : null;
      }
      if (from == null) return;

      const rect = row.getBoundingClientRect();
      const placeAfter = (event.clientY - rect.top) > rect.height / 2;
      const to = computeDropToIndex(from, rowIndex, placeAfter);

      row.classList.remove('is-drag-over');
      if (from === to) return;

      const nextSongs = [...songs];
      const [moved] = nextSongs.splice(from, 1);
      nextSongs.splice(to, 0, moved);

      const nextSongIds = nextSongs.map((s) => s.id).filter(Boolean);

      if (window.currentPlaylistId === playlist.id) {
        window.currentPlaylistSongs = nextSongs;
      }

      renderPlaylistDetail({ ...playlist, songIds: nextSongIds }, nextSongs);

      try {
        await updatePlaylist(playlist.id, { songIds: nextSongIds });
      } catch (error) {
        console.error('Failed to persist playlist order:', error);
        if (window.loadPlaylistDetail) {
          await window.loadPlaylistDetail(playlist.id);
        }
      }
    });
  });
}
