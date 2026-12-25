const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const bytes = b => Uint8Array.from(atob(b), c => c.charCodeAt(0));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const phone = matchMedia('(max-width:860px)');

// ---------- your light, remembered in this browser ----------
let saved = {};
try { saved = JSON.parse(localStorage.d4kc || '{}'); } catch {}
const dev = { version: 'shipped', tint: 5000, body: 'blue', led: 'white', ...saved.dev };
let now = { ...FACTORY, ui: 'unsure', ...saved.now }, savedOn = saved.on || null;
let want, fresh = false;
const keep = () => { try { localStorage.d4kc = JSON.stringify({ dev, now, on: savedOn }); } catch {} };

const TINTS = { 1800: '#ff9d4a', 2700: '#ffc682', 3500: '#ffd9a8', 4200: '#ffe5c4', 5000: '#fff1dd', 5700: '#fff8f0', 6500: '#eaf2ff' };
const BODIES = { blue: ['Midnight blue', '#1e4377'], black: ['Black', '#24272d'], green: ['Green', '#38503f'], grey: ['Bare aluminium', '#a9adb3'] };
const BUTTON = { white: '#f4f8ff', warm: '#ffd9a0', cyan: '#5ff0ff', blue: '#4f7dff', red: '#ff4036', green: '#3dff7a', amber: '#ffb02e' };
const LED = { black: '#16181d', red: '#ff3b30', yellow: '#ffd60a', green: '#34d058', cyan: '#2fd9ea', blue: '#3a6bff', purple: '#c04bff', white: '#f6f8ff', disco: 'conic-gradient(#ff3b30 0 16%,#34d058 0 33%,#3a6bff 0 50%,#ffd60a 0 66%,#c04bff 0 83%,#2fd9ea 0)', rainbow: 'conic-gradient(#ff3b30,#ffd60a,#34d058,#2fd9ea,#3a6bff,#c04bff,#ff3b30)', voltage: 'linear-gradient(90deg,#ff3b30 0 33%,#34d058 0 66%,#3a6bff 0)' };
const lm = v => { const x = LUMENS[clamp(v, 0, 150)]; return x < 1 ? 'under 1 lm' : `about ${x < 10 ? Math.round(x) : x} lm`; };
const secs = ms => { const s = Math.round(ms / 1000); return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${s % 60 ? s % 60 + ' s' : ''}`.trim(); };

// ---------- press notation ----------
const glyph = (n, hold) => { let out = '', left = n; while (left > 0) { const k = Math.min(4, left); out += '<span>' + Array.from({ length: k }, (_, i) => `<i${hold && left - i === 1 ? ' class="h"' : ''}></i>`).join('') + '</span>'; left -= k; } return `<span class="g" role="img" aria-label="${words(n, hold)}">${out}</span>`; };
const words = (n, hold) => hold ? (n === 1 ? 'press and hold' : `${n} clicks, hold the last one`) : `${n} click${n > 1 ? 's' : ''}`;
const parse = p => [parseInt(p), p.endsWith('H')];
const numGlyph = v => { const { holds, clicks } = digits(v); return `<span class="g" role="img" aria-label="${numWords(v)}">${holds ? '<span>' + '<i class="h"></i>'.repeat(holds) + '</span>' : ''}${clicks ? glyph(clicks).replace(/^<span[^>]*>|<\/span>$/g, '') : ''}</span>`; };
const numWords = v => { const { holds, clicks } = digits(v); return v ? [holds && `${holds} hold${holds > 1 ? 's' : ''}`, clicks && `${clicks} click${clicks > 1 ? 's' : ''}`].filter(Boolean).join(', then ') : 'hands off'; };

// ---------- the virtual light ----------
const mods = {}, bases = {}, todo = [];
let live, lab, job = null, hits = [], lastUp = -1e9, pressAt = 0, flash = null, peak = 0, previewing = false;
const later = f => todo.push(f);
const setup = (l, p) => { for (const [k, v] of Object.entries(toConfig(p, dev.version))) l.poke(k, v); if (p.ui === 'unsure') l.poke('simple_ui_active', 0); };
const quick = async (l, seq) => { const s = score(seq); await play(l, s.notes, s.length); };

async function makeBases() {
  lab = new Light(mods[dev.version]); await lab.power(); await lab.run(5200);
  setup(lab, { ...now, ui: 'advanced' }); await lab.run(300);
  await quick(lab, [tap(1), tap(1, '', '', 6000)]);
  const s0 = lab.snap();
  for (const m in WAY_IN) { lab.back(s0); await enter(lab, m); bases[m] = lab.snap(); }
  lab.back(s0); lab.poke('simple_ui_active', 1); bases.simple = lab.snap();
}
const goTo = mode => later(() => { job = null; hits = []; live.back(bases[mode]); });

function perform(notes, length, { from, tick, end, lead = 350 } = {}) {
  later(() => { if (from) live.back(from); hits = []; lastUp = -1e9; job = { notes, length, t: -lead, i: 0, tick, end }; });
}
const inputs = [];                                            // presses by hand, with the moment they happened
let lag = Infinity;                                            // some browsers stamp events on a clock that runs a bit off
const byHand = (down, e) => { const t = performance.now(), at = e?.timeStamp || t; lag = Math.min(lag, t - at); inputs.push([down, at + lag]); };
function press(down, t = performance.now()) {
  if (down) { if (t - lastUp > 290) hits = []; hits.push({ hold: false }); pressAt = t; } else { lastUp = t; }
  live.button(down);
}
async function slice(ms) { for (let t = 0; t < ms;) { const d = Math.min(6, ms - t); await live.run(d); t += d; peak = Math.max(peak, live.x.level()); } }
async function runJob(dt) {
  while (dt > 0.01 && job) {
    const n = job.notes[job.i], next = !n ? job.length : live.pressed ? n.t + n.d : n.t, d = Math.min(dt, Math.max(0, next - job.t), 6);
    await live.run(d); peak = Math.max(peak, live.x.level()); job.t += d; dt -= d;
    if (job.t >= next - 0.01) {
      if (!n) { const { end } = job; job = null; if (end) end(); return; }
      if (live.pressed) { press(false); job.i++; } else press(true);
    }
  }
}
let clock = 0, errors = 0;
async function frame(ts) {
  if (ts - clock > 600) clock = Math.min(ts - 60, inputs.length ? inputs[0][1] : ts);      // the tab was asleep
  try {
    for (const f of todo.splice(0)) await f();
    peak = live.x.level();
    while (inputs.length && inputs[0][1] <= ts) {             // replay presses at the time they were made, even if a frame was slow
      const [down, t] = inputs.shift(); if (job) { job = null; if (live.pressed) live.button(false); }
      if (t > clock) { await slice(t - clock); clock = t; }
      if (down !== live.pressed) press(down, t);
    }
    if (ts > clock) { const dt = ts - clock; clock = ts; if (job) { const j = job; await runJob(dt); if (j.tick) j.tick(j.t); } else await slice(dt); }
    draw(ts);
  } catch (e) { if (!errors++) console.error(e); await live.power(); }
  requestAnimationFrame(frame);
}

// ---------- drawing the light ----------
let pic = {};
function buildTorch() {
  const box = $('.stage').getBoundingClientRect(), W = Math.max(280, box.width), H = Math.max(140, box.height), side = phone.matches;
  const s = side ? .6 : Math.min(W / 350, 1.06), ty = side ? 0 : H * .33 - 230 * s;
  const m = side ? [0, s, -s, 0, W - 118 + 230 * s, H - 56 - 170 * s] : [s, 0, 0, s, W / 2 - 170 * s, ty];
  const at = (x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
  const c = BODIES[dev.body][1], mix = (k, p) => `color-mix(in srgb,${c} ${p}%,${k})`;
  const ribs = Array.from({ length: 62 }, (_, i) => `<rect x="93" y="${527 + i * 7}" width="154" height="4.6" rx="2" fill="url(#tBody)"/>`).join('');
  const fins = [0, 1, 2, 3, 4].map(i => `<rect x="82" y="${325 + i * 18}" width="20" height="8.5" rx="4.2"/><rect x="238" y="${325 + i * 18}" width="20" height="8.5" rx="4.2"/>`).join('');
  const rings = Array.from({ length: 9 }, (_, i) => `<circle cx="170" cy="357" r="${9 + i * 3.6}"/>`).join('');
  const [fx, fy, fr] = side ? [W - 42, H - 56, 33] : [W - 66, 72, 48];
  const spots = r => [45, 135, 225, 315].map(a => [Math.cos(a * Math.PI / 180) * r, Math.sin(a * Math.PI / 180) * r]);
  const aux = Array.from({ length: 8 }, (_, i) => { const a = (22.5 + i * 45) * Math.PI / 180; return `<circle cx="${Math.cos(a) * 36.5}" cy="${Math.sin(a) * 36.5}" r="3.6"/>`; }).join('');
  const svg = $('#torch'); svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.innerHTML = `<defs>
    <linearGradient id="tBody"><stop offset="0" stop-color="${mix('#000', 38)}"/><stop offset=".16" stop-color="${mix('#000', 78)}"/><stop offset=".34" stop-color="${mix('#fff', 82)}"/><stop offset=".55" stop-color="${c}"/><stop offset=".86" stop-color="${mix('#000', 58)}"/><stop offset="1" stop-color="${mix('#000', 26)}"/></linearGradient>
    <linearGradient id="tFace" x2="1" y2=".6"><stop offset="0" stop-color="${mix('#fff', 80)}"/><stop offset=".5" stop-color="${c}"/><stop offset="1" stop-color="${mix('#000', 72)}"/></linearGradient>
    <linearGradient id="tBez"><stop offset="0" stop-color="#030406"/><stop offset=".14" stop-color="#1b1e24"/><stop offset=".22" stop-color="#8d949f"/><stop offset=".29" stop-color="#15171c"/><stop offset=".7" stop-color="#090a0d"/><stop offset=".83" stop-color="#3b4048"/><stop offset=".9" stop-color="#0b0c0f"/><stop offset="1" stop-color="#020203"/></linearGradient>
    <radialGradient id="tCap" cx=".36" cy=".3" r=".85"><stop offset="0" stop-color="${mix('#fff', 74)}"/><stop offset=".45" stop-color="${mix('#000', 84)}"/><stop offset="1" stop-color="${mix('#000', 45)}"/></radialGradient>
    <radialGradient id="tCone" gradientUnits="userSpaceOnUse" cx="170" cy="250" r="430"><stop offset="0" stop-color="#fff" stop-opacity=".2"/><stop offset=".3" stop-color="#fff" stop-opacity=".12"/><stop offset=".65" stop-color="#fff" stop-opacity=".048"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <radialGradient id="tHaze" gradientUnits="userSpaceOnUse" cx="170" cy="215" r="330"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".35" stop-color="#fff" stop-opacity=".16"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <radialGradient id="tGlow"><stop offset="0" stop-color="#fff"/><stop offset=".3" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <mask id="mBeam" maskUnits="userSpaceOnUse" x="-400" y="-500" width="1140" height="1300"><circle cx="170" cy="215" r="330" fill="url(#tHaze)"/>${Array.from({ length: 14 }, (_, i) => 262 - i * 14).map((w, i) => `<path d="M${94 + i * 2.4} 236H${246 - i * 2.4}L${170 + w * 1.25} -210H${170 - w * 1.25}Z" fill="url(#tCone)"/>`).join('')}</mask>
    <mask id="mGlow"><circle r="46" fill="url(#tGlow)"/></mask></defs>
    <rect id="tRoom" width="${W}" height="${H}" opacity="0"/>
    <g transform="matrix(${m.join(' ')})">
      <g mask="url(#mBeam)"><rect id="tLight" x="-400" y="-500" width="1140" height="1300" opacity="0"/></g>
      <rect x="99" y="522" width="142" height="430" fill="${mix('#000', 30)}"/>${ribs}
      <rect x="97" y="460" width="146" height="66" fill="url(#tBody)"/><path d="M97 482H243M97 511H243M97 517H243" stroke="#000" stroke-opacity=".45" stroke-width="2"/>
      <path d="M84 292H256V444L247 463H93L84 444Z" fill="url(#tBody)"/>
      <path d="M113 293H227L240 316V436L228 460H112L100 436V316Z" fill="url(#tFace)"/><g fill="#04060b" fill-opacity=".82">${fins}</g>
      <circle cx="170" cy="357" r="50" fill="${mix('#000', 56)}"/><circle cx="170" cy="357" r="50" fill="none" stroke="${mix('#fff', 66)}" stroke-opacity=".6" stroke-width="1.4"/>
      <circle cx="170" cy="357" r="44" fill="#03050a"/>
      <g id="tKnob"><circle cx="170" cy="357" r="41.5" fill="url(#tCap)"/><g fill="none" stroke="#000" stroke-opacity=".28">${rings}</g><circle id="tHalo" cx="170" cy="357" r="24" fill="url(#tGlow)" opacity="0"/><circle cx="170" cy="357" r="5.4" fill="#0b0f18"/><circle id="tLed" cx="170" cy="357" r="4.6" opacity="0"/></g>
      <rect x="87" y="230" width="166" height="63" rx="6" fill="url(#tBez)"/><path d="M90 232.5H250" stroke="#fff" stroke-opacity=".34" stroke-width="2"/><rect id="tLip" x="93" y="228" width="154" height="5" rx="2.5" opacity="0"/>
    </g>
    <g transform="translate(${fx} ${fy}) scale(${fr / 48})"><circle r="48" fill="#08090c" stroke="#4b515c" stroke-width="2"/><circle r="42" fill="#12151d"/>
      <circle id="fGlow" r="42" opacity="0"/><g fill="#1e2430" stroke="#39414f">${spots(19.5).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="13.2"/>`).join('')}</g>
      <g id="fMain" opacity="0">${spots(19.5).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="13.2"/>`).join('')}<circle r="42" fill="url(#tGlow)"/></g>
      <g fill="#272d39">${aux}</g><g id="fAux" opacity="0">${aux}</g></g>`;
  const [bx, by] = at(170, 357), r = 46 * s, b = $('#press');
  Object.assign(b.style, { width: 2 * r + 'px', height: 2 * r + 'px', left: bx - r + 'px', top: by - r + 'px' });
  pic = {}; for (const id of ['tRoom', 'tLight', 'tKnob', 'tHalo', 'tLed', 'tLip', 'fGlow', 'fMain', 'fAux']) pic[id] = $('#' + id);
  document.documentElement.style.setProperty('--body', c);
}
const put = (el, k, v) => { if (el['_' + k] !== v) { el['_' + k] = v; el.setAttribute(k, v); } };
const NIB = [.01, .13, .26, .38, .51, .77, 1.04, 1.6, 2.1, 2.6, 3.1, 4.2, 5.2, 6.2, 7.3, 8.3];
function auxLook(rgb, t) {                                    // how the front LEDs look to the eye
  const top = Math.max(...rgb.c); if (!top || !rgb.power) return null;
  let v = clamp(Math.pow(top * rgb.power / 7650, .27), .3, 1);
  if (rgb.breathe) { const up = NIB[rgb.breathe >> 4], wait = NIB[rgb.breathe & 15], p = t / 1000 % (2 * up + wait); v *= p < up ? p / up : p < 2 * up ? 2 - p / up : 0; }
  const c = rgb.c.map(x => Math.round(255 * Math.pow(x / top, .7)));
  return { c: `rgb(${c.map(x => Math.round(x + (255 - x) * .12)).join(' ')})`, v };
}
const beamLook = (level, chan, rgb) => !level ? null : chan > 0 ? { c: `rgb(${rgb.c.map(x => Math.round(255 * Math.pow(x / Math.max(1, ...rgb.c), .7))).join(' ')})`, v: .3 } : { c: TINTS[dev.tint], v: .16 + .84 * Math.pow(level / 150, 1.15) };

function draw(ts) {
  const x = live.x, rgb = live.rgb, level = flash && ts < flash.until ? flash.level : peak, chan = flash && ts < flash.until ? 0 : x.chan();
  const b = beamLook(level, chan, rgb), a = auxLook(rgb, ts), v = b ? b.v : 0;
  if (b) for (const k of ['tRoom', 'tLight', 'tLip', 'fMain']) put(pic[k], 'fill', b.c);
  put(pic.tLight, 'opacity', v.toFixed(3)); put(pic.tRoom, 'opacity', (v * .07).toFixed(3)); put(pic.tLip, 'opacity', Math.min(1, v * 1.6).toFixed(2)); put(pic.fMain, 'opacity', chan ? 0 : Math.min(1, v * 1.25).toFixed(2));
  if (a) { put(pic.fAux, 'fill', a.c); put(pic.fGlow, 'fill', a.c); }
  put(pic.fAux, 'opacity', a ? Math.min(1, a.v * 1.5).toFixed(2) : 0); put(pic.fGlow, 'opacity', a ? (a.v * .5).toFixed(2) : 0);
  const k = [0, .5, 1][x.aux1()] ?? 1; put(pic.tLed, 'fill', BUTTON[dev.led]); put(pic.tLed, 'opacity', k); put(pic.tHalo, 'opacity', k * .55);
  put(pic.tKnob, 'transform', live.pressed ? 'translate(5.1 10.7) scale(.97)' : '');
  if (live.pressed && ts - pressAt > 375 && hits.length) hits[hits.length - 1].hold = true;
  const info = describe(level, a);
  if ($('#stName').textContent !== info[0]) $('#stName').textContent = info[0];
  if ($('#stInfo').textContent !== info[1]) $('#stInfo').textContent = info[1];
  const key = hits.map(h => +h.hold).join('') + (!hits.length || (!live.pressed && ts - lastUp > 2600) ? 'x' : '');
  if (key !== draw.key) { draw.key = key; const last = hits[hits.length - 1]; $('#riff').innerHTML = key.endsWith('x') ? (draw.used || job || tab === 'guide' ? '' : `<span class="hint">${matchMedia('(hover:none)').matches ? 'This button works too' : 'Press the button, or use the space bar'}</span>`) : glyph(hits.length, last.hold); }
  if (!job && !live.pressed && draw.used && tab === 'controls' && ts - lastUp > 400 && ts - lastUp < 3000) { const m = modeNow(); if (m && m !== view) showMode(m); }
}
const modeNow = () => { let s = live.state; if (s === 'povd') s = live.under; return s === 'ramp' ? 'on' : MODES[s] ? s : null; };
function describe(level, a) {
  let s = live.state; const x = live.x;
  if (flash && performance.now() < flash.until) return ['Preview', `level ${flash.level}, ${lm(flash.level)}`];
  if (s === 'number') return [`Menu item ${x.item()}`, `ready for a number: ${x.number()}`];
  if (s.startsWith('cfg')) return ['Menu', x.item() ? `item ${x.item()}` : 'keep holding'];
  if (s === 'povd') return [MODES[live.under]?.name || 'Off', 'battery level as a colour'];
  if (s === 'ramp') return ['On', (x.chan() ? CHANNELS[x.chan()] : `level ${x.level()}, ${lm(x.level())}`) + (x.sunset() ? `, off in ${x.sunset()} min` : '')];
  if (s === 'strobe') return [STROBES[x.strobe()][0].toUpperCase() + STROBES[x.strobe()].slice(1), ''];
  if (s === 'version') return ['Firmware version', 'blinking it out'];
  if (s === 'momentary') return ['Momentary', 'only “Start over” gets you out'];
  return [MODES[s]?.name || 'Off', s === 'off' ? (level ? `level ${level}` : live.cfg.simple_ui_active ? 'Simple mode' : 'Advanced mode') : s === 'batt' && x.battcolor() ? 'shown as a colour' : ''];
}

// ---------- film strips: what the light does, recorded from the firmware ----------
const FW = 236, FH = 58;
let labBusy = Promise.resolve();
const inLab = f => labBusy = labBusy.then(f, f);            // one recording at a time
const film = (...a) => inLab(() => record(...a));
async function record(from, seq, { cfg, color } = {}) {
  lab.back(from); if (cfg) for (const k in cfg) lab.poke(k, cfg[k]);
  if (color) await quick(lab, [tapHold(1, 800, '', '')]);
  const s = score(seq), step = Math.max(10, s.length / 700), rows = []; await play(lab, s.notes, s.length, t => rows.push([t, lab.x.level(), lab.x.chan(), lab.rgb]), Math.min(15, step));
  const X = t => (t / s.length * FW).toFixed(1), top = 21, bot = 47, h = bot - top;
  let light = '', glow = '', path = null, col = '';
  const flush = () => { if (path) light += `<path d="${path}V${bot}Z" fill="${col}"/>`; path = null; };
  for (const [t, l, ch, rgb] of rows) { const b = beamLook(l, ch, rgb); if (!b) { flush(); continue; } const y = (bot - h * (.2 + .8 * (ch ? .4 : l / 150))).toFixed(1); if (b.c !== col) flush(); col = b.c; path = path ? `${path}H${X(t)}V${y}` : `M${X(Math.max(0, t - 15))} ${bot}V${y}`; }
  flush();
  const n = 118; for (let i = 0; i < n; i++) { const r = rows[Math.floor((i + .5) / n * rows.length)], a = r && auxLook(r[3], r[0]); if (a && a.v > .05 && !(r[2] && r[1])) glow += `<rect x="${i * 2}" y="47" width="2.1" height="4" fill="${a.c}" opacity="${Math.min(1, a.v * 1.3).toFixed(2)}"/>`; }
  const gap = s.notes.length > 1 ? Math.min(...s.notes.slice(1).map((v, i) => v.t - s.notes[i].t)) / s.length * FW : 9, w = clamp(gap * .66, 2.6, 7);
  const marks = s.notes.map(v => { const hold = v.d > 375, len = hold ? Math.max(w, v.d / s.length * FW) : w; return `<rect class="${hold ? 'ph' : 'p'}" x="${X(v.t)}" y="${8 - w / 2}" width="${len.toFixed(1)}" height="${w}" rx="${w / 2}"/>`; }).join('');
  return { notes: s.notes, length: s.length, svg: `<svg class="film" viewBox="0 0 ${FW} ${FH + 8}" role="img" aria-label="Presses on top, what the light does below, over ${(s.length / 1000).toFixed(1)} seconds">${marks}<rect class="bg" y="17" width="${FW}" height="34" rx="5"/>${light}${glow}<text class="t" y="64">0</text><text class="t" y="64" x="${FW}" text-anchor="end">${(s.length / 1000).toFixed(1)} s</text><line class="now" y1="0" y2="52" visibility="hidden"/></svg>` };
}
const headTick = (svg, length) => t => { const l = $('.now', svg); if (!l) return; l.setAttribute('visibility', t >= 0 && t < length ? 'visible' : 'hidden'); const x = clamp(t / length, 0, 1) * FW; l.setAttribute('x1', x); l.setAttribute('x2', x); };
const PLAY = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.2v11.6c0 .7.8 1.1 1.4.7l8.4-5.8c.5-.3.5-1 0-1.4L5.4 1.5C4.8 1.1 4 1.5 4 2.2z"/></svg>';
const TICK = '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9" fill="none" stroke="var(--good)" stroke-width="2"/><path d="M6 10.4l2.7 2.6L14 7.4" fill="none" stroke="var(--good)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

// ---------- Controls ----------
let tab = 'controls', view = 'off', findText = '', drawing = 0;
const EDGES = [['off', 'on', '1C'], ['off', 'lockout', '4C'], ['off', 'batt', '3C'], ['batt', 'temp', '2C'], ['temp', 'beacon', '2C'], ['beacon', 'sos', '2C'], ['off', 'strobe', '3H'], ['off', 'tactical', '6C'], ['off', 'momentary', '5C']];
const SPOTS = {
  wide: { size: [760, 290], off: [196, 145], on: [62, 56], lockout: [62, 234], batt: [336, 44], temp: [480, 44], beacon: [610, 44], sos: [714, 44], strobe: [398, 112], tactical: [378, 178], momentary: [346, 244] },
  tall: { size: [360, 330], off: [72, 150], on: [60, 40], lockout: [64, 270], batt: [262, 34], temp: [272, 86], beacon: [272, 134], sos: [272, 180], strobe: [256, 224], tactical: [240, 264], momentary: [226, 304] },
};
function mapHtml() {
  const s = phone.matches ? SPOTS.tall : SPOTS.wide, [W, H] = s.size;
  const line = EDGES.map(([a, b, p]) => { const [x1, y1] = s[a], [x2, y2] = s[b], k = phone.matches ? .5 : a === 'off' ? .46 : a === 'batt' ? .5 : .555; return { d: `M${x1} ${y1}L${x2} ${y2}`, on: a === view || b === view, x: x1 + (x2 - x1) * k, y: y1 + (y2 - y1) * k, p }; });
  return `<div class="map"><svg viewBox="0 0 ${W} ${H}" aria-hidden="true">${line.map(l => `<path d="${l.d}"${l.on ? ' class="lit"' : ''}/>`).join('')}</svg>${line.map(l => `<span class="edge" style="left:${l.x / W * 100}%;top:${l.y / H * 100}%">${l.p}</span>`).join('')}${Object.keys(MODES).map(m => `<button class="node" data-mode="${m}" ${m === view && !findText ? 'aria-current="true"' : ''} style="left:${s[m][0] / W * 100}%;top:${s[m][1] / H * 100}%">${MODES[m].name === 'Strobes and candle' ? 'Strobes, candle' : MODES[m].name}</button>`).join('')}<div class="key"><span><b class="code">3C</b>${glyph(3)} 3 clicks</span><span><b class="code">3H</b>${glyph(3, true)} 3 clicks, hold the last one</span></div></div>`;
}
const entryHtml = (mode, e, i) => { const [n, h] = parse(e[0]), adv = e[3].adv && !MODES[mode].adv; return `<div class="entry" data-entry="${mode}.${i}"><div class="how"><span class="code">${e[0]}</span>${glyph(n, h)}</div><div class="txt"><h3>${e[1]}${adv ? '<span class="tag">Advanced</span>' : ''}</h3>${e[2] ? `<p>${e[2]}</p>` : ''}${e[3].menu ? `<ol>${e[3].menu.map(t => `<li>${t}</li>`).join('')}</ol>` : ''}${e[3].read ? `<button class="link" data-act="blinks" data-kind="${e[3].read}">Read the blinks</button>` : ''}</div><div class="fw"></div><button class="play" data-act="show" aria-label="Show me: ${e[1]}">${PLAY}</button></div>`; };
function renderControls() {
  const q = findText.trim().toLowerCase();
  let list;
  if (q) {
    const hit = Object.keys(ENTRIES).map(m => [m, ENTRIES[m].map((e, i) => [e, i]).filter(([e]) => [e[0], e[1], e[2], MODES[m].name, ...(e[3].menu || [])].join(' ').toLowerCase().includes(q))]).filter(([, l]) => l.length);
    list = hit.length ? `<div class="list">${hit.map(([m, l]) => `<div class="sub">From ${MODES[m].name.toLowerCase()}</div>${l.map(([e, i]) => entryHtml(m, e, i)).join('')}`).join('')}</div>` : `<p class="dim">Nothing matches “${q.replace(/[<&]/g, '')}”. Try a word like glow, lock, timer or colour.</p>`;
  } else {
    const all = ENTRIES[view].map((e, i) => [e, i]), a = all.filter(([e]) => e[3].main), b = all.filter(([e]) => !e[3].main);
    list = `<div class="list">${a.map(([e, i]) => entryHtml(view, e, i)).join('')}${b.length ? `<div class="sub">The rest</div>${b.map(([e, i]) => entryHtml(view, e, i)).join('')}` : ''}</div>`;
  }
  const typing = document.activeElement?.id === 'q', pos = typing && $('#q').selectionStart;
  $('#controls').innerHTML = `<div class="head"><div><h1>${q ? 'Search' : `From ${MODES[view].name.toLowerCase()}`}</h1><p>${q ? 'Everything that matches, in every mode.' : MODES[view].line}</p></div><label class="find"><input id="q" type="search" placeholder="Find a control" aria-label="Find a control" value="${findText.replace(/"/g, '&quot;')}"></label></div>${mapHtml()}${list}
    <p class="dim">The strips are recorded from the firmware: presses on top, what the light does below.</p>`;
  if (typing) { $('#q').focus(); $('#q').setSelectionRange(pos, pos); }
  fillFilms();
}
async function fillFilms() {
  const run = ++drawing;
  for (const el of $$('#controls .entry')) {
    const [m, i] = el.dataset.entry.split('.'), e = ENTRIES[m][i];
    const f = await film(e[3].simple ? bases.simple : bases[m], entryParts(e), { color: e[3].color });
    if (run !== drawing) return;
    await new Promise(r => setTimeout(r));
    $('.fw', el).innerHTML = f.svg; el.film = f;
  }
}
function showMode(m) { view = m; findText = ''; renderControls(); }
function showEntry(el) {
  const [m, i] = el.dataset.entry.split('.'), e = ENTRIES[m][i], f = el.film; if (!f) return;
  const from = e[3].simple ? bases.simple : bases[m]; draw.used = false;
  perform(f.notes, f.length, { from, tick: headTick($('.film', el), f.length), end: () => { const l = $('.now', el); if (l) l.setAttribute('visibility', 'hidden'); } });
  if (e[3].color) later(async () => { await quick(live, [tapHold(1, 800, '', '')]); });
}
