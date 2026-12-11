/**
 * charts.js
 * Visualisasi statistik pakai Canvas API murni — tanpa library eksternal,
 * sesuai preferensi stack (vanilla only).
 */
window.Charts = (function () {
  const palette = ['#2FBF71', '#D9C79E', '#6FA8DC', '#B79CED', '#7A8AA6', '#9B9B9B'];

  function clear(ctx, canvas) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  /**
   * Horizontal bar chart — cocok untuk label teks panjang (judul lagu).
   */
  function barChart(canvasId, data) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    clear(ctx, canvas);

    if (!data.length) {
      ctx.fillStyle = '#9B9B9B';
      ctx.font = '13px Manrope, sans-serif';
      ctx.fillText('Belum ada data untuk ditampilkan.', 12, 24);
      return;
    }

    const padding = 12;
    const rowHeight = (canvas.height - padding * 2) / data.length;
    const maxVal = Math.max(...data.map((d) => d.count));
    const labelWidth = 160;
    const barAreaWidth = canvas.width - labelWidth - padding * 2;

    ctx.font = '12px Manrope, sans-serif';
    ctx.textBaseline = 'middle';

    data.forEach((d, i) => {
      const y = padding + i * rowHeight + rowHeight / 2;
      const barW = maxVal > 0 ? (d.count / maxVal) * barAreaWidth : 0;

      // Label (dipotong kalau kepanjangan)
      ctx.fillStyle = '#F5F5F5';
      const label = d.title.length > 22 ? d.title.slice(0, 21) + '…' : d.title;
      ctx.fillText(label, padding, y);

      // Bar
      ctx.fillStyle = palette[i % palette.length];
      ctx.fillRect(labelWidth, y - rowHeight * 0.28, barW, rowHeight * 0.56);

      // Count
      ctx.fillStyle = '#9B9B9B';
      ctx.fillText(String(d.count), labelWidth + barW + 8, y);
    });
  }

  /**
   * Donut chart sederhana untuk distribusi genre.
   */
  function donutChart(canvasId, counts) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    clear(ctx, canvas);

    const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 6);
    const total = entries.reduce((sum, [, v]) => sum + v, 0);

    const cx = 110;
    const cy = canvas.height / 2;
    const rOuter = 80;
    const rInner = 48;

    if (!total) {
      ctx.fillStyle = '#9B9B9B';
      ctx.font = '13px Manrope, sans-serif';
      ctx.fillText('Belum ada data genre.', 12, 24);
      return;
    }

    let startAngle = -Math.PI / 2;
    entries.forEach(([name, value], i) => {
      const sliceAngle = (value / total) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, rOuter, startAngle, startAngle + sliceAngle);
      ctx.closePath();
      ctx.fillStyle = palette[i % palette.length];
      ctx.fill();
      startAngle += sliceAngle;
    });

    // Lubang tengah (efek donut)
    ctx.beginPath();
    ctx.arc(cx, cy, rInner, 0, Math.PI * 2);
    ctx.fillStyle = '#141414';
    ctx.fill();

    // Legend
    let legendY = 20;
    ctx.font = '12px Manrope, sans-serif';
    ctx.textBaseline = 'middle';
    entries.forEach(([name, value], i) => {
      const lx = 220;
      ctx.fillStyle = palette[i % palette.length];
      ctx.fillRect(lx, legendY - 5, 10, 10);
      ctx.fillStyle = '#F5F5F5';
      ctx.fillText(`${name} (${value})`, lx + 16, legendY);
      legendY += 20;
    });
  }

  return { barChart, donutChart };
})();