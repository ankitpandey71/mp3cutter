/**
 * A drawing-resolution copy of a decoded buffer for the waveform view.
 *
 * Handing WaveSurfer these peaks (instead of the file URL) stops it decoding
 * the whole file a second time — which doubled memory and was the usual way a
 * long podcast crashed the tab. It must be a *copy*: WaveSurfer rescales peak
 * arrays in place when any value exceeds ±1, and decoded MP3s routinely do.
 *
 * Each point keeps the signed sample with the largest magnitude in its bucket,
 * so short transients still show up after downsampling.
 */
export const computePeaks = (
  buffer: AudioBuffer,
  pointsPerSecond = 200,
  maxPoints = 1_000_000
): Float32Array[] => {
  const channels = Math.min(2, buffer.numberOfChannels);
  const points = Math.max(1, Math.min(maxPoints, Math.ceil(buffer.duration * pointsPerSecond)));
  const bucket = buffer.length / points;

  return Array.from({ length: channels }, (_, ch) => {
    const data = buffer.getChannelData(ch);
    const out = new Float32Array(points);
    for (let p = 0; p < points; p++) {
      const start = Math.floor(p * bucket);
      const end = Math.min(data.length, Math.max(start + 1, Math.floor((p + 1) * bucket)));
      let max = 0;
      let signed = 0;
      for (let i = start; i < end; i++) {
        const v = data[i];
        const abs = v < 0 ? -v : v;
        if (abs > max) {
          max = abs;
          signed = v;
        }
      }
      out[p] = signed;
    }
    return out;
  });
};
