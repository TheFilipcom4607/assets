// ---------- How it works ----------
const T1 = (n, w = 700) => tap(n, '', '', w), H1 = (n, ms, w = 700) => tapHold(n, ms, '', '', { wait: w });
const FILMS = {
  smooth: ['off', () => [H1(1, 2700, 500)], { ramp_style: 0 }], steps: ['off', () => [H1(1, 2900, 500)], { ramp_style: 1 }],
  memAuto: ['off', () => [T1(1), H1(1, 1300), T1(1, 5400), T1(1, 1500)], { manual_memory: 0 }],
  memAlways: ['off', () => [T1(1), H1(1, 1300), T1(1, 5400), T1(1, 1500)], { manual_memory: 30, manual_memory_timer: 0 }],
  turbo1: ['on', () => [T1(2, 1100), T1(2, 1100)], { ramp_2c_style: 1 }], turbo0: ['on', () => [T1(2, 1100), T1(2, 1100)], { ramp_2c_style: 0 }],
  turbo2: ['on', () => [T1(2, 1100), T1(2, 1100), H1(1, 2300, 700), T1(2, 1100)], { ramp_2c_style: 2 }],
  menu: ['on', () => [...menu(7, 2, 21)], {}],
};
const reel = (k, cap) => `<div><b style="font-size:14.5px">${cap}</b><div data-film="${k}"></div></div>`;
const VOLTS = [['3.0', 'red', 'nearly empty'], ['3.3', 'yellow', 'charge it soon'], ['3.5', 'green', 'getting low'], ['3.7', 'cyan', 'around half'], ['3.9', 'blue', 'plenty left'], ['4.1', 'purple', 'full']];
const RUNS = [[10, null, null], [30, 7, null], [50, 40, null], [70, 146, null], [90, 403, '5 h 42 min'], [110, 920, '4 h 11 min'], [130, 1740, '4 h 10 min'], [150, 2640, '4 h 3 min']];
const PORT = `<div class="port"><div><i class="led slow" style="--c:#34d058"></i><span><b>Green, slow blink:</b> the light is charging</span></div><div><i class="led" style="--c:#34d058"></i><span><b>Green, steady:</b> the light is full</span></div><div><i class="led" style="--c:#ff3b30"></i><span><b>Red, steady:</b> it’s charging your phone</span></div><div><i class="led slow" style="--c:#ff3b30"></i><span><b>Red, slow blink:</b> done charging your phone</span></div></div>`;
function renderLearn() {
  $('#learn').innerHTML = `<div><h1>How it works</h1><p class="dim" style="margin-top:8px">The few ideas that explain most of what the light does.</p></div>
  <div class="two">
    <div class="card fact"><h2>Glide or steps</h2><p>Hold the button to change brightness. Glide stops anywhere. Steps stop at 7 fixed levels, so you can count your way there. 6 clicks while on switches.</p>${reel('smooth', 'Glide')}${reel('steps', 'Steps')}</div>
    <div class="card fact"><h2>What it remembers</h2><p>Normally it turns on the way you left it. Save a brightness with 10 clicks and it always starts there. Both strips have the same presses: on, brighter, off, on.</p>${reel('memAuto', 'Remembers the last one')}${reel('memAlways', 'Saved at level 30')}<p>On the September firmware the saved one only kicks in once the battery colour has faded. Switch it straight back on and you get the last brightness.</p></div>
    <div class="card fact"><h2>Three kinds of double click</h2><p>What 2 clicks do while the light is on. Turbo gets hot and drops within minutes, so some people prefer it one step further away.</p>${reel('turbo1', 'Turbo and back (standard)')}${reel('turbo0', 'Highest normal level and back')}${reel('turbo2', 'Highest level, or turbo if it’s already there')}</div>
    <div class="card fact"><h2>How the menus work</h2><p>Every menu goes the same way. Keep holding, count the blinks, let go after the one you want. It goes dark, then flickers. Now enter a number: a click is 1, a hold is 10. Three seconds later it’s saved.</p>${reel('menu', '7H from on, item 2, number 21')}<p>Changed your mind? Keep holding past the last blink and nothing changes. Letting go and not clicking counts as 0, which some items take as an answer.</p></div>
  </div>
  <div class="card"><h2>Brightness and battery</h2>
    <table class="tab"><thead><tr><th>Level</th><th>Measured light</th><th style="width:38%"></th><th>Full battery lasts</th></tr></thead><tbody>${RUNS.map(([l, v, t]) => `<tr><td><b>${l === 150 ? 'Turbo' : l}</b></td><td>${v ? `${v} lm` : 'under 1 lm'}</td><td><i class="b" style="width:${Math.max(.5, (v || 0) / 26.4)}%"></i></td><td>${t || '–'}</td></tr>`).join('')}</tbody></table>
    <p class="dim">These are the 7 standard steps plus turbo, measured on one light with NTG35 5000K LEDs. Runtime was only timed for the brightest four. The top three last about the same because they all get warm and settle to a similar brightness, around 480 lm at the 50 °C limit.</p></div>
  <div class="card"><h2>Battery colours</h2><p>When you switch off, the front glows with this colour for 4 seconds. It’s also what the “voltage” glow colour shows.</p>
    <div class="volts">${VOLTS.map(([v, c, t]) => `<div style="--c:${LED[c]}"><b>${v} V+</b>${c}<br><span class="dim">${t}</span></div>`).join('')}</div>
    <p class="dim">Around 2.8 to 2.9 V it dims itself and then turns off to protect the battery.</p></div>
  <div class="two">
    <div class="card fact"><h2>Charging and power bank</h2><p>Nothing to switch on. Plug your phone in and it charges, with the light off or on. The light on the port tells you what’s going on:</p>${PORT}<p>It charges at up to 5 V 2 A and gives up to 5 V 1.5 A. The official Anduril manual mentions 2H in battery check for power bank mode. That’s for other lights, on this one it does nothing.</p></div>
    <div class="card fact"><h2>What the glow costs</h2><p>With the light off, only the glow uses battery. Measured with white:</p>
      <table class="tab"><thead><tr><th>Glow</th><th>Draws</th><th>5000 mAh lasts about</th></tr></thead><tbody><tr><td>High</td><td>3.47 mA</td><td>2 months</td></tr><tr><td>Low</td><td>0.28 mA</td><td>2 years</td></tr><tr><td>Off</td><td>0.05 mA</td><td>longer than the battery keeps</td></tr></tbody></table><p>Breathing and blinking weren’t measured. They should land somewhere between low and high.</p></div>
    <div class="card fact"><h2>Heat</h2><p>The light slowly dims itself to stay near its limit, 50 °C as standard. In 1lumen’s test, raising it to 60 °C held 720 lm instead of 480, and the battery lasted 2 h 27 min instead of about 4 hours.</p><p>If you set it by hand: click the limit minus 29. The official manual says 20 clicks for 50 °C, but the firmware makes that 49. It needs 21.</p></div>
    <div class="card fact"><h2>Firmware</h2><p>15 clicks from off blinks the version, like 0283, then the date. 0283 is this light. 0284 is the 32 W version for weaker LEDs, with the same controls.</p><p>The 11 December 2026 release adds black (no colour) to the glow colours and fixes some glow bugs. The buttons work the same. To update you need a 3-pin UPDI adapter and the file <b style="overflow-wrap:anywhere">anduril.m0283.r2026-12-11.hank-lume-x1-c.hex</b> from the <a href="https://github.com/ToyKeeper/anduril/releases">release page</a>. The number has to match what yours blinks.</p></div>
  </div>`;
  for (const el of $$('#learn [data-film]')) { const [m, seq, cfg] = FILMS[el.dataset.film]; film(bases[m], seq(), { cfg }).then(f => { el.innerHTML = f.svg; }); }
}

// ---------- Fix it ----------
const FIXES = [
  ['I want it brighter', 'Holding stops at level 130 of 150. Turbo is above that. It gets hot fast, and dims itself within minutes.', [['2C', 'Turbo, while it’s on'], ['10H', 'No big difference? You’re in Simple mode. From off, hold for a second to open Advanced']], ['on', '2C'], { smoothCeil: 150, style: 0 }],
  ['It only gives a tiny bit of light, and only while I hold', 'It’s locked.', [['3C', 'Unlock, stays off'], ['4C', 'Unlock and turn on']], ['lockout', '4C']],
  ['It lights only while I hold, and nothing else works', 'Momentary mode, from 5 clicks. No button press gets you out. Loosen the tailcap until it goes dead, then tighten it.', []],
  ['Holding gives fixed brightness levels or a strobe, then off again', 'Tactical mode, from 6 clicks from off.', [['6C', 'Leave tactical mode']], ['tactical', '6C']],
  ['Click, click, hold does nothing, or the menus don’t open', 'It’s in Simple mode, which hides strobes and menus.', [['10H', 'Open Advanced, hold for a second']], ['off', '10H']],
  ['Double click only gives the highest level, not turbo', 'Simple mode does that too.', [['10H', 'Open Advanced']], ['off', '10H']],
  ['It climbs in steps, or it suddenly glides', 'You switched it with 6 clicks (or 3) while it was on. Do it again.', [['6C', 'Switch back, while it’s on']], ['on', '6C']],
  ['It lights in a colour instead of white', 'Extra light colours are on, and 3 clicks changed it.', [['3C', 'Next colour, while it’s on. Repeat until it’s the main light']]],
  ['It always turns on at the same brightness', 'A brightness was saved with 10 clicks.', [['10H', 'While on: let go after the first blink, then hands off until it’s dark']], null, { memory: 'auto' }],
  ['It keeps getting dimmer by itself', 'That’s normal on high and turbo. It keeps itself from getting too hot. You can raise the heat limit in the settings maker. If the battery is low it also steps down.', [['3C', 'From off: check the battery']], ['off', '3C']],
  ['It turns off by itself after a while', 'The sleep timer was on (5 clicks, hold the last one). Turning the light off cancels it. If it went dim first and glows red or yellow, charge it.', [['3C', 'From off: check the battery']], ['off', '3C']],
  ['It gets locked by itself', 'Auto-lock is on.', [['4C', 'Unlock and turn on']], ['lockout', '4C'], { autolock: 0 }],
  ['It glows for a few seconds after I switch it off', 'That’s the battery colour. You can shorten it or turn it off.', [], null, { glow: 0 }],
  ['The temperature it blinks is wrong', 'After a factory reset it assumes it’s 21 °C at that moment. Let it sit in the room for an hour, then tell it the real temperature in the settings maker, under Safety and battery.', []],
  ['I have no idea what state it’s in', 'Reset it. From off, 13 clicks, and hold the last one for about 4 seconds, until the flicker stops. If the button is no help, loosen the tailcap, hold the button, tighten the tailcap and keep holding.', [['13H', 'Factory reset, from off']], ['off', '13H']],
];
let cells = [3, 9, 5];
function renderFix() {
  $('#fix').innerHTML = `<div><h1>Fix it</h1><p class="dim" style="margin-top:8px">Find what it’s doing.</p></div>
    <div class="faq">${FIXES.map(([q, a, l, demo, set], i) => `<details><summary>${q}</summary><div class="a"><p>${a}</p>${l.map(([p, t]) => `<div class="fixdo"><span class="code">${p}</span>${glyph(...parse(p))}<span>${t}</span></div>`).join('')}<div class="row">${demo ? `<button class="ghost" data-fixdemo="${i}">Show me on the light</button>` : ''}${set ? `<button class="ghost" data-fixset="${i}">${set.smoothCeil ? 'Let holding go all the way to turbo' : 'Add this to the settings maker'}</button>` : ''}</div></div></details>`).join('')}</div>
    <div class="card"><h2>What did it blink?</h2><p class="dim">Battery check blinks three numbers. A very quick blink is a zero. Then it repeats.</p><div class="dec">${cells.map((v, i) => `<span class="step"><button data-cell="${i}" data-d="-1" aria-label="Less">−</button><output style="min-width:44px;font-size:20px">${v}</output><button data-cell="${i}" data-d="1" aria-label="More">+</button></span>`).join('')}<div class="res">${readCells()}</div></div></div>
    <div class="card"><h2>The light on the USB port</h2>${PORT}</div>`;
}
function readCells() {
  const v = cells[0] + cells[1] / 10 + cells[2] / 100, k = [...VOLTS].reverse().find(x => v >= +x[0] - .0001);
  if (v > 4.25 || v < 2.5) return `<span><b>${v.toFixed(2)} V</b><br><span class="dim">doesn’t look right, count again</span></span>`;
  return `<i style="background:${k ? LED[k[1]] : '#444'}"></i><span><b>${v.toFixed(2)} V</b>, ${k ? k[2] : 'empty'}<br><span class="dim">${k ? `the glow would be ${k[1]}` : 'charge it now'}</span></span>`;
}

// ---------- My light ----------
function myLight() {
  $('#mylightBox').innerHTML = `<form method="dialog"><h2>My light</h2>
    <div><h3>Firmware</h3><p class="dim" style="margin:3px 0 10px">15 clicks from off blinks it: model, then the date. It only changes the order of the glow colours. 1lumen’s review light had September.</p><div class="ctl">${[['shipped', '12 September 2026'], ['latest', '11 December 2026, the newest']].map(([v, t]) => `<button type="button" class="opt" data-dev="version" data-v="${v}" aria-pressed="${dev.version === v}">${t}</button>`).join('')}</div></div>
    <div><h3 style="margin-bottom:10px">Body</h3><div class="ctl">${Object.entries(BODIES).map(([v, [t, c]]) => `<button type="button" class="opt" data-dev="body" data-v="${v}" aria-pressed="${dev.body === v}"><i class="sw" style="background:${c}"></i>${t}</button>`).join('')}</div></div>
    <div><h3 style="margin-bottom:10px">Light colour</h3><div class="ctl">${Object.entries(TINTS).map(([v, c]) => `<button type="button" class="opt" data-dev="tint" data-v="${v}" aria-pressed="${dev.tint == v}"><i class="sw" style="background:${c}"></i>${v} K</button>`).join('')}</div></div>
    <div><h3 style="margin-bottom:10px">Button light</h3><div class="ctl">${Object.entries(BUTTON).map(([v, c]) => `<button type="button" class="opt" data-dev="led" data-v="${v}" aria-pressed="${dev.led === v}"><i class="sw" style="background:${c}"></i>${cap(v)}</button>`).join('')}</div></div>
    <button class="go" style="justify-self:start">Done</button></form>`;
}

// ---------- moving around ----------
function go(t, keepScroll) {
  tab = t; G = null; for (const s of $$('main>section')) s.hidden = s.id !== t;
  for (const b of $$('nav button')) b.toggleAttribute('aria-current', b.dataset.tab === (t === 'guide' ? 'setup' : t));
  if (t === 'controls') renderControls(); if (t === 'setup') { renderSetup(); preview(); } if (t === 'learn') renderLearn(); if (t === 'fix') renderFix();
  if (t !== 'guide') { try { history.replaceState(null, '', '#' + t); } catch {} }
  if (!keepScroll) scrollTo(0, 0);
}
let beforeReset = null;                                         // so a second click takes it back
const ACTS = {
  mylight() { myLight(); $('#mylightBox').showModal(); },
  restart() { draw.used = false; goTo('off'); if (tab === 'controls') showMode('off'); },
  show(b) { showEntry(b.closest('.entry')); },
  sequence: openSequence, backsetup: () => go('setup'), list: () => { later(() => { job = null; }); tone(false); openSequence(); },
  clear() { want = { ...base() }; renderSetup(); preview(); },
  print: () => print(),
  async copy(b) { const t = plain(); try { await navigator.clipboard.writeText(t); } catch { const a = document.createElement('textarea'); a.value = t; document.body.append(a); a.select(); document.execCommand('copy'); a.remove(); } b.textContent = 'Copied'; setTimeout(() => { b.textContent = 'Copy as text'; }, 1500); },
  playall: startGuide,
  go() { if (!G) return; if (G.phase === 'ready') runCard(); else if (G.phase === 'run') { later(() => { job = null; if (live.pressed) live.button(false); }); tone(false); showCard(); } else next(); },
  again() { showCard(); runCard(); },
  remember() { now = { ...made.after }; fresh = false; savedOn = new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' }); want = { ...now }; keep(); inLab(makeBases); go('setup'); },
  tofresh() { fresh = true; go('setup'); },
  isreset() { const [n, on] = isReset() && beforeReset || [{ ...FACTORY }, null]; beforeReset = [now, savedOn]; rebase(() => { now = n; savedOn = on; fresh = false; keep(); }); inLab(makeBases); $('[data-act=isreset]').focus(); },
};
const rebase = change => { const old = base(), diff = Object.keys(want).filter(k => !same(want[k], old[k])).map(k => [k, want[k]]); change(); want = { ...base(), ...Object.fromEntries(diff) }; renderSetup(); preview(); };
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.tab) go(d.tab);
  else if (d.act) ACTS[d.act](b);
  else if (d.mode) { draw.used = false; goTo(d.mode); showMode(d.mode); }
  else if (d.set) change(d.set, JSON.parse(d.v), lookOf(d.set));
  else if (d.many) { const i = +d.many; change('channels', want.channels.includes(i) ? want.channels.filter(c => c !== i) : [...want.channels, i].sort((a, c) => a - c)); }
  else if (d.nudge) { const it = d.nudge === 'memMinutes' ? { v: [1, 2, 3, 5, 10, 15, 20, 30, 45, 60, 90, 120] } : GROUPS().flatMap(g => g[1]).find(i => i.id === d.nudge); let i = it.v.findIndex(v => same(v, want[d.nudge])); if (want[d.nudge] === null && it.start) i = it.v.indexOf(it.start) - 1; const v = it.v[clamp(want[d.nudge] === it.v[1] && d.d < 0 ? 0 : i + +d.d, 0, it.v.length - 1)]; change(d.nudge, v, lookOf(d.nudge)); $(`[data-nudge="${d.nudge}"][data-d="${d.d}"]`)?.focus(); }
  else if (d.undo) { for (const id of d.undo.split(',')) want[id] = base()[id]; renderSetup(); preview(); }
  else if (d.preset) { Object.assign(want, PRESETS[d.preset][2]); renderSetup(); preview('off'); }
  else if (d.cell) { cells[d.cell] = clamp(cells[d.cell] + +d.d, 0, 9); const y = scrollY, open = $$('#fix details').map(x => x.open); renderFix(); $$('#fix details').forEach((x, i) => { x.open = open[i]; }); scrollTo(0, y); }
  else if (d.fixdemo) { const [m, p] = FIXES[d.fixdemo][3], ent = ENTRIES[m].find(x => x[0] === p), s = score(entryParts(ent)); draw.used = false; perform(s.notes, s.length, { from: ent[3].simple ? bases.simple : bases[m], lead: 900 }); }
  else if (d.fixset) { const set = FIXES[d.fixset][4], k = Object.keys(set)[0]; if (same(now[k], set[k])) now[k] = { memory: 'always', autolock: 5, glow: 4, smoothCeil: 130 }[k]; Object.assign(want, set); go('setup'); }
  else if (d.dev) { const v = d.dev === 'tint' ? +d.v : d.v; dev[d.dev] = v; if (d.dev === 'version') { for (const p of [now, want]) for (const k of ['color', 'lockColor']) if (!COLORS[v].includes(p[k])) p[k] = 'red'; } keep(); myLight(); buildTorch(); draw.key = null; if (d.dev === 'version') newFirmware(); else if (tab !== 'guide') go(tab, true); }
});
document.addEventListener('change', e => {
  const t = e.target, d = t.dataset;
  if (d.sel) change(d.sel, JSON.parse(t.value));
  if (d.now) rebase(() => { now[d.now] = JSON.parse(t.value); keep(); });
  if (t.id === 'fresh') rebase(() => { fresh = t.checked; });
  if (t.id === 'auto') auto = t.checked;
  if (t.id === 'beep') { beep = t.checked; if (beep && !actx) actx = new (window.AudioContext || window.webkitAudioContext)(); }
  if (d.bar) { change(d.bar, +t.value); $(`[data-bar="${d.bar}"]`)?.focus(); }
});
document.addEventListener('input', e => {
  const t = e.target, d = t.dataset;
  if (t.id === 'q') { findText = t.value; renderControls(); }
  if (t.id === 'cv') { $('#cvOut').textContent = (t.value / 100).toFixed(2) + ' V'; live.cv = +t.value; live.x.battery(live.cv); }
  if (d.bar) {                                                  // while dragging: move the picture, plan on release
    const pair = { smoothFloor: 'smoothCeil', stepFloor: 'stepCeil', simpleFloor: 'simpleCeil' }, f = pair[d.bar] ? d.bar : Object.keys(pair).find(k => pair[k] === d.bar), v = +t.value, box = t.closest('.ctl');
    if (f && d.bar === f) t.value = want[f] = Math.min(v, want[pair[f]] - 5); else if (f) t.value = want[d.bar] = Math.max(v, want[f] + 5); else want[d.bar] = v;
    flash = { level: want[d.bar], until: performance.now() + 1100 };
    if (f) { $('.cut.a', box).style.width = pc(want[f]) + '%'; $('.cut.b', box).style.width = 100 - pc(want[pair[f]]) + '%'; $$('.dotp', box).forEach(x => x.remove()); }
    const spans = $$('.ends span', box), put2 = (el, v) => { el.innerHTML = `<b>Level ${v}</b> ${lm(v)}`; };
    if (f) { put2(spans[0], want[f]); put2(spans[1], want[pair[f]]); } else put2(spans[0], want[d.bar]);
  }
});
let held = false;
const typing = () => /^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement?.tagName) && document.activeElement.type !== 'checkbox' && document.activeElement.type !== 'range';
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || typing() || $('dialog[open]')) return;
  if (tab === 'guide' && G) { if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); if (!e.repeat) ACTS.go(); } else if (e.key === 'r') ACTS.again(); return; }
  if (e.code === 'Space') { e.preventDefault(); if (!e.repeat && tab !== 'guide') { held = true; draw.used = true; byHand(true, e); } }
});
addEventListener('keyup', e => { if (e.code === 'Space' && held) { e.preventDefault(); held = false; byHand(false, e); } });
const pad = $('#press');
pad.addEventListener('pointerdown', e => { if (!live || (tab === 'guide' && G)) return; e.preventDefault(); try { pad.setPointerCapture(e.pointerId); } catch {} held = true; draw.used = true; byHand(true, e); });
for (const ev of ['pointerup', 'pointercancel']) pad.addEventListener(ev, e => { if (held) { held = false; byHand(false, e); } });
pad.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('blur', () => { if (held) { held = false; byHand(false); } });
let sized; addEventListener('resize', () => { clearTimeout(sized); sized = setTimeout(() => { buildTorch(); if (tab === 'controls') renderControls(); }, 120); });
phone.addEventListener('change', () => { buildTorch(); if (tab === 'controls') renderControls(); });

async function newFirmware() {
  await inLab(makeBases);
  const l = new Light(mods[dev.version]); l.cv = live ? live.cv : 395; await l.power(); l.back(bases.off);
  await new Promise(r => { if (!live) { live = l; r(); } else later(() => { live = l; job = null; r(); }); });
  go(tab === 'guide' ? 'setup' : tab, true);
}
(async () => {
  try {
    for (const v in WASM) mods[v] = await WebAssembly.compile(bytes(WASM[v]));
    buildTorch(); const h = location.hash.slice(1); if (['controls', 'setup', 'learn', 'fix'].includes(h)) tab = h;
    await newFirmware(); requestAnimationFrame(frame);
  } catch (e) { console.error(e); $('main').insertAdjacentHTML('afterbegin', '<div class="card"><h2>The virtual light couldn’t start</h2><p>This page needs a browser with WebAssembly. Open the file in Chrome, Safari or Firefox instead of a file preview.</p></div>'); }
})();
