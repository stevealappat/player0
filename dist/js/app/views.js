import { switchView } from './viewSwitcher.js';
import { loadAlbumDetail } from './albums.js';
import { loadPlaylistDetail, loadMoodPlaylistById } from './playlists.js';

export { switchView };

export async function initRouter() {
  const handleRoute = async () => {
    const hash = window.location.hash.slice(2); // Remove #/
    const parts = hash.split('/');
    const view = parts[0];

    if (view && view !== '') {
      if (view === 'playlist' && parts[1]) {
        await loadPlaylistDetail(parts[1]);
      } else if (view === 'mood' && parts[1]) {
        await loadMoodPlaylistById(decodeURIComponent(parts[1]));
      } else if (view === 'album' && parts[1] && parts[2]) {
        await loadAlbumDetail(decodeURIComponent(parts[1]), decodeURIComponent(parts[2]));
      } else if (view === 'artist' && parts[1]) {
        const { loadArtistDetail } = await import('./artists.js');
        await loadArtistDetail(decodeURIComponent(parts[1]));
      } else {
        await switchView(view, false);
      }
    } else {
      await switchView('library', false);
    }
  };

  window.addEventListener('hashchange', () => {
    void handleRoute();
  });

  await handleRoute();
}
