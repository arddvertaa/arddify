/**
 * stats.js
 * Semua fungsi murni (pure function): terima history array, kembalikan
 * data olahan. Gak nyentuh DOM — biar gampang dites & dipakai ulang.
 */
window.Stats = (function () {
  // Peta kata kunci genre/tag -> kategori mood.
  // Last.fm tag itu bebas teks (folksonomy), jadi dicocokkan via includes().
  const MOOD_KEYWORDS = {
    chill: ['chill', 'lofi', 'ambient', 'acoustic', 'jazz', 'soul', 'r&b'],
    hype: ['edm', 'electronic', 'dance', 'hip hop', 'hip-hop', 'rap', 'rock', 'metal', 'punk'],
    focus: ['instrumental', 'classical', 'piano', 'study', 'post-rock'],
    sad: ['sad', 'ballad', 'emo', 'blues', 'melancholy'],
    happy: ['pop', 'happy', 'summer', 'indie pop', 'funk'],
  };

  function classifyMood(genre) {
    if (!genre) return 'chill'; // default netral kalau genre gak diketahui
    const g = genre.toLowerCase();
    for (const [mood, keywords] of Object.entries(MOOD_KEYWORDS)) {
      if (keywords.some((k) => g.includes(k))) return mood;
    }
    return 'chill';
  }

  function summarize(history) {
    const totalPlays = history.length;
    const artistSet = new Set(history.map((h) => h.artist));
    const genreCounts = {};
    let totalSeconds = 0;

    history.forEach((h) => {
      totalSeconds += h.durationSec || 0;
      if (h.genre) genreCounts[h.genre] = (genreCounts[h.genre] || 0) + 1;
    });

    const topGenreEntry = Object.entries(genreCounts).sort((a, b) => b[1] - a[1])[0];

    return {
      totalPlays,
      uniqueArtists: artistSet.size,
      topGenre: topGenreEntry ? topGenreEntry[0] : '—',
      totalMinutes: Math.round(totalSeconds / 60),
      genreCounts,
    };
  }

  function topTracks(history, limit = 8) {
    const counts = {};
    history.forEach((h) => {
      const key = h.videoId;
      if (!counts[key]) counts[key] = { videoId: h.videoId, title: h.title, artist: h.artist, count: 0 };
      counts[key].count += 1;
    });
    return Object.values(counts)
      .sort((a, b) => b.count - a.count)
      .slice(0, limit);
  }

  /**
   * Track unik terbaru (dedupe by videoId, urut dari yang paling baru diputar).
   * Dipakai untuk kartu "Lanjutkan mendengarkan" di Beranda.
   */
  function recentUnique(history, limit = 8) {
    const seen = new Set();
    const result = [];
    for (const h of history) {
      if (seen.has(h.videoId)) continue;
      seen.add(h.videoId);
      result.push(h);
      if (result.length >= limit) break;
    }
    return result;
  }

  function artistRanking(history, limit = 10) {
    const counts = {};
    history.forEach((h) => {
      counts[h.artist] = (counts[h.artist] || 0) + 1;
    });
    const max = Math.max(1, ...Object.values(counts));
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([name, count]) => ({ name, count, pct: Math.round((count / max) * 100) }));
  }

  function moodGroups(history) {
    const groups = { chill: [], hype: [], focus: [], sad: [], happy: [] };
    const seen = new Set();
    history.forEach((h) => {
      const mood = classifyMood(h.genre);
      const key = `${mood}:${h.videoId}`;
      if (seen.has(key)) return; // hindari duplikat track di playlist yang sama
      seen.add(key);
      groups[mood].push(h);
    });
    return groups;
  }

  return { classifyMood, summarize, topTracks, artistRanking, moodGroups, recentUnique };
})();