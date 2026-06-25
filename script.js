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

/* ---------------- palettes ---------------- */
const PALETTES = {
  aurora: ["#39ffba", "#37d6ff", "#7b7bff", "#b18cff", "#ff8ad8"],
  ember:  ["#ffe34d", "#ff9d2e", "#ff5630", "#d1265b", "#7a1f6b"],
  ocean:  ["#003d66", "#0073a8", "#00b3c6", "#3ff0d6", "#caffea"],
  candy:  ["#ff6ec7", "#ff9de2", "#c08cff", "#8ad1ff", "#7ef9c0"],
  mono:   ["#ffffff", "#cfd8ec", "#9fb0d0", "#6a7aa0", "#3a4a66"],
};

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
let palette = PALETTES.aurora;
let zoff = 0;
const mouse = { x: -9999, y: -9999, active: false };

function makeParticles(n) {
  particles = [];
  for (let i = 0; i < n; i++) particles.push(newParticle());
}
function newParticle() {
  const c = palette[(Math.random() * palette.length) | 0];
  return {
    x: Math.random() * W,
    y: Math.random() * H,
    px: 0, py: 0,
    life: 50 + Math.random() * 200,
    color: c,
  };
}

function readUI() {
  ui.countVal.textContent = ui.count.value;
  ui.scaleVal.textContent = (ui.scale.value / 10000).toFixed(4);
  ui.speedVal.textContent = (ui.speed.value / 10).toFixed(1);
}

function applyPalette() {
  palette = PALETTES[ui.palette.value] || PALETTES.aurora;
  for (const p of particles) p.color = palette[(Math.random() * palette.length) | 0];
}

/* ---------------- loop ---------------- */
function frame() {
  const fScale = ui.scale.value / 10000;       // noise frequency
  const speed = ui.speed.value / 10;
  const fade = ui.fade.checked;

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

    ctx.strokeStyle = p.color;
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.moveTo(p.px, p.py);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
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

function randomize() {
  noise = SimplexNoise((Math.random() * 1e9) | 0);
  const keys = Object.keys(PALETTES);
  ui.palette.value = keys[(Math.random() * keys.length) | 0];
  ui.scale.value = 8 + Math.random() * 45;
  ui.speed.value = 6 + Math.random() * 28;
  applyPalette();
  readUI();
  ctx.fillStyle = "#05060a";
  ctx.fillRect(0, 0, W, H);
}

window.addEventListener("keydown", (e) => {
  if (e.key === "h" || e.key === "H") ui.panel.classList.toggle("hidden");
  else if (e.key === " ") { e.preventDefault(); randomize(); }
});

/* ---------------- go ---------------- */
resize();
readUI();
makeParticles(+ui.count.value);
applyPalette();
frame();
