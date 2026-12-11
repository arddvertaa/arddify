/**
 * ui.js
 * Semua fungsi yang menyentuh DOM. Dipanggil dari app.js.
 */
window.UI = (function () {
  /**
   * Thumbnail publik YouTube — tidak butuh API key, cukup dari videoId.
   * Dipakai untuk gambar lagu di player bar, kartu Beranda, dan panel Now Playing.
   */
  function youtubeThumbnail(videoId) {
    return videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : '';
  }

  function formatTime(seconds) {
    if (!isFinite(seconds) || seconds < 0) return '0:00';
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  function switchTab(tabName) {
    document.querySelectorAll('.rail__item').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.tab === tabName);
    });
    document.querySelectorAll('.panel').forEach((panel) => {
      panel.classList.toggle('is-active', panel.dataset.panel === tabName);
    });
  }

  /**
   * @param {Function} onPlay - dipanggil saat baris (selain tombol playlist) diklik
   * @param {Function} onTogglePlaylist - dipanggil saat tombol +/✓ playlist diklik
   */
  function renderSearchResults(tracks, onPlay, onTogglePlaylist) {
    const container = document.getElementById('searchResults');
    container.innerHTML = '';
    if (!tracks.length) {
      container.innerHTML = '<p class="empty-state">Gak ada hasil. Coba kata kunci lain.</p>';
      return;
    }
    tracks.forEach((track) => {
      const row = document.createElement('div');
      row.className = 'track-row';
      const added = window.Storage.isInPlaylist(track.videoId);
      row.innerHTML = `
        <img class="track-row__thumb" src="${track.thumbnail}" alt="" loading="lazy">
        <div>
          <div class="track-row__title"></div>
          <div class="track-row__artist"></div>
        </div>
        <div class="track-row__actions">
          <button type="button" class="track-row__playlist-btn" title="Tambah ke playlist"></button>
          <span class="track-row__play">▶ Putar</span>
        </div>
      `;
      row.querySelector('.track-row__title').textContent = track.title;
      row.querySelector('.track-row__artist').textContent = track.artist;
      const playlistBtn = row.querySelector('.track-row__playlist-btn');
      setPlaylistBtnState(playlistBtn, added);
      playlistBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!onTogglePlaylist) return;
        const nowAdded = onTogglePlaylist(track);
        setPlaylistBtnState(playlistBtn, nowAdded);
      });
      row.addEventListener('click', () => onPlay(track));
      container.appendChild(row);
    });
  }

  function setPlaylistBtnState(btn, added) {
    btn.textContent = added ? '✓' : '+';
    btn.title = added ? 'Hapus dari playlist' : 'Tambah ke playlist';
    btn.classList.toggle('is-added', added);
  }

  /**
   * Playlist Saya — hanya menampilkan lagu yang sengaja ditambahkan user.
   * @param {Function} onPlay - dipanggil saat baris diklik untuk memutar lagu
   * @param {Function} onRemove - dipanggil saat tombol hapus (✕) diklik
   */
  function renderPlaylist(playlist, onPlay, onRemove) {
    const container = document.getElementById('playlistList');
    container.innerHTML = '';
    if (!playlist.length) {
      container.innerHTML = '<p class="empty-state">Playlist kamu masih kosong. Cari lagu, lalu tekan tombol "+" untuk menambahkannya ke sini.</p>';
      return;
    }
    playlist.forEach((track) => {
      const row = document.createElement('div');
      row.className = 'track-row';
      const thumb = track.thumbnail || youtubeThumbnail(track.videoId);
      row.innerHTML = `
        <img class="track-row__thumb" src="${thumb}" alt="" loading="lazy">
        <div>
          <div class="track-row__title"></div>
          <div class="track-row__artist"></div>
        </div>
        <div class="track-row__actions">
          <button type="button" class="track-row__playlist-btn is-added" title="Hapus dari playlist">✕</button>
          <span class="track-row__play">▶ Putar</span>
        </div>
      `;
      row.querySelector('.track-row__title').textContent = track.title;
      row.querySelector('.track-row__artist').textContent = track.artist;
      row.querySelector('.track-row__playlist-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        onRemove(track.videoId);
      });
      row.addEventListener('click', () => onPlay(track));
      container.appendChild(row);
    });
  }

  function renderNowPlaying(track) {
    document.getElementById('npEyebrow').textContent = 'Sedang diputar';
    document.getElementById('npTitle').textContent = track.title;
    document.getElementById('npArtist').textContent = track.artist;

    const art = document.getElementById('npArt');
    const thumb = youtubeThumbnail(track.videoId);
    art.innerHTML = thumb
      ? `<img src="${thumb}" alt="">`
      : '<span class="player-bar__glyph">♪</span>';
  }

  /**
   * Panel "Now Playing" di sisi kanan, mirip tampilan Spotify saat lagu diputar.
   */
  function renderNowPlayingPanel(track) {
    document.getElementById('npPanelEmpty').hidden = true;
    const content = document.getElementById('npPanelContent');
    content.hidden = false;
    document.getElementById('npPanelArt').src = youtubeThumbnail(track.videoId);
    document.getElementById('npPanelTitle').textContent = track.title;
    document.getElementById('npPanelArtist').textContent = track.artist;

    const genreEl = document.getElementById('npPanelGenre');
    if (track.genre) {
      genreEl.textContent = track.genre;
      genreEl.hidden = false;
    } else {
      genreEl.hidden = true;
    }

    const playlistBtn = document.getElementById('npPanelPlaylistBtn');
    const added = window.Storage.isInPlaylist(track.videoId);
    playlistBtn.textContent = added ? '✓ Ada di Playlist' : '+ Tambah ke Playlist';
    playlistBtn.classList.toggle('is-added', added);
  }

  function setPlayButtonState(isPlaying) {
    document.getElementById('btnPlay').textContent = isPlaying ? '⏸' : '▶';
  }

  function updateProgress(current, duration) {
    document.getElementById('npCurrentTime').textContent = formatTime(current);
    document.getElementById('npDuration').textContent = formatTime(duration);
    const pct = duration > 0 ? (current / duration) * 100 : 0;
    document.getElementById('progressFill').style.width = `${pct}%`;
  }

  function renderStats(summary) {
    document.getElementById('statTotalPlays').textContent = summary.totalPlays;
    document.getElementById('statUniqueArtists').textContent = summary.uniqueArtists;
    document.getElementById('statTopGenre').textContent = summary.topGenre;
    document.getElementById('statMinutes').textContent = summary.totalMinutes;
  }

  function renderArtistRanking(ranking) {
    const list = document.getElementById('artistRankList');
    list.innerHTML = '';
    if (!ranking.length) {
      list.innerHTML = '<li class="empty-state">Belum ada data. Putar beberapa lagu dulu, atau hubungkan Last.fm.</li>';
      return;
    }
    ranking.forEach((artist, i) => {
      const li = document.createElement('li');
      li.className = 'rank-item';
      li.innerHTML = `
        <span class="rank-item__pos">${i + 1}</span>
        <span class="rank-item__name"></span>
        <span class="rank-item__count">${artist.count}x</span>
        <div class="rank-item__bar-wrap"><div class="rank-item__bar" style="width:${artist.pct}%"></div></div>
      `;
      li.querySelector('.rank-item__name').textContent = artist.name;
      list.appendChild(li);
    });
  }

  const MOOD_LABELS = {
    chill: { label: 'Santai', color: 'var(--mood-chill)' },
    hype: { label: 'Semangat', color: 'var(--mood-hype)' },
    focus: { label: 'Fokus', color: 'var(--mood-focus)' },
    sad: { label: 'Sendu', color: 'var(--mood-sad)' },
    happy: { label: 'Ceria', color: 'var(--mood-happy)' },
  };

  function renderMoodGroups(groups, onPlay) {
    const grid = document.getElementById('moodGrid');
    grid.innerHTML = '';
    Object.entries(groups).forEach(([mood, tracks]) => {
      if (!tracks.length) return;
      const meta = MOOD_LABELS[mood];
      const card = document.createElement('div');
      card.className = 'mood-card';
      card.style.setProperty('--mood-color', meta.color);
      card.innerHTML = `
        <p class="mood-card__title">${meta.label}</p>
        <p class="mood-card__count">${tracks.length} lagu</p>
        <ul class="mood-card__tracks"></ul>
      `;
      const list = card.querySelector('.mood-card__tracks');
      tracks.slice(0, 5).forEach((t) => {
        const li = document.createElement('li');
        li.textContent = `${t.title} — ${t.artist}`;
        li.addEventListener('click', () => onPlay(t));
        list.appendChild(li);
      });
      grid.appendChild(card);
    });
    if (!grid.children.length) {
      grid.innerHTML = '<p class="empty-state">Putar beberapa lagu dulu supaya mood playlist bisa terbentuk.</p>';
    }
  }

  function renderHistory(history) {
    const body = document.getElementById('historyBody');
    body.innerHTML = '';
    if (!history.length) {
      body.innerHTML = '<tr><td colspan="3" class="empty-state">Belum ada riwayat.</td></tr>';
      return;
    }
    history.slice(0, 100).forEach((h) => {
      const tr = document.createElement('tr');
      const time = new Date(h.playedAt).toLocaleString('id-ID', {
        dateStyle: 'medium',
        timeStyle: 'short',
      });
      tr.innerHTML = `<td></td><td></td><td>${time}</td>`;
      tr.children[0].textContent = h.title;
      tr.children[1].textContent = h.artist;
      body.appendChild(tr);
    });
  }

  function greetingText() {
    const hour = new Date().getHours();
    if (hour < 4) return 'Selamat malam';
    if (hour < 11) return 'Selamat pagi';
    if (hour < 15) return 'Selamat siang';
    if (hour < 19) return 'Selamat sore';
    return 'Selamat malam';
  }

  function trackCardHTML(track) {
    const thumb = youtubeThumbnail(track.videoId);
    const art = thumb ? `<img src="${thumb}" alt="" loading="lazy">` : '<span>♪</span>';
    return `
      <div class="home-card__art">${art}</div>
      <div class="home-card__meta">
        <p class="home-card__title"></p>
        <p class="home-card__artist"></p>
      </div>
    `;
  }

  function renderHome(history, topTracksData, artistRankingData, onPlay) {
    document.getElementById('homeEyebrow').textContent = greetingText();
    document.getElementById('homeTitle').textContent = history.length
      ? 'Mau dengar apa hari ini?'
      : 'Cari lagu pertamamu untuk mulai';

    const topSection = document.getElementById('homeTopSection');
    const artistSection = document.getElementById('homeArtistSection');
    const continueGrid = document.getElementById('homeContinueGrid');
    const topGrid = document.getElementById('homeTopGrid');
    const artistRow = document.getElementById('homeArtistRow');

    if (!history.length) {
      continueGrid.innerHTML = `
        <div class="home-empty">
          <p class="home-empty__title">Belum ada yang diputar</p>
          <p class="home-empty__body">Ketik judul lagu atau nama artist di kolom pencarian atas, lalu pilih dari hasilnya untuk mulai mendengarkan.</p>
        </div>
      `;
      topSection.style.display = 'none';
      artistSection.style.display = 'none';
      return;
    }

    topSection.style.display = '';
    artistSection.style.display = '';

    // Lanjutkan mendengarkan — track unik terbaru
    const recent = window.Stats.recentUnique(history, 8);
    continueGrid.innerHTML = '';
    recent.forEach((track) => {
      const card = document.createElement('button');
      card.className = 'home-card';
      card.innerHTML = trackCardHTML(track);
      card.querySelector('.home-card__title').textContent = track.title;
      card.querySelector('.home-card__artist').textContent = track.artist;
      card.addEventListener('click', () => onPlay(track));
      continueGrid.appendChild(card);
    });

    // Lagu paling sering diputar
    topGrid.innerHTML = '';
    if (!topTracksData.length) {
      topGrid.innerHTML = '<p class="empty-state">Belum ada data.</p>';
    } else {
      topTracksData.slice(0, 8).forEach((track) => {
        const card = document.createElement('button');
        card.className = 'home-card';
        card.innerHTML = trackCardHTML(track);
        card.querySelector('.home-card__title').textContent = track.title;
        card.querySelector('.home-card__artist').textContent = `${track.artist} · ${track.count}x diputar`;
        card.addEventListener('click', () => onPlay(track));
        topGrid.appendChild(card);
      });
    }

    // Artist favorit
    artistRow.innerHTML = '';
    if (!artistRankingData.length) {
      artistRow.innerHTML = '<p class="empty-state">Belum ada data.</p>';
    } else {
      artistRankingData.slice(0, 6).forEach((artist) => {
        const card = document.createElement('div');
        card.className = 'home-artist-card';
        card.innerHTML = `
          <div class="home-artist-card__avatar"><span>☺</span></div>
          <p class="home-artist-card__name"></p>
          <p class="home-artist-card__count">${artist.count}x diputar</p>
        `;
        card.querySelector('.home-artist-card__name').textContent = artist.name;
        artistRow.appendChild(card);
      });
    }
  }

  return {
    formatTime,
    switchTab,
    renderSearchResults,
    renderNowPlaying,
    renderNowPlayingPanel,
    setPlayButtonState,
    updateProgress,
    renderStats,
    renderArtistRanking,
    renderMoodGroups,
    renderHistory,
    renderHome,
    renderPlaylist,
  };
})();