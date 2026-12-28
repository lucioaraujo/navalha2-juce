// Match the binning in src/core/WaveformPeaks.cpp and the 2048-bin JUCE cache.
export function buildWaveformPeaks(left, right) {
  const frames = left.length;
  const count = Math.min(2048, frames);
  const peaks = new Float32Array(count * 4);
  for (let bin = 0; bin < count; ++bin) {
    const first = Math.floor(bin * frames / count);
    const end = Math.floor((bin + 1) * frames / count);
    let minL = Infinity, maxL = -Infinity, minR = Infinity, maxR = -Infinity;
    for (let frame = first; frame < end; ++frame) {
      const l = left[frame], r = right[frame];
      if (l < minL) minL = l;
      if (l > maxL) maxL = l;
      if (r < minR) minR = r;
      if (r > maxR) maxR = r;
    }
    const offset = bin * 4;
    peaks[offset] = Number.isFinite(minL) ? minL : 0;
    peaks[offset + 1] = Number.isFinite(maxL) ? maxL : 0;
    peaks[offset + 2] = Number.isFinite(minR) ? minR : 0;
    peaks[offset + 3] = Number.isFinite(maxR) ? maxR : 0;
  }
  return peaks;
}

function peakPaths(peaks, width, height) {
  const bins = peaks.length / 4;
  const columns = Math.min(width, bins);
  const paths = [new Path2D(), new Path2D()];
  const centre = Math.floor(height / 2);
  const amplitude = height * 0.38;
  for (let x = 0; x < columns; ++x) {
    const first = Math.floor(x * bins / columns) * 4;
    const end = Math.floor((x + 1) * bins / columns) * 4;
    for (let channel = 0; channel < 2; ++channel) {
      let minimum = 1, maximum = -1;
      for (let offset = first + channel * 2; offset < end; offset += 4) {
        minimum = Math.min(minimum, peaks[offset]);
        maximum = Math.max(maximum, peaks[offset + 1]);
      }
      const top = centre - maximum * amplitude;
      paths[channel].rect(Math.floor(x * width / columns), top,
        Math.ceil(width / columns), Math.max(1, (maximum - minimum) * amplitude));
    }
  }
  return paths;
}

export function paintWaveforms(canvas, lanes, splitRatio, dragTarget = null) {
  const width = canvas.clientWidth, height = canvas.clientHeight;
  if (!width || !height) return;
  const scale = Math.min(2, window.devicePixelRatio || 1);
  const pixelWidth = Math.round(width * scale), pixelHeight = Math.round(height * scale);
  if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
  if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
  const g = canvas.getContext('2d');
  g.setTransform(pixelWidth / width, 0, 0, pixelHeight / height, 0, 0);
  g.clearRect(0, 0, width, height);
  const dividerY = Math.max(6, Math.min(height - 6,
    Math.round(6 + (height - 12) * splitRatio)));
  const bounds = [[0, dividerY - 6], [dividerY + 6, height]];
  lanes.forEach((lane, index) => {
    const [top, bottom] = bounds[index];
    const insetX = 4, insetY = 3;
    const laneX = insetX, laneY = top + insetY;
    const laneWidth = Math.max(1, width - insetX * 2);
    const laneHeight = Math.max(1, bottom - top - insetY * 2);
    const accent = index === 0 ? '#ffd84a' : '#e01820';
    const active = lane.active;
    const dragActive = dragTarget === index;
    const surface = index === 0 ? '#2c2b1a' : '#291415';
    g.save();
    g.fillStyle = dragActive
      ? index === 0 ? 'rgba(255, 216, 74, 0.18)' : 'rgba(224, 24, 32, 0.18)'
      : active ? surface : '#101313';
    g.fillRect(laneX, laneY, laneWidth, laneHeight);
    g.lineWidth = dragActive || active ? 2 : 1;
    g.strokeStyle = dragActive ? (index === 0 ? '#fff08a' : '#ff5057')
      : active ? (index === 0 ? '#ffd84a' : '#e01820')
      : index === 0 ? '#756f42' : '#6c3438';
    g.strokeRect(laneX + g.lineWidth / 2, laneY + g.lineWidth / 2,
      Math.max(0, laneWidth - g.lineWidth), Math.max(0, laneHeight - g.lineWidth));
    g.translate(laneX, laneY);
    g.fillStyle = '#343b3b';
    g.fillRect(0, Math.floor(laneHeight / 2), laneWidth, 1);
    g.font = 'bold 10px "DejaVu Sans Mono", monospace';
    if (!lane.wave) {
      g.fillStyle = '#a2a8a6';
      g.textAlign = 'center';
      g.fillText(lane.emptyLabel, laneWidth / 2, laneHeight / 2 + 3,
        Math.max(1, laneWidth - 16));
    } else {
      const wave = lane.wave;
      if (wave.width !== laneWidth || wave.height !== laneHeight) {
        wave.paths = peakPaths(wave.peaks, laneWidth, laneHeight);
        wave.width = laneWidth;
        wave.height = laneHeight;
      }
      g.fillStyle = '#e8ebe8';
      g.fill(wave.paths[0]);
      g.fillStyle = '#78828ab8';
      g.fill(wave.paths[1]);

      const [selectionStart, selectionEnd] = lane.selection;
      const start = selectionStart * laneWidth;
      const end = selectionEnd * laneWidth;
      const selectionColour = lane.editingSlice ? '#64d8ff' : '#fff08a';
      g.fillStyle = selectionColour + (active ? '29' : '12');
      g.fillRect(start, 0, Math.max(1, end - start), laneHeight);
      g.fillStyle = selectionColour + (active ? 'e6' : '57');
      g.fillRect(Math.floor(start), 0, 1, laneHeight);
      g.fillRect(Math.min(laneWidth - 1, Math.floor(end)), 0, 1, laneHeight);

      g.textAlign = 'left';
      g.fillStyle = accent;
      let previousEnd = -1;
      lane.cuts.forEach(([first, last], cutIndex) => {
        const x = Math.floor(first * laneWidth);
        g.fillRect(x, 0, 1, laneHeight);
        if (previousEnd > 0 && previousEnd !== x)
          g.fillRect(Math.min(laneWidth - 1, previousEnd), 0, 1, laneHeight);
        if (last - first >= 22 / laneWidth)
          g.fillText(String(cutIndex), x + 3, Math.min(35, laneHeight - 5));
        previousEnd = Math.floor(last * laneWidth);
      });
      if (previousEnd >= 0)
        g.fillRect(Math.min(laneWidth - 1, previousEnd), 0, 1, laneHeight);

      if (lane.playhead >= 0) {
        const x = Math.min(laneWidth - 1, Math.round(lane.playhead * laneWidth));
        g.fillStyle = index === 0 ? '#fff08a' : '#f37b80';
        g.fillRect(x - 1, 0, 2, laneHeight);
        g.beginPath();
        g.moveTo(x - 6, 0);
        g.lineTo(x + 6, 0);
        g.lineTo(x, 8);
        g.fill();
      }
      if (lane.readout) {
        const readoutWidth = Math.max(0, Math.min(224, laneWidth - 116));
        if (readoutWidth > 0) {
          g.fillStyle = 'rgba(8, 10, 10, 0.9)';
          g.fillRect(laneWidth - readoutWidth, 2, readoutWidth, 18);
          g.fillStyle = index === 0 ? '#fff08a' : '#f37b80';
          g.font = 'bold 9px "DejaVu Sans Mono", monospace';
          g.textAlign = 'right';
          g.textBaseline = 'middle';
          g.fillText(lane.readout, laneWidth - 2, 11, Math.max(1, readoutWidth - 4));
        }
      }
    }
    g.font = 'bold 10px "DejaVu Sans Mono", monospace';
    g.textAlign = 'left';
    g.textBaseline = 'alphabetic';
    g.fillStyle = active ? (index === 0 ? '#fff08a' : '#ff5057') : '#a2a8a6';
    g.fillText(`SOURCE ${index === 0 ? 'A' : 'B'}`, 5, Math.min(34, laneHeight - 4));
    g.restore();
  });
}

export function waveformTime(seconds) {
  const ms = Math.round(seconds * 1000);
  return `${String(Math.floor(ms / 60000)).padStart(2, '0')}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}.${String(ms % 1000).padStart(3, '0')}`;
}
