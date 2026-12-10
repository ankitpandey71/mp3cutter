/**
 * Band-limited resampling: a Kaiser-windowed sinc low-pass evaluated from a
 * polyphase table.
 *
 * Plain linear interpolation (what this replaced) has no anti-aliasing filter,
 * so speeding audio up folds everything above the new Nyquist frequency back
 * into the audible band — cymbals and "s" sounds turn metallic on a 2× or
 * +12-semitone edit. Here the cut-off follows the step, so content that can't
 * be represented at the new rate is removed instead of aliased.
 */

/** Zero crossings of the sinc on each side, at the cut-off frequency. */
const ZERO_CROSSINGS = 16;
/** Fractional positions in the table; the time error is under 1/2048 sample. */
const PHASES = 1024;
/** ~80 dB stop-band. */
const KAISER_BETA = 8;
/** Pass-band edge as a share of the (output-limited) Nyquist frequency. */
const PASSBAND = 0.95;

const besselI0 = (x: number): number => {
  let sum = 1;
  let term = 1;
  const half = x / 2;
  for (let k = 1; k < 64; k++) {
    term *= (half / k) * (half / k);
    sum += term;
    if (term < sum * 1e-12) break;
  }
  return sum;
};

interface Kernel {
  /** Input samples on each side of the interpolation point */
  half: number;
  taps: number;
  /** (PHASES + 1) rows of `taps` coefficients, each row normalised to unity DC gain */
  table: Float32Array;
}

const kernels = new Map<number, Kernel>();

const kernelFor = (cutoff: number): Kernel => {
  const key = Math.round(cutoff * 10000);
  const cached = kernels.get(key);
  if (cached) return cached;

  const half = Math.ceil(ZERO_CROSSINGS / cutoff);
  const taps = half * 2;
  const table = new Float32Array((PHASES + 1) * taps);
  const norm = besselI0(KAISER_BETA);

  for (let p = 0; p <= PHASES; p++) {
    const frac = p / PHASES;
    const row = p * taps;
    let sum = 0;
    for (let k = 0; k < taps; k++) {
      // Distance from the interpolation point to input sample (i0 - half + 1 + k)
      const x = k - half + 1 - frac;
      const r = x / half;
      if (Math.abs(r) >= 1) continue;
      const u = Math.PI * cutoff * x;
      const sinc = u === 0 ? 1 : Math.sin(u) / u;
      const window = besselI0(KAISER_BETA * Math.sqrt(1 - r * r)) / norm;
      const value = sinc * window;
      table[row + k] = value;
      sum += value;
    }
    if (sum !== 0) for (let k = 0; k < taps; k++) table[row + k] /= sum;
  }

  const kernel = { half, taps, table };
  kernels.set(key, kernel);
  return kernel;
};

/**
 * Resamples one channel. `step` is how many input samples each output sample
 * advances: 2 halves the length (and doubles the pitch when played back at the
 * same rate), 0.5 doubles it. Writes `[from, to)` of the output so long jobs can
 * be split into chunks between UI updates.
 */
export const resampleRange = (
  src: Float32Array,
  dst: Float32Array,
  step: number,
  from = 0,
  to = dst.length
): void => {
  const cutoff = PASSBAND * Math.min(1, 1 / step);
  const { half, taps, table } = kernelFor(cutoff);
  const n = src.length;

  for (let j = from; j < to; j++) {
    const pos = j * step;
    const i0 = Math.floor(pos);
    const row = Math.round((pos - i0) * PHASES) * taps;
    const first = i0 - half + 1;
    let acc = 0;
    if (first >= 0 && first + taps <= n) {
      for (let k = 0; k < taps; k++) acc += src[first + k] * table[row + k];
    } else {
      for (let k = 0; k < taps; k++) {
        const idx = first + k;
        if (idx >= 0 && idx < n) acc += src[idx] * table[row + k];
      }
    }
    dst[j] = acc;
  }
};

const CHUNK = 1 << 16;

const yieldToUi = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

/**
 * Resamples every channel of `channels` into new arrays of `outLength`,
 * yielding to the UI between chunks and reporting progress from 0 to 1.
 */
export const resampleChannels = async (
  channels: Float32Array[],
  step: number,
  outLength: number,
  onProgress?: (fraction: number) => void
): Promise<Float32Array[]> => {
  const total = Math.max(1, channels.length * outLength);
  let done = 0;
  const outputs: Float32Array[] = [];
  for (const src of channels) {
    const dst = new Float32Array(Math.max(1, outLength));
    for (let from = 0; from < outLength; from += CHUNK) {
      const to = Math.min(outLength, from + CHUNK);
      resampleRange(src, dst, step, from, to);
      done += to - from;
      onProgress?.(done / total);
      await yieldToUi();
    }
    outputs.push(dst);
  }
  onProgress?.(1);
  return outputs;
};
