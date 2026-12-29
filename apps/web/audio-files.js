export const sourceExtension = /\.(wav|wave|aif|aiff|aifc|flac|ogg|oga|mp3)$/i;
export const maxFileBytes = 32 * 1024 * 1024;
const maxEncodedFrames = 3_000_000;

function riffHeader(rate, frames, channels, bits, format = 1) {
  const align = channels * (bits / 8);
  const header = new Uint8Array(44);
  const view = new DataView(header.buffer);
  const write = (offset, text) => {
    for (let i = 0; i < text.length; i++) header[offset + i] = text.charCodeAt(i);
  };
  write(0, 'RIFF');
  view.setUint32(4, 36 + align * frames + ((align * frames) % 2), true);
  write(8, 'WAVEfmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, format, true);
  view.setUint16(22, channels, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * align, true);
  view.setUint16(32, align, true);
  view.setUint16(34, bits, true);
  write(36, 'data');
  view.setUint32(40, align * frames, true);
  return header;
}

export function encodeProjectSource(rate, left, right) {
  const bytes = new Uint8Array(44 + left.length * 8);
  bytes.set(riffHeader(rate, left.length, 2, 32, 3));
  const view = new DataView(bytes.buffer);
  for (let i = 0; i < left.length; i++) {
    view.setFloat32(44 + i * 8, left[i], true);
    view.setFloat32(48 + i * 8, right[i], true);
  }
  return bytes;
}

export function createTakeEncoder(rate, sampleFormat) {
  const bits = { PCM16: 16, PCM24: 24, FLOAT32: 32 }[sampleFormat];
  if (!bits) throw new Error('Unsupported WAV format');
  const float = sampleFormat === 'FLOAT32';
  const bytesPerSample = bits / 8;
  const integerMaximum = 2 ** (bits - 1) - 1;
  const parts = [];
  let samples = 0;
  // Match WavStreamWriter, including one deterministic TPDF stream across chunks.
  let ditherState = 0x4e41564c;
  function ditherDraw() {
    ditherState ^= ditherState << 13;
    ditherState ^= ditherState >>> 17;
    ditherState ^= ditherState << 5;
    return (ditherState >>> 8) / 16777216;
  }
  return {
    append({ chunk, count }) {
      const bytes = new Uint8Array(count * bytesPerSample);
      const view = new DataView(bytes.buffer);
      for (let i = 0; i < count; ++i) {
        const offset = i * bytesPerSample;
        const sample = Number.isFinite(chunk[i]) ? chunk[i] : 0;
        if (float) {
          view.setFloat32(offset, sample, true);
          continue;
        }
        const scaled = Math.max(-1, Math.min(1, sample)) * integerMaximum;
        const dithered = scaled + (ditherDraw() - ditherDraw());
        const rounded = dithered < 0 ? -Math.round(-dithered) : Math.round(dithered);
        const value = Math.max(-integerMaximum, Math.min(integerMaximum, rounded));
        bytes[offset] = value;
        bytes[offset + 1] = value >> 8;
        if (bits === 24) bytes[offset + 2] = value >> 16;
      }
      parts.push(bytes);
      samples += count;
    },
    finish() {
      if (samples === 0) return null;
      const header = riffHeader(rate, samples / 2, 2, bits, float ? 3 : 1);
      return new Blob([header, ...parts], { type: 'audio/wav' });
    }
  };
}

export function encodeStereoPcm24(rate, left, right) {
  if (!Number.isFinite(rate) || rate < 8000 || rate > 192000
      || !left?.length || left.length !== right?.length
      || left.length > maxEncodedFrames)
    throw new Error('TRACK MASTER output exceeds web limits.');
  const dataBytes = left.length * 6;
  const bytes = new Uint8Array(44 + dataBytes);
  bytes.set(riffHeader(rate, left.length, 2, 24));
  const scale = 0x800000;
  for (let frame = 0; frame < left.length; ++frame) {
    for (let channel = 0; channel < 2; ++channel) {
      const sample = Number(channel ? right[frame] : left[frame]);
      if (!Number.isFinite(sample)) throw new Error('TRACK MASTER output contains a non-finite sample.');
      const clipped = Math.max(-1, Math.min(1, sample));
      let value = Math.round(clipped * (clipped < 0 ? scale : scale - 1));
      if (value < 0) value += 0x1000000;
      const offset = 44 + frame * 6 + channel * 3;
      bytes[offset] = value & 0xff;
      bytes[offset + 1] = (value >>> 8) & 0xff;
      bytes[offset + 2] = (value >>> 16) & 0xff;
    }
  }
  return new Blob([bytes], { type: 'audio/wav' });
}

// Convert the original PCM bytes to RIFF so decodeAudioData can resample
// AIFF even on browsers whose native decoder does not recognize its container.
export function normalizeAiff(bytes) {
  const view = new DataView(bytes);
  if (view.byteLength < 12 || view.getUint32(0) !== 0x464f524d) return bytes;
  const kind = view.getUint32(8);
  if (kind !== 0x41494646 && kind !== 0x41494643) return bytes;
  const limit = 8 + view.getUint32(4);
  let format, data;
  if (limit > view.byteLength) throw new Error('Arquivo AIFF incompleto.');
  for (let i = 12; i + 8 <= limit;) {
    const id = view.getUint32(i);
    const size = view.getUint32(i + 4);
    const start = i + 8;
    const end = start + size;
    if (end > limit) throw new Error('Arquivo AIFF incompleto.');
    if (id === 0x434f4d4d && size >= (kind === 0x41494643 ? 22 : 18)) {
      const exponent = view.getUint16(start + 8) - 16383;
      const fraction = view.getUint32(start + 10) / 2 ** 31
        + view.getUint32(start + 14) / 2 ** 63;
      format = {
        channels: view.getUint16(start), frames: view.getUint32(start + 2),
        bits: view.getUint16(start + 6), rate: Math.round(fraction * 2 ** exponent),
        encoding: kind === 0x41494643 ? view.getUint32(start + 18) : 0x4e4f4e45
      };
    } else if (id === 0x53534e44 && size >= 8) {
      data = { start: start + 8 + view.getUint32(start), end };
    }
    i = end + (size % 2);
  }
  if (!format || !data) throw new Error('Arquivo AIFF incompleto.');
  const { channels, frames, bits, rate, encoding } = format;
  if (![0x4e4f4e45, 0x736f7774].includes(encoding) || ![8, 16, 24, 32].includes(bits))
    throw new Error('AIFF requer PCM de 8, 16, 24 ou 32 bits.');
  if (![1, 2].includes(channels) || rate < 8000 || rate > 192000 || !frames || frames > maxEncodedFrames)
    throw new Error('AIFF requer áudio mono ou estéreo dentro do limite da fonte.');
  const stride = bits / 8;
  const length = frames * channels * stride;
  if (data.start + length > data.end) throw new Error('Arquivo AIFF incompleto.');
  const input = new Uint8Array(bytes, data.start, length);
  const wave = new Uint8Array(44 + length + (length % 2));
  wave.set(riffHeader(rate, frames, channels, bits));
  for (let i = 0; i < length; i += stride) {
    if (stride === 1) {
      wave[44 + i] = input[i] ^ 128;
    } else {
      for (let j = 0; j < stride; ++j)
        wave[44 + i + j] = input[i + (encoding === 0x736f7774 ? j : stride - 1 - j)];
    }
  }
  return wave.buffer;
}

export function exampleFile(index) {
  const rate = 24000;
  const frames = 2 * rate;
  const bytes = new Uint8Array(44 + frames * 4);
  bytes.set(riffHeader(rate, frames, 2, 16));
  const pcm = new DataView(bytes.buffer);
  const frequencies = index === 0 ? [110, 82, 98, 65] : [293, 220, 196, 146];
  for (let i = 0; i < frames; ++i) {
    const time = i / rate;
    const step = Math.floor(time * 4);
    const phase = time - step / 4;
    const frequency = frequencies[step % frequencies.length];
    const envelope = Math.min(1, phase * 150) * Math.exp(-phase * (index ? 8 : 14));
    const tone = Math.sin(2 * Math.PI * phase * frequency);
    const color = Math.sin(2 * Math.PI * phase * frequency * (index ? 2.01 : 1.5));
    pcm.setInt16(44 + i * 4, envelope * (tone + 0.3 * color) * 9500, true);
    pcm.setInt16(46 + i * 4, envelope * (tone - 0.25 * color) * 9500, true);
  }
  return new File([bytes], `Exemplo ${'AB'[index]}.wav`, { type: 'audio/wav' });
}
