---
'@dawcore/spectrogram': patch
'@waveform-playlist/spectrogram': patch
'@dawcore/components': patch
---

A spectrogram of a clip whose audio buffer rate differs from the editor's rate now reads the right part of the buffer (#1263). `computePaddedFftRange` added a pixel step measured at the timeline's rate to sample offsets in the buffer's rate; it now converts `samplesPerPixel` from the view rate to the source rate first, so a 44.1 kHz file on a 48 kHz context no longer reads about 9% too far. `ViewportState` carries the view `sampleRate` for it, and both `<daw-editor>` and the React `SpectrogramProvider` pass their buffer's rate.
