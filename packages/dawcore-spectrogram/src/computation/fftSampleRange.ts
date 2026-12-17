import { MAX_CANVAS_WIDTH } from '@waveform-playlist/core';

/**
 * Pure math for the window-padded, clip-clamped sample range covered by a set of
 * render chunks.
 *
 * Shared by `SpectrogramOrchestrator.renderGroupOnce` and the React
 * `computeChunkSampleRange` so both FFT pipelines compute the *same* range for the
 * same chunks — a padding/clamping change to one used to silently diverge the two
 * (the #554 drift class, with no cross-package test to catch it).
 *
 * Computing per-batch ranges on demand avoids allocating one giant FFT array for a
 * full clip (which OOMs on 1hr+ files). The range is padded by one FFT window on
 * each side to avoid edge artifacts, clamped to the clip's sample bounds.
 */
export interface PaddedFftRangeParams {
  /** Chunks in the render group: clip-relative chunk index + rendered pixel width. */
  chunks: Array<{ chunkIndex: number; widthPx: number }>;
  /** FFT window size (samples) used to pad the range against edge artifacts. */
  fftSize: number;
  /** The clip's start position within its audio file (AudioClip.offsetSamples). */
  offsetSamples: number;
  /** The clip's duration (samples). */
  durationSamples: number;
  /** Samples per pixel on the timeline, at `viewSampleRate`. */
  samplesPerPixel: number;
  /** Sample rate of the timeline the chunks are laid out on (the editor's/engine's rate). */
  viewSampleRate: number;
  /**
   * Sample rate of `offsetSamples`, `durationSamples` and the audio the FFT
   * reads (the clip's AudioBuffer rate).
   */
  sourceSampleRate: number;
}

export function computePaddedFftRange({
  chunks,
  fftSize,
  offsetSamples,
  durationSamples,
  samplesPerPixel,
  viewSampleRate,
  sourceSampleRate,
}: PaddedFftRangeParams): { paddedStart: number; paddedEnd: number } {
  // Clip-relative pixels: chunk k starts at clip pixel k * MAX_CANVAS_WIDTH by the
  // chunked-canvas layout contract. `endPx` uses each chunk's own right edge so a
  // narrower last chunk (the only chunk that can be < MAX_CANVAS_WIDTH) is honored.
  const startPx = Math.min(...chunks.map((c) => c.chunkIndex * MAX_CANVAS_WIDTH));
  const endPx = Math.max(...chunks.map((c) => c.chunkIndex * MAX_CANVAS_WIDTH + c.widthPx));

  // A pixel step is measured on the timeline (view rate), but the range
  // indexes the clip's own buffer: convert it to source samples before adding
  // it to the buffer-rate offset. Without this a 44.1 kHz file on a 48 kHz
  // context reads about 9% too far into the buffer.
  const sourceSamplesPerPixel = samplesPerPixel * (sourceSampleRate / viewSampleRate);

  const startSample = offsetSamples + Math.floor(startPx * sourceSamplesPerPixel);
  const endSample = Math.min(
    offsetSamples + durationSamples,
    offsetSamples + Math.ceil(endPx * sourceSamplesPerPixel)
  );

  const paddedStart = Math.max(offsetSamples, startSample - fftSize);
  const paddedEnd = Math.min(offsetSamples + durationSamples, endSample + fftSize);

  return { paddedStart, paddedEnd };
}
