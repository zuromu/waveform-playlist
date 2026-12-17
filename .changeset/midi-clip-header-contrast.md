---
'@waveform-playlist/ui-components': patch
---

A clip header's name is readable over the piano roll (#1253). In the default theme `clipHeaderBackgroundColor` was `rgba(0, 0, 0, 0.1)`, so a MIDI clip's header text (`#333`) sat on the dark piano roll (`#1a1a2e`) at 1.39:1, under WCAG 1.4.3's 4.5:1; the header background is now the opaque `#f5f5f5`, the theme's surface colour, so the text keeps its contrast whatever the clip draws behind it. The header's hover still mixes that colour at 87 %.
