/**
 * config.js
 * Isi API key kamu di sini. JANGAN commit file ini ke repo publik
 * dengan key asli — masukkan ke .gitignore kalau perlu.
 *
 * YouTube Data API v3 key:
 *  - Buat di https://console.cloud.google.com/apis/credentials
 *  - Aktifkan "YouTube Data API v3"
 *  - WAJIB set HTTP referrer restriction ke domain kamu supaya key
 *    gak disalahgunakan orang lain walau kelihatan di client-side.
 *
 * Last.fm API key:
 *  - Buat di https://www.last.fm/api/account/create
 *  - Cukup butuh api_key untuk baca data publik (getTopArtists, dst),
 *    TIDAK butuh shared secret karena kita tidak melakukan write/scrobble.
 */
window.APP_CONFIG = {
  YOUTUBE_API_KEY: 'AIzaSyDG8RMCYvrC-BI0TSSLxzOEPWMDz3h8l2M',
  LASTFM_API_KEY: '	52e59b61b1d6f0d517ab2a00c9e202aa',
};
