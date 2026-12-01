import { listArtists, advancedSearch, listAlbums } from '../api.js';
import { shuffleArray, formatDuration } from '../utils.js';
import { renderArtists } from '../ui.js';
import { switchView } from './views.js';
import { setPlaybackList, setShuffleEnabled, setRepeatMode } from '../state.js';
import { playSong } from '../player.js';
import { buildSongRowHtml } from '../components/song-row.js';
import { loadAlbumDetail } from './albums.js';

let currentArtistSongs = [];

export async function loadArtists() {
  try {
    const artists = await listArtists();
    renderArtists(artists, (artistName) => {
      void loadArtistDetail(artistName);
    });
  } catch (error) {
    console.error('Error loading artists:', error);
  }
}

export async function loadArtistDetail(artistName) {
  try {
    const targetHash = `#/artist/${encodeURIComponent(artistName)}`;
    if (window.location.hash !== targetHash) {
      history.pushState(null, '', targetHash);
    }

    await switchView('artistDetailView', false);
    await new Promise(resolve => setTimeout(resolve, 0));

    const nameEl = document.getElementById('artistDetailName');
    const metaEl = document.getElementById('artistDetailMeta');
    const albumsGrid = document.getElementById('artistAlbumsGrid');
    const songTableBody = document.getElementById('artistSongTableBody');
    const backBtn = document.getElementById('backToArtists');
    const playBtn = document.getElementById('playArtist');
    const shuffleBtn = document.getElementById('shuffleArtist');

    if (nameEl) nameEl.textContent = artistName;
    if (backBtn) {
      backBtn.onclick = () => {
        window.location.hash = '#/artists';
      };
    }

    // Fetch songs for this artist
    const songs = await advancedSearch({ artist: artistName });
    currentArtistSongs = songs || [];

    const totalDuration = currentArtistSongs.reduce((acc, s) => acc + (s.duration || 0), 0);
    const uniqueAlbums = new Set(currentArtistSongs.map(s => s.album).filter(Boolean));
    if (metaEl) {
      metaEl.textContent = `${uniqueAlbums.size} albums • ${currentArtistSongs.length} songs • ${formatDuration(totalDuration)}`;
    }

    // Set artist avatar artwork
    const avatarEl = document.getElementById('artistAvatar');
    const coverSong = currentArtistSongs.find(s => s.hasCover) || currentArtistSongs[0];
    if (avatarEl) {
      if (coverSong) {
        avatarEl.innerHTML = `
          <img src="/api/cover/${coverSong.id}" alt="${escapeHtml(artistName)}" class="artist-avatar-img" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
          <span class="material-symbols-rounded" aria-hidden="true" style="display: none;">person</span>
        `;
      } else {
        avatarEl.innerHTML = `<span class="material-symbols-rounded" aria-hidden="true">person</span>`;
      }
    }

    // Populate albums for this artist
    if (albumsGrid) {
      albumsGrid.innerHTML = '';
      const allAlbums = await listAlbums();
      const artistAlbums = (allAlbums || []).filter(a => a.artist && a.artist.toLowerCase() === artistName.toLowerCase());

      const albumMap = new Map();
      artistAlbums.forEach(a => albumMap.set(a.name.toLowerCase(), a));
      uniqueAlbums.forEach(albumName => {
        if (!albumMap.has(albumName.toLowerCase())) {
          const albumSongs = currentArtistSongs.filter(s => s.album === albumName);
          const cover = albumSongs.find(s => s.hasCover) || albumSongs[0];
          albumMap.set(albumName.toLowerCase(), {
            name: albumName,
            artist: artistName,
            songCount: albumSongs.length,
            year: albumSongs[0]?.year || 'Unknown',
            coverSongId: cover?.id
          });
        }
      });
      const finalAlbums = Array.from(albumMap.values());

      if (finalAlbums.length > 0) {
        albumsGrid.style.display = 'grid';
        const albumTitleEl = albumsGrid.previousElementSibling;
        if (albumTitleEl && albumTitleEl.classList.contains('artist-section-title')) {
          albumTitleEl.style.display = 'inline-block';
        }

        finalAlbums.forEach(album => {
          const coverId = album.coverSongId || currentArtistSongs.find(s => s.album === album.name)?.id;
          const card = document.createElement('div');
          card.className = 'album-card';
          card.innerHTML = `
            <div class="album-cover-wrapper">
              ${coverId ? `<img src="/api/cover/${coverId}" alt="${escapeHtml(album.name)}" loading="lazy" onerror="this.style.display='none'">` : ''}
              <div class="album-placeholder">
                <svg viewBox="0 0 24 24" fill="currentColor" width="48" height="48"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="3"/></svg>
              </div>
            </div>
            <h3>${escapeHtml(album.name || 'Unknown')}</h3>
            <p>${album.songCount || 0} songs • ${album.year || 'Unknown'}</p>
          `;
          card.onclick = () => loadAlbumDetail(album.artist || artistName, album.name);
          albumsGrid.appendChild(card);
        });
      } else {
        albumsGrid.style.display = 'none';
        const albumTitleEl = albumsGrid.previousElementSibling;
        if (albumTitleEl && albumTitleEl.classList.contains('artist-section-title')) {
          albumTitleEl.style.display = 'none';
        }
      }
    }

    // Populate song table
    if (songTableBody) {
      songTableBody.innerHTML = '';
      currentArtistSongs.forEach((song, idx) => {
        const tr = document.createElement('tr');
        tr.className = 'song-row';
        tr.dataset.songId = song.id;
        tr.innerHTML = buildSongRowHtml(song, idx, {
          context: 'artist',
          showTrack: false,
          showDrag: false,
          showPlays: true,
          includeRemoveFromPlaylist: false
        });

        tr.querySelector('.play-button')?.addEventListener('click', () => {
          setPlaybackList(currentArtistSongs, idx);
          playSong(song);
        });
        tr.addEventListener('dblclick', () => {
          setPlaybackList(currentArtistSongs, idx);
          playSong(song);
        });
        songTableBody.appendChild(tr);
      });
    }

    if (playBtn) {
      playBtn.onclick = () => {
        if (!currentArtistSongs.length) return;
        setShuffleEnabled(false);
        setRepeatMode('off');
        setPlaybackList([...currentArtistSongs], 0);
        playSong(currentArtistSongs[0]);
      };
    }

    if (shuffleBtn) {
      shuffleBtn.onclick = () => {
        if (!currentArtistSongs.length) return;
        setShuffleEnabled(true);
        setRepeatMode('off');
        const shuffled = shuffleArray(currentArtistSongs);
        setPlaybackList(shuffled, 0);
        playSong(shuffled[0]);
      };
    }

  } catch (error) {
    console.error('Error loading artist detail:', error);
  }
}
