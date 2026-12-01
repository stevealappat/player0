# Player 0 Frontend: Detailed File & Folder Reference

This document provides a comprehensive, always-up-to-date reference for every file and folder in the `public/` directory. Use this to understand, maintain, or extend the frontend. Each section is organized by folder and file, with summaries and key details.

---

## Root Files

### index.html
- **Purpose:** Main HTML entry point. Sets up the three-column layout (sidebar, content, now playing). Views are loaded dynamically into the center.
- **Key Elements:**
  - Sidebar navigation
  - Dynamic content container
  - Now playing sidebar
  - Loads main.css and favicon

### main.css
- **Purpose:** Main stylesheet. Imports all modular CSS files for maintainability.
- **Imports:** base.css, sidebar.css, header.css, library.css, views.css, player.css, components.css, mobile.css

### app.js
- **Purpose:** App bootstrap and service worker registration.
- **Key Features:**
  - Calls `bootstrapApp` from js/app/shell.js
  - Detects dev mode (URL, localStorage, hostname)
  - Registers/unregisters service workers for offline support

---

## css/
- **base.css:** CSS variables, global resets, layout grid, base typography, custom scrollbars.
- **components.css:** Styles for modals, buttons, cards, and shared UI controls.
- **header.css:** Styles for the top header and search bar.
- **library.css:** Styles for the song table and library view.
- **mobile.css:** Mobile-only overrides (≤700px), responsive layout.
- **player.css:** Styles for the now playing sidebar and mini player.
- **sidebar.css:** Styles for the navigation sidebar.
- **views.css:** Styles for album, artist, playlist, and other main views.

---

## fonts/
- **InterVariable-Italic.woff2, InterVariable.woff2:** Main UI font (Inter, variable weight).
- **MaterialSymbolsRounded.ttf, MaterialSymbolsRounded.woff2:** Icon font for UI symbols.

---

## js/
- **api.js:** API URL config, cache logic, dev mode detection. (Legacy: references backend, but can be stubbed for frontend-only.)
- **mediaSession.js:** Integrates with browser Media Session API for lockscreen/hardware controls.
- **player.js:** Main audio playback logic, queue management, resume, and storage.
- **state.js:** Centralized state management for songs, playback, and UI state.
- **ui.js:** Renders UI elements, especially song lists and tables.
- **utils.js:** Helper functions (formatting, escaping, debounce, lazy image loading).

### js/components/
- **song-row.js:** Renders a single song row for tables, with options for drag, play count, and playlist actions.

### js/app/
- **albums.js:** Logic for albums view (rendering, filtering, actions).
- **artists.js:** Logic for artists view.
- **dropdowns.js:** Dropdown menu logic for actions and context menus.
- **library.js:** Main library view logic (sorting, filtering, rendering).
- **lyrics.js:** Lyrics view and integration.
- **navigation.js:** Handles navigation between views.
- **playerSetup.js:** Sets up the audio player and event listeners.
- **playlistImportExport.js:** Handles playlist import/export (M3U, PLS).
- **playlists.js:** Playlists view logic.
- **scan.js:** Library scanning logic (legacy, can be stubbed for frontend-only).
- **search.js:** Search bar and filtering logic.
- **settings.js:** Settings view logic (theme, animations, etc.).
- **shell.js:** App shell and main bootstrap logic.
- **sidebar.js:** Sidebar navigation logic.
- **songSort.js:** Sorting logic for songs.
- **stats.js:** Statistics view logic.
- **uiFeatures.js:** UI feature toggles and enhancements.
- **uiModals.js:** Modal dialog logic.
- **viewSwitcher.js:** Switches between main views.
- **views.js:** Loads and manages HTML views.

---

## views/
- **album-detail.html:** Album detail view (artwork, info, song list, play/shuffle buttons).
- **albums.html:** Albums grid view.
- **artists.html:** Artists list view.
- **library.html:** Main library view (song table, sort/filter controls, play/shuffle all).
- **playlist-detail.html:** Playlist detail view (info, actions, song table).
- **playlists.html:** Playlists grid view (mood playlists, user playlists, search/sort/create controls).
- **settings.html:** Settings view (appearance, animations, library, import/export, etc.).
- **stats.html:** Statistics view (tiles for play counts, top artists, etc.).

---

## How to Use This Reference
- Each section above is updated as files/folders are added or changed.
- For new files, add a short summary and key features here.
- For new folders, add a section and list all files with their purposes.

---

_Last updated: January 28, 2026_
