# Aurora Flow

An interactive generative-art toy. Thousands of particles drift through an animated [flow field](https://en.wikipedia.org/wiki/Vector_field) driven by 3D simplex noise, painting smooth ribbons of light. Move your mouse to push the current around, tweak the parameters, and save the result as a wallpaper.

![version](https://img.shields.io/badge/version-1.1.0-blue) ![tech](https://img.shields.io/badge/Canvas-2D-7ef9ff) ![deps](https://img.shields.io/badge/dependencies-none-b18cff) ![license](https://img.shields.io/badge/license-MIT-yellow)

## Features
- **8 hand-picked palettes** — Aurora, Ember, Ocean, Candy, Mono, Nebula, Forest, Neon
- **Auto-cycle palettes** — smoothly blend from one palette to the next over time
- **Kaleidoscope symmetry** — mirror the flow around the centre with 2, 4, or 6 folds
- **Live controls** — particle count, flow scale, speed, and trail fade
- **Mouse interaction** — particles flee from your cursor
- **Randomize** — instantly reseed the noise field for a new piece
- **Fullscreen** — go edge-to-edge for a wallpaper-worthy view
- **Save PNG** — export your creation at full screen resolution
- **Vignette overlay** — a subtle darkening at the edges to focus the composition
- Self-contained simplex-noise implementation — **no dependencies**

## Controls
| Input | Action |
|-------|--------|
| Mouse | Push the flow |
| `H` | Hide / show the panel |
| `Space` | Randomize |
| `F` | Toggle fullscreen |

## Run it
Open `index.html` in any modern browser. No build, no server.

With XAMPP: drop in `htdocs` and visit `http://localhost/aurora-flow/`.

## How it works
Each particle samples a 3D simplex-noise field at its position; the noise value maps to an angle that steers the particle. Slowly advancing the noise's `z` axis over time makes the whole field swirl and evolve. Drawing short line segments with additive (`"lighter"`) blending builds up the glowing aurora look.

## License
MIT.
