/**
 * lastfm.js
 * Wrapper untuk endpoint publik Last.fm (baca saja, tidak perlu OAuth/secret).
 * Docs: https://www.last.fm/api
 */
window.Lastfm = (function () {
  const BASE = 'https://ws.audioscrobbler.com/2.0/';

  function getKey() {
    const key = window.APP_CONFIG?.LASTFM_API_KEY;
    if (!key || key.startsWith('ISI_')) {
      throw new Error(
        'Last.fm API key belum diisi. Lengkapi window.APP_CONFIG.LASTFM_API_KEY di js/config.js.'
      );
    }
    return key;
  }

  async function call(params) {
    const url = new URL(BASE);
    url.search = new URLSearchParams({
      ...params,
      api_key: getKey(),
      format: 'json',
    }).toString();

    const res = await fetch(url.toString());
    const data = await res.json();
    if (data.error) {
      // Kode error Last.fm: 6 = user not found, 10 = invalid key, dst.
      throw new Error(`Last.fm error ${data.error}: ${data.message}`);
    }
    return data;
  }

  async function getTopArtists(username, { period = 'overall', limit = 10 } = {}) {
    const data = await call({
      method: 'user.gettopartists',
      user: username,
      period,
      limit,
    });
    const artists = data.topartists?.artist || [];
    return artists.map((a) => ({
      name: a.name,
      playcount: Number(a.playcount) || 0,
      url: a.url,
    }));
  }

  async function getTopTracks(username, { period = 'overall', limit = 10 } = {}) {
    const data = await call({
      method: 'user.gettoptracks',
      user: username,
      period,
      limit,
    });
    const tracks = data.toptracks?.track || [];
    return tracks.map((t) => ({
      name: t.name,
      artist: t.artist?.name,
      playcount: Number(t.playcount) || 0,
    }));
  }

  async function getRecentTracks(username, { limit = 20 } = {}) {
    const data = await call({
      method: 'user.getrecenttracks',
      user: username,
      limit,
    });
    const tracks = data.recenttracks?.track || [];
    return tracks.map((t) => ({
      name: t.name,
      artist: t.artist?.['#text'],
      playedAt: t.date?.uts ? new Date(Number(t.date.uts) * 1000).toISOString() : null,
      nowPlaying: !!t['@attr']?.nowplaying,
    }));
  }

  /**
   * Ambil tag genre teratas untuk satu lagu — dipakai untuk enrich
   * data yang diputar lewat YouTube (yang tidak punya info genre).
   */
  async function getTrackTopTag(artist, track) {
    try {
      const data = await call({ method: 'track.gettoptags', artist, track });
      const tag = data.toptags?.tag?.[0]?.name;
      return tag || null;
    } catch (err) {
      // Tag sering gak ketemu untuk lagu obscure — bukan error fatal
      return null;
    }
  }

  return { getTopArtists, getTopTracks, getRecentTracks, getTrackTopTag };
})();
