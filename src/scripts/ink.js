// A bundle of strands, closed into a rotating loop on the cover and unrolled
// across the two full-width colour changes.
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const button = document.querySelector('.ink-toggle');
const visible = new Set();
const tau = Math.PI * 2;
let paused = false;
let frame = 0;
let last = 0;
let time = 0;
let mouseX = -1000;
let mouseY = -1000;
try { paused = localStorage.getItem('ink-paused') === 'true'; } catch {}

function orbit(ctx, w, h, phase, scroll, x, y, dark) {
  const pitch = .65 + .34 * Math.sin(phase) + y * .44 + scroll * 2.5;
  const yaw = phase * .6 + x * .75 + scroll * 3;
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const unit = Math.min(w, h) * .277;
  const ink = dark ? '#f7f8f4' : '#191b1f';
  const gold = dark ? '#ffdf48' : '#ffce00';
  ctx.translate(w / 2, h / 2);
  ctx.rotate(-.55 + .18 * Math.cos(phase) + scroll);
  // Sample a twisted, non-planar strip once, then interpolate its two edges.
  const edges = [];
  for (let n = 0; n <= 108; n++) {
    const t = tau * n / 108;
    const a = t * 2 + phase;
    const r = 1 + .13 * Math.cos(t * 3 - phase);
    const z = .42 * Math.sin(t * 3 - phase);
    const u = Math.cos(t) * cy - Math.sin(t) * sy;
    const v = (Math.sin(t) * cy + Math.cos(t) * sy) * cp;
    edges.push([unit * r * u, unit * (r * v - z * sp),
      unit * .5 * Math.cos(a) * u, unit * .5 * (Math.cos(a) * v - Math.sin(a) * sp)]);
  }
  const count = w < 170 ? 23 : 37;
  for (let i = 0; i < count; i++) {
    const strand = 2 * i / (count - 1) - 1;
    const lit = i >= count * .57;
    ctx.lineWidth = (lit ? 1.55 : .83) * Math.max(.72, w / 265);
    ctx.strokeStyle = lit ? gold : ink;
    ctx.beginPath();
    for (const [a,b,c,d] of edges) ctx.lineTo(a + c * strand, b + d * strand);
    ctx.stroke();
  }
}

function wave(ctx, w, h, phase, scroll, x, y, outro) {
  // Keep the crests within the canvas throughout the scroll and pointer range.
  ctx.translate(0, h * .19);
  ctx.scale(1, .62);
  const count = w < 640 ? 21 : 35;
  const travel = phase + scroll * 3.4;
  const crest = Math.sin(travel) * .17 + x * .12;
  const bend = Math.cos(travel * .78) * .17 + y * .18;
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    ctx.strokeStyle = outro ? '#191b1f' : i % 13 === 0 ? '#fffdf0' : '#ffdf48';
    ctx.lineWidth = i % 13 === 0 ? 1.8 : 1.1;
    ctx.globalAlpha = .48 + .5 * t;
    ctx.beginPath();
    const offset = Math.sin(t * Math.PI) * (.24 + .15 * Math.sin(travel));
    ctx.moveTo(-2, h * (.28 + .59 * t));
    ctx.bezierCurveTo(w * (.19 + crest + t * .24), h * (-.72 + 2.6 * t),
      w * (.24 + crest - t * .24), h * (1.8 - 2.1 * t), w * .5, h * (.71 - .54 * t + bend + offset));
    ctx.bezierCurveTo(w * (.76 - crest + t * .24), h * (-.38 + t + bend * 2 + offset * 2),
      w * (.86 - crest - t * .22), h * (1.79 - 2.5 * t), w + 2, h * (.22 + .64 * t));
    ctx.stroke();
  }
}

function paint(scene, moving) {
  const {canvas, ctx, w, h, ratio, type} = scene;
  if (!w || !h) return;
  const box = canvas.getBoundingClientRect();
  const scroll = moving ? (innerHeight - box.top) / (innerHeight + h) : .45;
  const active = moving && Math.abs(mouseY - box.top - h/2) < Math.max(210, h);
  const follow = (from, target) => moving ? from + ((active ? target : 0) - from) * .095 : 0;
  scene.x = follow(scene.x, Math.tanh((mouseX - box.left - w/2) / w));
  scene.y = follow(scene.y, Math.tanh((mouseY - box.top - h/2) / h));
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, w, h);
  if (type === 'orbit') {
    orbit(ctx, w, h, time * .42, scroll - .45, scene.x, scene.y, document.documentElement.dataset.theme === 'dark');
  } else {
    wave(ctx, w, h, time * .56, scroll, scene.x, scene.y, type === 'outro');
  }
}

// No animation frames while the drawings are off screen or the tab is hidden.
function schedule() {
  if (!frame && visible.size && !document.hidden) frame = requestAnimationFrame(tick);
}
function tick(now) {
  frame = 0;
  const moving = !reduce.matches && !paused;
  if (moving && now - last < 1000 / 48) return schedule();
  if (moving) time += Math.min(now - last, 50) / 1000;
  last = now;
  for (const scene of visible) paint(scene, moving);
  if (moving) schedule();
}

function updateControl() {
  button.hidden = reduce.matches;
  button.classList.toggle('paused', paused);
  const label = paused ? 'Play animated backgrounds' : 'Pause animated backgrounds';
  button.setAttribute('aria-label', label);
  button.title = label;
  schedule();
}
button.addEventListener('click', () => {
  paused = !paused;
  try { localStorage.setItem('ink-paused', String(paused)); } catch {}
  updateControl();
});
reduce.addEventListener('change', updateControl);
document.addEventListener('visibilitychange', schedule);
document.addEventListener('pointermove', event => {
  if (event.pointerType === 'mouse') { mouseX = event.clientX; mouseY = event.clientY; }
}, {passive: true});
document.addEventListener('pointerleave', () => { mouseY = -1000; });
new MutationObserver(schedule).observe(document.documentElement, {attributeFilter: ['data-theme']});
for (const canvas of document.querySelectorAll('[data-ink]')) {
  const ctx = canvas.getContext('2d');
  if (!ctx) continue;
  const scene = {canvas, ctx, type: canvas.dataset.ink, x: 0, y: 0};
  new ResizeObserver(([{contentRect}]) => {
    scene.w = contentRect.width;
    scene.h = contentRect.height;
    scene.ratio = Math.min(devicePixelRatio, 2, 2600 / scene.w);
    canvas.width = Math.round(scene.w * scene.ratio);
    canvas.height = Math.round(scene.h * scene.ratio);
    schedule();
  }).observe(canvas);
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) visible.add(scene);
    else visible.delete(scene);
    schedule();
  }).observe(canvas);
}
updateControl();
