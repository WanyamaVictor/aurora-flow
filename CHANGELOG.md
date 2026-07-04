# Changelog

All notable changes to this project are documented here. The format is based on
Keep a Changelog, and this project adheres to Semantic Versioning.

## [1.1.0] - 2026-07-04

### Added
- Kaleidoscope symmetry mode with a fold-count control (Off / 2 / 4 / 6) that
  mirrors the particle rendering around the centre of the canvas.
- Auto-cycle palettes toggle that smoothly blends from one palette to the next
  over time.
- Three new palettes: Nebula, Forest, and Neon (now eight palettes in total).
- Fullscreen toggle button, plus the `F` keyboard shortcut.
- Subtle vignette overlay on the canvas to focus the composition.

### Changed
- Refined the control-panel styling: layered translucent background, gradient
  header divider, softer shadows, and clearer focus/hover states on inputs.
- Randomize can now occasionally choose a symmetric composition.
- Particles reference a palette slot rather than a fixed colour, so colours can
  update smoothly while auto-cycling.

## [1.0.0] - 2026-07-04

### Added
- Initial release.
