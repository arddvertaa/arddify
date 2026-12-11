/**
 * youtube.js
 * - Search lagu lewat YouTube Data API v3
 * - Playback lewat YouTube IFrame Player API (full track, gratis, tanpa login)
 *
 * Expose lewat window.YT_Module supaya gak bentrok sama namespace
 * global `YT` yang dibuat oleh iframe_api script.
 */
window.YT_Module = (function () {
  const SEARCH_ENDPOINT = 'https://www.googleapis.com/youtube/v3/search';
  let player = null;
  let isPlayerReady = false;
  let onStateChangeCb = null;
  let onTimeUpdateCb = null;
  let timeUpdateTimer = null;
  let currentTrack = null;

  /**
   * Cari video musik. Query ditambah " audio" secara implisit lewat
   * videoCategoryId=10 (Music) supaya hasil lebih relevan.
   */
  async function search(query) {
    const key = window.APP_CONFIG?.YOUTUBE_API_KEY;
    if (!key || key.startsWith('ISI_')) {
      throw new Error(
        'YouTube API key belum diisi. Lengkapi window.APP_CONFIG.YOUTUBE_API_KEY di js/config.js.'
      );
    }
    const params = new URLSearchParams({
      part: 'snippet',
      q: query,
      type: 'video',
      videoCategoryId: '10',
      maxResults: '12',
      key,
    });

    const res = await fetch(`${SEARCH_ENDPOINT}?${params.toString()}`);
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(`YouTube search gagal (${res.status}): ${body?.error?.message || res.statusText}`);
    }
    const data = await res.json();
    return (data.items || []).map((item) => ({
      videoId: item.id.videoId,
      title: item.snippet.title,
      artist: item.snippet.channelTitle,
      thumbnail: item.snippet.thumbnails?.default?.url || '',
    }));
  }

  /**
   * Dipanggil otomatis oleh script IFrame API setelah siap.
   * Nama fungsi ini WAJIB persis `onYouTubeIframeAPIReady` (dipanggil oleh script eksternal).
   */
  window.onYouTubeIframeAPIReady = function () {
    player = new YT.Player('ytPlayer', {
      height: '1',
      width: '1',
      playerVars: { playsinline: 1 },
      events: {
        onReady: () => { isPlayerReady = true; },
        onStateChange: (e) => {
          if (onStateChangeCb) onStateChangeCb(e.data);
          if (e.data === YT.PlayerState.PLAYING) startTimeUpdates();
          else stopTimeUpdates();
        },
      },
    });
  };

  function startTimeUpdates() {
    stopTimeUpdates();
    timeUpdateTimer = setInterval(() => {
      if (!player || !isPlayerReady) return;
      const current = player.getCurrentTime?.() || 0;
      const duration = player.getDuration?.() || 0;
      if (onTimeUpdateCb) onTimeUpdateCb(current, duration);
    }, 500);
  }
  function stopTimeUpdates() {
    if (timeUpdateTimer) clearInterval(timeUpdateTimer);
    timeUpdateTimer = null;
  }

  function playTrack(track) {
    if (!isPlayerReady) {
      console.warn('[YT_Module] Player belum siap, coba lagi sebentar.');
      return;
    }
    currentTrack = track;
    player.loadVideoById(track.videoId);
  }

  function togglePlayPause() {
    if (!isPlayerReady) return;
    const state = player.getPlayerState();
    if (state === YT.PlayerState.PLAYING) player.pauseVideo();
    else player.playVideo();
  }

  function seekTo(fraction) {
    if (!isPlayerReady) return;
    const duration = player.getDuration?.() || 0;
    player.seekTo(duration * fraction, true);
  }

  function getCurrentTrack() {
    return currentTrack;
  }

  function onStateChange(cb) { onStateChangeCb = cb; }
  function onTimeUpdate(cb) { onTimeUpdateCb = cb; }

  return {
    search,
    playTrack,
    togglePlayPause,
    seekTo,
    getCurrentTrack,
    onStateChange,
    onTimeUpdate,
  };
})();
