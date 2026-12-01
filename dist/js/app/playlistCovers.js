// IndexedDB utility for storing playlist cover images
// Uses idb-keyval for simplicity (add to public/js/vendor if not present)
// https://github.com/jakearchibald/idb-keyval

import { set, get, del } from '../vendor/idb-keyval.js';

const PLAYLIST_COVER_PREFIX = 'playlist-cover-';

export async function savePlaylistCover(playlistId, fileOrDataUrl) {
  // fileOrDataUrl: File, Blob, or DataURL string
  return set(PLAYLIST_COVER_PREFIX + playlistId, fileOrDataUrl);
}

export async function getPlaylistCover(playlistId) {
  return get(PLAYLIST_COVER_PREFIX + playlistId);
}

export async function deletePlaylistCover(playlistId) {
  return del(PLAYLIST_COVER_PREFIX + playlistId);
}
