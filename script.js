/* aurora-flow v1.1.0 */
/* Aurora Flow — a generative-art flow-field toy.
   Thousands of particles drift through an animated noise field.
   Pure canvas, self-contained (includes a tiny simplex-noise impl). */

/* ---------------- tiny 3D simplex noise (public-domain style) ---------------- */
const SimplexNoise = (function () {
  const grad3 = [
    [1,1,0],[-1,1,0],[1,-1,0],[-1,-1,0],
    [1,0,1],[-1,0,1],[1,0,-1],[-1,0,-1],
    [0,1,1],[0,-1,1],[0,1,-1],[0,-1,-1],
  ];
  function build(seed) {
    const p = new Uint8Array(256);
    for (let i = 0; i < 256; i++) p[i] = i;
    // simple seeded shuffle
    let s = seed >>> 0 || 1;
    const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    for (let i = 255; i > 0; i--) {
      const j = (rnd() * (i + 1)) | 0;
      [p[i], p[j]] = [p[j], p[i]];
    }
    const perm = new Uint8Array(512);
    const permMod12 = new Uint8Array(512);
    for (let i = 0; i < 512; i++) {
      perm[i] = p[i & 255];
      permMod12[i] = perm[i] % 12;
    }
    return { perm, permMod12 };
  }
  const F3 = 1 / 3, G3 = 1 / 6;
  return function (seed) {
    const { perm, permMod12 } = build(seed);
    return function noise3(xin, yin, zin) {
      let n0, n1, n2, n3;
      const s = (xin + yin + zin) * F3;
      const i = Math.floor(xin + s), j = Math.floor(yin + s), k = Math.floor(zin + s);
      const t = (i + j + k) * G3;
      const x0 = xin - (i - t), y0 = yin - (j - t), z0 = zin - (k - t);
      let i1, j1, k1, i2, j2, k2;
      if (x0 >= y0) {
        if (y0 >= z0) { i1=1;j1=0;k1=0;i2=1;j2=1;k2=0; }
        else if (x0 >= z0) { i1=1;j1=0;k1=0;i2=1;j2=0;k2=1; }
        else { i1=0;j1=0;k1=1;i2=1;j2=0;k2=1; }
      } else {
        if (y0 < z0) { i1=0;j1=0;k1=1;i2=0;j2=1;k2=1; }
        else if (x0 < z0) { i1=0;j1=1;k1=0;i2=0;j2=1;k2=1; }
        else { i1=0;j1=1;k1=0;i2=1;j2=1;k2=0; }
      }
      const x1=x0-i1+G3, y1=y0-j1+G3, z1=z0-k1+G3;
      const x2=x0-i2+2*G3, y2=y0-j2+2*G3, z2=z0-k2+2*G3;
      const x3=x0-1+3*G3, y3=y0-1+3*G3, z3=z0-1+3*G3;
      const ii=i&255, jj=j&255, kk=k&255;
      const calc = (t, gi, x, y, z) => {
        if (t < 0) return 0;
        const g = grad3[gi];
        const tt = t * t;
        return tt * tt * (g[0]*x + g[1]*y + g[2]*z);
      };
      n0 = calc(0.6-x0*x0-y0*y0-z0*z0, permMod12[ii+perm[jj+perm[kk]]], x0,y0,z0);
      n1 = calc(0.6-x1*x1-y1*y1-z1*z1, permMod12[ii+i1+perm[jj+j1+perm[kk+k1]]], x1,y1,z1);
      n2 = calc(0.6-x2*x2-y2*y2-z2*z2, permMod12[ii+i2+perm[jj+j2+perm[kk+k2]]], x2,y2,z2);
      n3 = calc(0.6-x3*x3-y3*y3-z3*z3, permMod12[ii+1+perm[jj+1+perm[kk+1]]], x3,y3,z3);
      return 32 * (n0 + n1 + n2 + n3);
    };
  };
})();

/* ---------------- palettes (each has 5 slots) ---------------- */
const PALETTES = {
  aurora: ["#39ffba", "#37d6ff", "#7b7bff", "#b18cff", "#ff8ad8"],
  ember:  ["#ffe34d", "#ff9d2e", "#ff5630", "#d1265b", "#7a1f6b"],
  ocean:  ["#003d66", "#0073a8", "#00b3c6", "#3ff0d6", "#caffea"],
  candy:  ["#ff6ec7", "#ff9de2", "#c08cff", "#8ad1ff", "#7ef9c0"],
  mono:   ["#ffffff", "#cfd8ec", "#9fb0d0", "#6a7aa0", "#3a4a66"],
  nebula: ["#2a0a4a", "#7a1fae", "#c13bd6", "#ff5db1", "#ffd36e"],
  forest: ["#0b3d2e", "#1f7a52", "#4fbf7f", "#a3e635", "#e9ffcf"],
  neon:   ["#ff2ec4", "#b14bff", "#5b8cff", "#2ee6ff", "#7dffe0"],
};
const PKEYS = Object.keys(PALETTES);

/* ---------------- colour helpers ---------------- */
function hexToRgb(h) {
  h = h.replace("#", "");
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
function lerpColor(a, b, t) {
  const A = hexToRgb(a), B = hexToRgb(b);
  const r = Math.round(A[0] + (B[0] - A[0]) * t);
  const g = Math.round(A[1] + (B[1] - A[1]) * t);
  const bl = Math.round(A[2] + (B[2] - A[2]) * t);
  return `rgb(${r},${g},${bl})`;
}

/* ---------------- setup ---------------- */
const canvas = document.getElementById("art");
const ctx = canvas.getContext("2d");
let W, H;

function resize() {
  W = canvas.width = window.innerWidth;
  H = canvas.height = window.innerHeight;
  ctx.fillStyle = "#05060a";
  ctx.fillRect(0, 0, W, H);
}
window.addEventListener("resize", resize);

const ui = {
  palette: document.getElementById("palette"),
  autocycle: document.getElementById("autocycle"),
  folds: document.getElementById("folds"),
  count: document.getElementById("count"),
  countVal: document.getElementById("countVal"),
  scale: document.getElementById("scale"),
  scaleVal: document.getElementById("scaleVal"),
  speed: document.getElementById("speed"),
  speedVal: document.getElementById("speedVal"),
  fade: document.getElementById("fade"),
  panel: document.getElementById("panel"),
};

let noise = SimplexNoise(12345);
let particles = [];
let palette = PALETTES.aurora;      // the discrete selected palette
let liveColors = palette.slice();   // colours actually drawn (may be interpolated while auto-cycling)
let zoff = 0;
// auto-cycle state
let acIdx = 0;      // index into PKEYS we are blending FROM
let acT = 0;        // 0..1 progress toward the next palette
const AC_SPEED = 0.0018;
const mouse = { x: -9999, y: -9999, active: false };

function makeParticles(n) {
  particles = [];
  for (let i = 0; i < n; i++) particles.push(newParticle());
}
function newParticle() {
  return {
    x: Math.random() * W,
    y: Math.random() * H,
    px: 0, py: 0,
    life: 50 + Math.random() * 200,
    ci: (Math.random() * 5) | 0,   // palette slot index (0..4)
  };
}

function readUI() {
  ui.countVal.textContent = ui.count.value;
  ui.scaleVal.textContent = (ui.scale.value / 10000).toFixed(4);
  ui.speedVal.textContent = (ui.speed.value / 10).toFixed(1);
}

function applyPalette() {
  palette = PALETTES[ui.palette.value] || PALETTES.aurora;
  liveColors = palette.slice();
  // keep auto-cycle anchored to the chosen palette
  const idx = PKEYS.indexOf(ui.palette.value);
  if (idx >= 0) acIdx = idx;
  acT = 0;
}

// advance the smooth palette blend; called each frame while auto-cycle is on
function updateAutoCycle(speed) {
  acT += AC_SPEED * (0.5 + speed);
  if (acT >= 1) { acT -= 1; acIdx = (acIdx + 1) % PKEYS.length; }
  const from = PALETTES[PKEYS[acIdx]];
  const to = PALETTES[PKEYS[(acIdx + 1) % PKEYS.length]];
  for (let i = 0; i < 5; i++) liveColors[i] = lerpColor(from[i], to[i], acT);
  // reflect the current dominant palette in the dropdown (no event fired)
  if (ui.palette.value !== PKEYS[acIdx]) ui.palette.value = PKEYS[acIdx];
}

// draw one segment, mirrored around the centre for kaleidoscope symmetry
function strokeSeg(x0, y0, x1, y1) {
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
}
function drawSegment(px, py, x, y, folds) {
  if (folds < 2) { strokeSeg(px, py, x, y); return; }
  const cx = W / 2, cy = H / 2;
  const step = (Math.PI * 2) / folds;
  const ax = px - cx, ay = py - cy, bx = x - cx, by = y - cy;
  for (let i = 0; i < folds; i++) {
    const ang = i * step, ca = Math.cos(ang), sa = Math.sin(ang);
    // rotated copy
    strokeSeg(cx + ax * ca - ay * sa, cy + ax * sa + ay * ca,
              cx + bx * ca - by * sa, cy + bx * sa + by * ca);
    // mirrored copy (reflect across x-axis, then rotate) for a true kaleidoscope
    strokeSeg(cx + ax * ca + ay * sa, cy + ax * sa - ay * ca,
              cx + bx * ca + by * sa, cy + bx * sa - by * ca);
  }
}

/* ---------------- loop ---------------- */
function frame() {
  const fScale = ui.scale.value / 10000;       // noise frequency
  const speed = ui.speed.value / 10;
  const fade = ui.fade.checked;
  const folds = +ui.folds.value;

  if (ui.autocycle.checked) updateAutoCycle(speed);

  // background fade for trails, or hard clear
  if (fade) {
    ctx.fillStyle = "rgba(5,6,10,0.04)";
    ctx.fillRect(0, 0, W, H);
  }

  ctx.globalCompositeOperation = "lighter";
  ctx.lineWidth = 1.1;

  for (const p of particles) {
    p.px = p.x; p.py = p.y;

    // flow-field angle from noise
    const n = noise(p.x * fScale, p.y * fScale, zoff);
    let a = n * Math.PI * 3;
    let vx = Math.cos(a) * speed;
    let vy = Math.sin(a) * speed;

    // mouse repulsion
    if (mouse.active) {
      const dx = p.x - mouse.x, dy = p.y - mouse.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < 22000) {
        const d = Math.sqrt(d2) || 1;
        const force = (1 - d / 150) * 4;
        vx += (dx / d) * force;
        vy += (dy / d) * force;
      }
    }

    p.x += vx; p.y += vy;
    p.life--;

    // wrap / respawn
    if (p.x < 0 || p.x > W || p.y < 0 || p.y > H || p.life <= 0) {
      Object.assign(p, newParticle());
      continue;
    }

    ctx.strokeStyle = liveColors[p.ci];
    ctx.globalAlpha = 0.5;
    drawSegment(p.px, p.py, p.x, p.y, folds);
  }

  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
  zoff += 0.0008 * speed;
  requestAnimationFrame(frame);
}

/* ---------------- events ---------------- */
window.addEventListener("mousemove", (e) => {
  mouse.x = e.clientX; mouse.y = e.clientY; mouse.active = true;
});
window.addEventListener("mouseleave", () => (mouse.active = false));

ui.count.addEventListener("input", () => { readUI(); makeParticles(+ui.count.value); });
ui.scale.addEventListener("input", readUI);
ui.speed.addEventListener("input", readUI);
ui.palette.addEventListener("change", applyPalette);
ui.autocycle.addEventListener("change", () => {
  // when turning auto-cycle off, settle on the currently shown palette
  if (!ui.autocycle.checked) applyPalette();
});

document.getElementById("randomize").addEventListener("click", randomize);
document.getElementById("clear").addEventListener("click", () => {
  ctx.fillStyle = "#05060a";
  ctx.fillRect(0, 0, W, H);
});
document.getElementById("save").addEventListener("click", () => {
  const a = document.createElement("a");
  a.download = "aurora-flow.png";
  a.href = canvas.toDataURL("image/png");
  a.click();
});

function toggleFullscreen() {
  if (!document.fullscreenElement) {
    (document.documentElement.requestFullscreen || (() => {})).call(document.documentElement);
  } else if (document.exitFullscreen) {
    document.exitFullscreen();
  }
}
document.getElementById("fullscreen").addEventListener("click", toggleFullscreen);

function randomize() {
  noise = SimplexNoise((Math.random() * 1e9) | 0);
  ui.palette.value = PKEYS[(Math.random() * PKEYS.length) | 0];
  ui.scale.value = 8 + Math.random() * 45;
  ui.speed.value = 6 + Math.random() * 28;
  // occasionally reach for a symmetric composition
  ui.folds.value = ["0", "0", "2", "4", "6"][(Math.random() * 5) | 0];
  applyPalette();
  readUI();
  ctx.fillStyle = "#05060a";
  ctx.fillRect(0, 0, W, H);
}

window.addEventListener("keydown", (e) => {
  if (e.key === "h" || e.key === "H") ui.panel.classList.toggle("hidden");
  else if (e.key === "f" || e.key === "F") toggleFullscreen();
  else if (e.key === " ") { e.preventDefault(); randomize(); }
});

/* ---------------- go ---------------- */
resize();
readUI();
makeParticles(+ui.count.value);
applyPalette();
frame();
