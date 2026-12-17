import { describe, it, expect } from 'vitest';
import { computePaddedFftRange } from '../src/computation/fftSampleRange';

// MAX_CANVAS_WIDTH === 1000. Expected values are hand-derived from the formula:
//   startPx = min(chunkIndex * 1000)
//   endPx   = max(chunkIndex * 1000 + widthPx)
//   sourceSamplesPerPixel = samplesPerPixel * sourceSampleRate / viewSampleRate
//   startSample = offset + floor(startPx * sourceSamplesPerPixel)
//   endSample   = min(offset + duration, offset + ceil(endPx * sourceSamplesPerPixel))
//   paddedStart = max(offset, startSample - fftSize)
//   paddedEnd   = min(offset + duration, endSample + fftSize)

// The rate pair of the existing cases: the pixel step needs no conversion.
const SAME_RATE = { viewSampleRate: 48_000, sourceSampleRate: 48_000 };

describe('computePaddedFftRange', () => {
  it('single full chunk from clip start, padded both sides', () => {
    expect(
      computePaddedFftRange({
        chunks: [{ chunkIndex: 0, widthPx: 1000 }],
        fftSize: 1024,
        offsetSamples: 0,
        durationSamples: 10_000_000,
        samplesPerPixel: 256,
        ...SAME_RATE,
      })
    ).toEqual({ paddedStart: 0, paddedEnd: 257024 });
  });

  it('middle chunk with a clip offset shifts the whole range', () => {
    expect(
      computePaddedFftRange({
        chunks: [{ chunkIndex: 2, widthPx: 1000 }],
        fftSize: 1000,
        offsetSamples: 100_000,
        durationSamples: 10_000_000,
        samplesPerPixel: 100,
        ...SAME_RATE,
      })
    ).toEqual({ paddedStart: 299_000, paddedEnd: 401_000 });
  });

  it('multi contiguous chunks with a narrower last chunk use the widest right edge', () => {
    expect(
      computePaddedFftRange({
        chunks: [
          { chunkIndex: 0, widthPx: 1000 },
          { chunkIndex: 1, widthPx: 1000 },
          { chunkIndex: 2, widthPx: 500 },
        ],
        fftSize: 512,
        offsetSamples: 0,
        durationSamples: 10_000_000,
        samplesPerPixel: 200,
        ...SAME_RATE,
      })
    ).toEqual({ paddedStart: 0, paddedEnd: 500_512 });
  });

  it('clamps the end to the clip (offset + duration), including the trailing pad', () => {
    expect(
      computePaddedFftRange({
        chunks: [{ chunkIndex: 0, widthPx: 1000 }],
        fftSize: 1000,
        offsetSamples: 0,
        durationSamples: 100_000,
        samplesPerPixel: 256,
        ...SAME_RATE,
      })
    ).toEqual({ paddedStart: 0, paddedEnd: 100_000 });
  });

  it('clamps the padded start to the clip offset', () => {
    expect(
      computePaddedFftRange({
        chunks: [{ chunkIndex: 0, widthPx: 1000 }],
        fftSize: 5000,
        offsetSamples: 1000,
        durationSamples: 10_000_000,
        samplesPerPixel: 100,
        ...SAME_RATE,
      })
    ).toEqual({ paddedStart: 1000, paddedEnd: 106_000 });
  });

  it('rounds the end up (ceil) for a fractional samples-per-pixel', () => {
    // endPx = 1999, 1999 * 0.5 = 999.5 → ceil 1000; startPx = 1000, *0.5 = 500 (exact)
    expect(
      computePaddedFftRange({
        chunks: [{ chunkIndex: 1, widthPx: 999 }],
        fftSize: 0,
        offsetSamples: 0,
        durationSamples: 10_000_000,
        samplesPerPixel: 0.5,
        ...SAME_RATE,
      })
    ).toEqual({ paddedStart: 500, paddedEnd: 1000 });
  });

  it('converts the pixel step to the source rate (44.1 kHz buffer on a 48 kHz context)', () => {
    // sourceSpp = 256 * 44100 / 48000 = 235.2; endPx = 1000 → ceil(235200) = 235200
    // (the bug read 1000 * 256 = 256000 buffer samples instead, ~9% too far).
    expect(
      computePaddedFftRange({
        chunks: [{ chunkIndex: 0, widthPx: 1000 }],
        fftSize: 1024,
        offsetSamples: 0,
        durationSamples: 10_000_000,
        samplesPerPixel: 256,
        viewSampleRate: 48_000,
        sourceSampleRate: 44_100,
      })
    ).toEqual({ paddedStart: 0, paddedEnd: 236_224 });
  });

  it('keeps the buffer-rate offset and converts only the pixel part', () => {
    // sourceSpp = 100 * 44100 / 48000 = 91.875
    // startPx = 2000 → floor(183750) = 183750; paddedStart = 100000 + 183750 - 1000
    // endPx   = 3000 → ceil(275625)   = 275625; paddedEnd   = 100000 + 275625 + 1000
    expect(
      computePaddedFftRange({
        chunks: [{ chunkIndex: 2, widthPx: 1000 }],
        fftSize: 1000,
        offsetSamples: 100_000,
        durationSamples: 10_000_000,
        samplesPerPixel: 100,
        viewSampleRate: 48_000,
        sourceSampleRate: 44_100,
      })
    ).toEqual({ paddedStart: 282_750, paddedEnd: 376_625 });
  });
});
