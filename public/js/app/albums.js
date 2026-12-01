import { getAlbumDetail, listAlbums } from "../api.js";
import { shuffleArray } from "../utils.js";
import { setPlaybackList, setShuffleEnabled, setRepeatMode } from "../state.js";
import { playSong } from "../player.js";
import { renderAlbumDetail, renderAlbums } from "../ui.js";
import { switchView } from "./views.js";

let currentAlbumSongs = [];

export function playAlbumSong(index) {
  if (!currentAlbumSongs.length) return;
  setPlaybackList([...currentAlbumSongs], index);
  playSong(currentAlbumSongs[index]);
}

function playAlbumAll() {
  if (!currentAlbumSongs.length) return;
  setShuffleEnabled(false);
  setRepeatMode("off");
  setPlaybackList([...currentAlbumSongs], 0);
  playSong(currentAlbumSongs[0]);
}

function shuffleAlbum() {
  if (!currentAlbumSongs.length) return;
  setShuffleEnabled(true);
  setRepeatMode("off");
  const shuffled = shuffleArray(currentAlbumSongs);
  setPlaybackList(shuffled, 0);
  playSong(shuffled[0]);
}

export async function loadAlbums() {
  try {
    const albums = await listAlbums();
    renderAlbums(albums, loadAlbumDetail);
  } catch (error) {
    console.error("Error loading albums:", error);
  }
}

export async function loadAlbumDetail(artist, album) {
  try {
    const targetHash = `#/album/${encodeURIComponent(artist)}/${encodeURIComponent(album)}`;
    if (window.location.hash !== targetHash) {
      history.pushState(null, "", targetHash);
    }

    const albumData = await getAlbumDetail(artist, album);
    currentAlbumSongs = albumData.songs;

    await switchView("albumDetailView", false);
    await new Promise((resolve) => setTimeout(resolve, 0));

    renderAlbumDetail(albumData, playAlbumSong);
    document.dispatchEvent(
      new CustomEvent("player0:viewChanged", {
        detail: { view: "albumDetailView" },
      }),
    );

    const playBtn = document.getElementById("playAlbum");
    const shuffleBtn = document.getElementById("shuffleAlbum");
    const backBtn = document.getElementById("backToAlbums");

    if (playBtn) playBtn.onclick = () => playAlbumAll();
    if (shuffleBtn) shuffleBtn.onclick = () => shuffleAlbum();
    if (backBtn) {
      backBtn.onclick = () => {
        window.location.hash = "#/albums";
      };
    }

    // Render similar songs if we have the first song
    if (currentAlbumSongs.length > 0) {
      try {
        const { renderSimilarSongs } = await import("./uiFeatures.js");
        const container = document.getElementById("similarSongsContainer");
        if (container) {
          const { AppState, setAllSongs } = await import("../state.js");
          if (!AppState.library?.songs?.length) {
            const { listSongs } = await import("../api.js");
            const songs = await listSongs();
            if (songs?.length) setAllSongs(songs);
          }
          renderSimilarSongs(currentAlbumSongs[0], container);
        }
      } catch (err) {
        console.log("Could not load similar songs:", err);
      }
    }
  } catch (error) {
    console.error("Error loading album detail:", error);
  }
}

// Backwards compatibility
window.playAlbumSong = playAlbumSong;
