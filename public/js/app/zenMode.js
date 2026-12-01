// Zen Mode Module: Fullscreen player & Fullscreen Lyrics
import { getCurrentSong } from '../state.js';
import { albumCoverUrl } from '../api.js';

let zenModeActive = false;
let zenViewType = 'player'; // 'player' or 'lyrics'

export function setupZenMode() {
  const zenOverlay = document.getElementById('zenOverlay');
  const openZenBtn = document.getElementById('openZenBtn');
  const closeZenBtn = document.getElementById('closeZenBtn');
  const zenToggleViewBtn = document.getElementById('zenToggleViewBtn');
  const zenPlayPauseBtn = document.getElementById('zenPlayPauseBtn');
  const zenPrevBtn = document.getElementById('zenPrevBtn');
  const zenNextBtn = document.getElementById('zenNextBtn');
  const zenProgressBar = document.getElementById('zenProgressBar');
  const audioPlayer = document.getElementById('audioPlayer');

  if (!zenOverlay) return;

  function syncZenSong(song) {
    if (!song) return;
    const titleEl = document.getElementById('zenTitle');
    const artistEl = document.getElementById('zenArtist');
    const albumEl = document.getElementById('zenAlbum');
    const coverEl = document.getElementById('zenCover');

    if (titleEl) titleEl.textContent = song.title || 'Unknown Title';
    if (artistEl) artistEl.textContent = song.artist || 'Unknown Artist';
    if (albumEl) albumEl.textContent = song.album || '';
    if (coverEl) coverEl.src = albumCoverUrl(song.id);
  }

  function updateZenPlaybackState() {
    if (!zenOverlay || zenOverlay.style.display === 'none') return;
    const isPlaying = audioPlayer && !audioPlayer.paused;
    const playIcon = zenPlayPauseBtn?.querySelector('.material-symbols-rounded');
    if (playIcon) {
      playIcon.textContent = isPlaying ? 'pause' : 'play_arrow';
    }
  }

  function openZen(view = 'player') {
    zenViewType = view;
    zenModeActive = true;
    zenOverlay.style.display = 'flex';
    document.body.classList.add('zen-active');

    const song = getCurrentSong();
    if (song) syncZenSong(song);

    updateZenViewDisplay();
    updateZenPlaybackState();
  }

  function closeZen() {
    zenModeActive = false;
    zenOverlay.style.display = 'none';
    document.body.classList.remove('zen-active');
  }

  function updateZenViewDisplay() {
    const playerSection = document.getElementById('zenPlayerSection');
    const lyricsSection = document.getElementById('zenLyricsSection');
    const toggleLabel = zenToggleViewBtn?.querySelector('.zen-btn-label');

    if (zenViewType === 'lyrics') {
      if (playerSection) playerSection.style.display = 'none';
      if (lyricsSection) lyricsSection.style.display = 'flex';
      if (toggleLabel) toggleLabel.textContent = 'Music View';
    } else {
      if (playerSection) playerSection.style.display = 'flex';
      if (lyricsSection) lyricsSection.style.display = 'none';
      if (toggleLabel) toggleLabel.textContent = 'Lyrics View';
    }
  }

  if (openZenBtn) {
    openZenBtn.onclick = () => openZen('player');
  }

  const openZenLyricsBtn = document.getElementById('openZenLyricsBtn');
  if (openZenLyricsBtn) {
    openZenLyricsBtn.onclick = () => openZen('lyrics');
  }

  if (closeZenBtn) {
    closeZenBtn.onclick = closeZen;
  }

  if (zenToggleViewBtn) {
    zenToggleViewBtn.onclick = () => {
      zenViewType = zenViewType === 'player' ? 'lyrics' : 'player';
      updateZenViewDisplay();
    };
  }

  if (zenPlayPauseBtn) {
    zenPlayPauseBtn.onclick = () => {
      if (!audioPlayer) return;
      if (audioPlayer.paused) {
        audioPlayer.play();
      } else {
        audioPlayer.pause();
      }
      updateZenPlaybackState();
    };
  }

  if (zenPrevBtn) {
    zenPrevBtn.onclick = () => {
      document.getElementById('prevButton')?.click();
    };
  }

  if (zenNextBtn) {
    zenNextBtn.onclick = () => {
      document.getElementById('nextButton')?.click();
    };
  }

  if (zenProgressBar && audioPlayer) {
    zenProgressBar.oninput = (e) => {
      const pct = Number(e.target.value);
      if (audioPlayer.duration) {
        audioPlayer.currentTime = (pct / 100) * audioPlayer.duration;
      }
    };
  }

  // Keyboard shortcut: Z key for zen mode, Esc to close
  window.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    if (e.key === 'z' || e.key === 'Z') {
      e.preventDefault();
      if (zenModeActive) {
        closeZen();
      } else {
        openZen('player');
      }
    } else if (e.key === 'Escape' && zenModeActive) {
      closeZen();
    }
  });

  // Events
  document.addEventListener('songChanged', (e) => {
    syncZenSong(e.detail);
  });

  if (audioPlayer) {
    audioPlayer.addEventListener('play', updateZenPlaybackState);
    audioPlayer.addEventListener('pause', updateZenPlaybackState);
    audioPlayer.addEventListener('timeupdate', () => {
      if (!zenModeActive) return;
      const cur = audioPlayer.currentTime || 0;
      const dur = audioPlayer.duration || 0;
      const curEl = document.getElementById('zenCurrentTime');
      const durEl = document.getElementById('zenTotalTime');
      const bar = document.getElementById('zenProgressBar');

      const format = (s) => {
        const m = Math.floor(s / 60);
        const sec = Math.floor(s % 60);
        return `${m}:${String(sec).padStart(2, '0')}`;
      };

      if (curEl) curEl.textContent = format(cur);
      if (durEl) durEl.textContent = format(dur);
      if (bar && dur > 0) bar.value = (cur / dur) * 100;
    });
  }
}
