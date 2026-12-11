/**
 * app.js
 * Entry point — wiring semua modul. IIFE, dijalankan setelah DOM siap.
 */
(function () {
  let currentQueue = []; // antrian aktif untuk next/prev — isi hasil pencarian ATAU playlist, tergantung dari mana lagu diputar
  let currentIndex = -1;
  let currentPlayingTrack = null; // lagu yang lagi diputar, dipakai tombol toggle playlist di now-playing panel
  let lastActiveTab = 'beranda'; // tab yang ditampilkan lagi setelah pencarian dikosongkan
  let searchDebounceTimer = null;

  function showSearchView() {
    document.getElementById('searchResultsView').hidden = false;
    document.querySelectorAll('.panel').forEach((p) => p.classList.remove('is-active'));
  }

  function hideSearchView() {
    document.getElementById('searchResultsView').hidden = true;
    window.UI.switchTab(lastActiveTab);
  }

  function refreshDashboard() {
    const history = window.Storage.getHistory();
    const summary = window.Stats.summarize(history);
    const topTracksData = window.Stats.topTracks(history);
    const artistRankingData = window.Stats.artistRanking(history);
    window.UI.renderHome(history, topTracksData, artistRankingData, playTrack);
    window.UI.renderStats(summary);
    window.Charts.barChart('chartTopTracks', topTracksData);
    window.Charts.donutChart('chartGenres', summary.genreCounts);
    window.UI.renderArtistRanking(artistRankingData);
    window.UI.renderMoodGroups(window.Stats.moodGroups(history), playTrack);
    window.UI.renderHistory(history);
    refreshPlaylistView();
  }

  /**
   * Render ulang tab "Playlist Saya" dari localStorage.
   * Play dari sini WAJIB membatasi antrian next/prev hanya ke lagu-lagu di playlist.
   */
  function refreshPlaylistView() {
    const playlist = window.Storage.getPlaylist();
    window.UI.renderPlaylist(playlist, playFromPlaylist, (videoId) => {
      window.Storage.removeFromPlaylist(videoId);
      refreshPlaylistView();
    });
  }

  /**
   * Putar lagu dari tab Playlist. Antrian (untuk tombol berikutnya/sebelumnya)
   * diisi ulang dari playlist itu sendiri — bukan dari hasil pencarian —
   * supaya hanya lagu yang ditambahkan user yang bisa terputar berurutan.
   */
  function playFromPlaylist(track) {
    currentQueue = window.Storage.getPlaylist();
    currentIndex = currentQueue.findIndex((t) => t.videoId === track.videoId);
    playTrack(track);
  }

  /**
   * Tambah/hapus satu lagu dari playlist. Dipanggil dari tombol +/✓ di hasil
   * pencarian maupun dari panel Now Playing.
   * @returns {boolean} status baru: true kalau sekarang ada di playlist
   */
  function handleTogglePlaylist(track) {
    const alreadyAdded = window.Storage.isInPlaylist(track.videoId);
    if (alreadyAdded) {
      window.Storage.removeFromPlaylist(track.videoId);
    } else {
      window.Storage.addToPlaylist(track);
    }
    refreshPlaylistView();
    return !alreadyAdded;
  }

  async function playTrack(track) {
    currentPlayingTrack = track;
    window.YT_Module.playTrack(track);
    window.UI.renderNowPlaying(track);
    window.UI.renderNowPlayingPanel(track);

    // Coba enrich genre dari Last.fm (best-effort, gak blocking playback)
    let genre = null;
    try {
      genre = await window.Lastfm.getTrackTopTag(track.artist, track.title);
    } catch (err) {
      // Last.fm key belum diisi atau tag gak ketemu — gak masalah, lanjut tanpa genre
    }

    const enriched = { ...track, genre };
    currentPlayingTrack = enriched;
    window.UI.renderNowPlayingPanel(enriched);
    window.Storage.logPlay(enriched);
    refreshDashboard();
  }

  async function handleSearch() {
    const query = document.getElementById('searchInput').value.trim();
    if (!query) {
      hideSearchView();
      return;
    }
    showSearchView();
    document.getElementById('searchResultsTitle').textContent = `Hasil untuk "${query}"`;
    const resultsEl = document.getElementById('searchResults');
    resultsEl.innerHTML = '<p class="empty-state">Mencari...</p>';
    try {
      const tracks = await window.YT_Module.search(query);
      // Query bisa saja sudah berubah selagi request berjalan — buang hasil yang basi
      if (document.getElementById('searchInput').value.trim() !== query) return;
      currentQueue = tracks;
      currentIndex = -1;
      window.UI.renderSearchResults(
        tracks,
        (track) => {
          currentIndex = currentQueue.findIndex((t) => t.videoId === track.videoId);
          playTrack(track);
        },
        handleTogglePlaylist
      );
    } catch (err) {
      resultsEl.innerHTML = `<p class="empty-state">${err.message}</p>`;
    }
  }

  async function handleConnectLastfm() {
    const username = document.getElementById('lastfmUser').value.trim();
    const statusEl = document.getElementById('lastfmStatus');
    if (!username) return;
    statusEl.textContent = 'Menghubungkan...';
    try {
      const [topArtists, recent] = await Promise.all([
        window.Lastfm.getTopArtists(username, { limit: 10 }),
        window.Lastfm.getRecentTracks(username, { limit: 20 }),
      ]);
      statusEl.textContent = `Terhubung sebagai ${username}`;
      statusEl.classList.add('is-connected');

      // Gabungkan data top artist Last.fm ke dalam ranking (di atas data lokal)
      const rankingFromLastfm = topArtists.map((a) => ({
        name: a.name,
        count: a.playcount,
        pct: Math.round((a.playcount / (topArtists[0]?.playcount || 1)) * 100),
      }));
      window.UI.renderArtistRanking(rankingFromLastfm);
    } catch (err) {
      statusEl.textContent = err.message;
      statusEl.classList.remove('is-connected');
    }
  }

  function handlePlayPause() {
    window.YT_Module.togglePlayPause();
  }

  function handleNext() {
    if (!currentQueue.length) return;
    currentIndex = (currentIndex + 1) % currentQueue.length;
    playTrack(currentQueue[currentIndex]);
  }

  function handlePrev() {
    if (!currentQueue.length) return;
    currentIndex = (currentIndex - 1 + currentQueue.length) % currentQueue.length;
    playTrack(currentQueue[currentIndex]);
  }

  function handleProgressClick(e) {
    const track = document.getElementById('progressTrack');
    const rect = track.getBoundingClientRect();
    const fraction = (e.clientX - rect.left) / rect.width;
    window.YT_Module.seekTo(Math.min(Math.max(fraction, 0), 1));
  }

  function handleClearHistory() {
    if (!confirm('Hapus semua riwayat mendengarkan? Tindakan ini tidak bisa dibatalkan.')) return;
    window.Storage.clearHistory();
    refreshDashboard();
  }

  function bindEvents() {
    const searchInput = document.getElementById('searchInput');
    document.getElementById('searchBtn').addEventListener('click', () => {
      clearTimeout(searchDebounceTimer);
      handleSearch();
    });
    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        clearTimeout(searchDebounceTimer);
        handleSearch();
      }
    });
    // Live search: langsung tampilkan hasil sambil mengetik, tanpa perlu Enter
    searchInput.addEventListener('input', () => {
      clearTimeout(searchDebounceTimer);
      if (!searchInput.value.trim()) {
        hideSearchView();
        return;
      }
      searchDebounceTimer = setTimeout(handleSearch, 350);
    });
    document.getElementById('connectLastfm').addEventListener('click', handleConnectLastfm);
    document.getElementById('btnPlay').addEventListener('click', handlePlayPause);
    document.getElementById('btnNext').addEventListener('click', handleNext);
    document.getElementById('btnPrev').addEventListener('click', handlePrev);
    document.getElementById('progressTrack').addEventListener('click', handleProgressClick);
    document.getElementById('clearHistory').addEventListener('click', handleClearHistory);
    document.getElementById('npPanelPlaylistBtn').addEventListener('click', () => {
      if (!currentPlayingTrack) return;
      handleTogglePlaylist(currentPlayingTrack);
      window.UI.renderNowPlayingPanel(currentPlayingTrack);
    });

    document.getElementById('tabNav').addEventListener('click', (e) => {
      const btn = e.target.closest('.rail__item');
      if (!btn) return;
      clearTimeout(searchDebounceTimer);
      searchInput.value = '';
      document.getElementById('searchResultsView').hidden = true;
      lastActiveTab = btn.dataset.tab;
      window.UI.switchTab(btn.dataset.tab);
    });

    window.YT_Module.onStateChange((state) => {
      // YT.PlayerState.PLAYING === 1
      window.UI.setPlayButtonState(state === 1);
    });
    window.YT_Module.onTimeUpdate((current, duration) => {
      window.UI.updateProgress(current, duration);
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    bindEvents();
    refreshDashboard();
  });
})();