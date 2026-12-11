/**
 * storage.js
 * Wrapper localStorage untuk riwayat mendengarkan.
 * Modular IIFE — expose lewat window.Storage.
 */
window.Storage = (function () {
  const KEY_HISTORY = 'wl_history_v1';
  const KEY_PLAYLIST = 'wl_playlist_v1';
  const MAX_HISTORY = 500; // batasi biar localStorage gak membengkak

  function safeParse(raw, fallback) {
    try {
      const parsed = JSON.parse(raw);
      return parsed ?? fallback;
    } catch (err) {
      console.error('[Storage] Gagal parse data, reset ke default.', err);
      return fallback;
    }
  }

  function getHistory() {
    const raw = localStorage.getItem(KEY_HISTORY);
    if (!raw) return [];
    return safeParse(raw, []);
  }

  function saveHistory(history) {
    try {
      localStorage.setItem(KEY_HISTORY, JSON.stringify(history));
      return true;
    } catch (err) {
      // Biasanya QuotaExceededError kalau localStorage penuh
      console.error('[Storage] Gagal menyimpan riwayat (mungkin quota penuh).', err);
      return false;
    }
  }

  /**
   * Catat satu play event.
   * @param {{videoId:string, title:string, artist:string, genre?:string, durationSec?:number}} track
   */
  function logPlay(track) {
    if (!track || !track.videoId) {
      console.warn('[Storage] logPlay dipanggil tanpa videoId, diabaikan.');
      return;
    }
    const history = getHistory();
    history.unshift({
      videoId: track.videoId,
      title: track.title || 'Tanpa judul',
      artist: track.artist || 'Unknown Artist',
      genre: track.genre || null,
      durationSec: track.durationSec || 0,
      playedAt: new Date().toISOString(),
    });
    if (history.length > MAX_HISTORY) history.length = MAX_HISTORY;
    saveHistory(history);
  }

  function clearHistory() {
    localStorage.removeItem(KEY_HISTORY);
  }

  /**
   * Playlist — tersimpan terpisah dari riwayat, per-device lewat localStorage.
   * Ini daftar yang secara sengaja ditambahkan user (bukan otomatis dari play history).
   */
  function getPlaylist() {
    const raw = localStorage.getItem(KEY_PLAYLIST);
    if (!raw) return [];
    return safeParse(raw, []);
  }

  function savePlaylist(playlist) {
    try {
      localStorage.setItem(KEY_PLAYLIST, JSON.stringify(playlist));
      return true;
    } catch (err) {
      // Biasanya QuotaExceededError kalau localStorage penuh
      console.error('[Storage] Gagal menyimpan playlist (mungkin quota penuh).', err);
      return false;
    }
  }

  function isInPlaylist(videoId) {
    if (!videoId) return false;
    return getPlaylist().some((t) => t.videoId === videoId);
  }

  /**
   * Tambah satu lagu ke playlist. Dedupe by videoId — kalau sudah ada, diabaikan.
   * @param {{videoId:string, title:string, artist:string, thumbnail?:string}} track
   * @returns {boolean} true kalau berhasil ditambahkan, false kalau sudah ada / invalid
   */
  function addToPlaylist(track) {
    if (!track || !track.videoId) {
      console.warn('[Storage] addToPlaylist dipanggil tanpa videoId, diabaikan.');
      return false;
    }
    const playlist = getPlaylist();
    if (playlist.some((t) => t.videoId === track.videoId)) return false;
    playlist.unshift({
      videoId: track.videoId,
      title: track.title || 'Tanpa judul',
      artist: track.artist || 'Unknown Artist',
      thumbnail: track.thumbnail || '',
      addedAt: new Date().toISOString(),
    });
    savePlaylist(playlist);
    return true;
  }

  function removeFromPlaylist(videoId) {
    if (!videoId) return;
    const playlist = getPlaylist().filter((t) => t.videoId !== videoId);
    savePlaylist(playlist);
  }

  return {
    getHistory,
    logPlay,
    clearHistory,
    getPlaylist,
    addToPlaylist,
    removeFromPlaylist,
    isInPlaylist,
  };
})();