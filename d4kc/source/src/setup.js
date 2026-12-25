// ---------- Settings maker ----------
const cap = s => s[0].toUpperCase() + s.slice(1);
const LEVELS = [1, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130, 140, 150];
const slots = () => [...LEVELS.map(v => [v, v === 150 ? 'Turbo' : `Level ${v}, ${lm(v)}`]), ...STROBES.map((s, i) => [151 + i, cap(s)])];
const looks = () => PATTERNS.map(p => [p, cap(p)]), hues = () => COLORS[dev.version].slice(0, -1).map(c => [c, cap(c)]);
const upTo = [[-1, 'Never'], [0, 'Always'], [10, 'From level 10'], [25, 'From level 25'], [50, 'From level 50'], [80, 'From level 80'], [110, 'From level 110']];
const range = (a, b, s = 1) => Array.from({ length: Math.floor((b - a) / s) + 1 }, (_, i) => a + i * s);
const volt = v => v ? `${v > 0 ? '+' : '−'}${(Math.abs(v) / 100).toFixed(2)} V` : 'none';

// kind: opts (buttons), sel (list), step (− value +), bar (two brightness handles), lev (one handle)
const GROUPS = () => [
  ['Brightness', [
    { id: 'style', t: 'Hold the button', kind: 'opts', o: [[0, 'It glides'], [1, 'It climbs in steps']] },
    want.style ? { ids: ['stepFloor', 'stepCeil'], t: 'Lowest and highest', why: 'Turbo still goes past the highest.', kind: 'bar', dots: 'steps' } : { ids: ['smoothFloor', 'smoothCeil'], t: 'Lowest and highest', why: 'Turbo still goes past the highest.', kind: 'bar' },
    want.style ? { id: 'steps', t: 'How many steps', kind: 'step', v: range(2, 15), f: v => `${v} steps` } : { id: 'smoothSpeed', t: 'How fast it glides', kind: 'opts', o: [[1, 'Normal'], [2, 'Half speed'], [3, 'A third'], [4, 'A quarter']] },
    { id: 'fade', t: 'Changing brightness', kind: 'opts', o: [[1, 'Fades'], [0, 'Jumps']] },
  ]],
  ['Turning on', [
    { ids: ['memory', 'memLevel', 'memMinutes'], t: 'Starts at', kind: 'memory', why: want.memory !== 'auto' && dev.version === 'shipped' && want.glow ? 'September firmware: it goes back to this once the battery colour has faded, so not if you switch it straight back on.' : '' },
    { id: 'turbo', t: 'Double click while on', kind: 'opts', o: [[1, 'Turbo'], [0, 'Highest level'], [2, 'Highest, or turbo if already there']] },
    { id: 'channels', t: '3 clicks while on also gives me', why: 'With any of these on, 3 clicks changes colour and only 6 clicks switches glide and steps.', kind: 'many', o: [['red', 2], ['yellow', 3], ['green', 4], ['cyan', 5], ['blue', 6], ['purple', 7], ['white', 8], ['any colour', 1]] },
    { id: 'moonStay', t: 'Hold from off', why: 'Always starts at the lowest level.', kind: 'opts', o: [[0, 'Climbs if I keep holding'], [1, 'Stays low until I let go']] },
  ]],
  ['Glow', [
    { id: 'pattern', t: 'When it’s off', kind: 'opts', o: looks(), look: 'off' },
    { id: 'color', t: 'Colour when off', why: 'Voltage shows how full the battery is.', kind: 'opts', o: hues(), sw: 1, look: 'off' },
    { id: 'lockPattern', t: 'When it’s locked', why: 'Make it different and you can tell at a glance.', kind: 'opts', o: looks(), look: 'lockout' },
    { id: 'lockColor', t: 'Colour when locked', kind: 'opts', o: hues(), sw: 1, look: 'lockout' },
    { id: 'auxLow', t: 'Brightness of dim looks', why: 'Low, breathing, fast breathing and blinking.', kind: 'step', v: range(0, 14), f: v => `${v + 1} of 15`, look: 'low' },
    { id: 'auxHigh', t: 'Brightness of bright looks', why: 'High, heavy breathing and blinking.', kind: 'step', v: range(0, 14), f: v => `${v + 1} of 15`, look: 'high' },
    { id: 'glow', t: 'Battery colour after switching off', kind: 'step', v: range(0, 15), f: v => v ? `${v} s` : 'Not at all' },
    { id: 'auxOn', t: 'Glow while the light is on', kind: 'opts', o: [[0, 'None'], [1, 'Button'], [2, 'Front'], [3, 'Both']] },
    { id: 'auxFrom', t: 'Dim glow while on', why: 'If you chose any glow while the light is on.', kind: 'sel', o: upTo }, { id: 'auxBright', t: 'Bright glow while on', kind: 'sel', o: upTo },
  ]],
  ['Strobes and tactical', [
    { id: 'strobe', t: 'Click, click, hold opens', kind: 'sel', o: STROBES.map((s, i) => [i, cap(s)]) },
    { id: 'beacon', t: 'Beacon flashes every', kind: 'step', v: range(1, 30), f: v => `${v} s` },
    { id: 'tac1', t: 'Tactical, 1 press', kind: 'sel', o: slots() }, { id: 'tac2', t: 'Tactical, 2 presses', kind: 'sel', o: slots() }, { id: 'tac3', t: 'Tactical, 3 presses', kind: 'sel', o: slots() },
  ]],
  ['Safety and battery', [
    { id: 'autolock', t: 'Lock itself', why: 'So it can’t turn on in a bag.', kind: 'step', v: [0, 1, 2, 3, 5, 10, 15, 20, 30, 45, 60, 90, 120], f: v => v ? `after ${v} min` : 'Never' },
    { id: 'heat', t: 'Heat limit', why: 'Higher stays bright for longer and gets hotter in your hand.', kind: 'step', v: range(35, 70), f: v => `${v} °C` },
    { id: 'room', t: 'Fix its thermometer', why: 'Only if the temperature check is wrong. Leave the light in the room for an hour first.', kind: 'step', v: [null, ...range(10, 35)], f: v => v == null ? 'Leave it' : `it’s ${v} °C now`, start: 21 },
    { id: 'voltFix', t: 'Fix the battery reading', why: 'Compare it with a multimeter.', kind: 'step', v: range(-19, 20), f: volt },
    { id: 'blinkWith', t: 'Battery check blinks with', kind: 'sel', o: CHANNELS.map((c, i) => [i, cap(c)]) },
  ]],
  ['Simple mode', [
    { ids: ['simpleFloor', 'simpleCeil'], t: 'Lowest and highest', kind: 'bar', dots: 'simpleSteps' },
    { id: 'simpleSteps', t: 'How many steps', kind: 'step', v: range(1, 15), f: v => `${v} step${v > 1 ? 's' : ''}` },
    { id: 'simpleTurbo', t: 'Double click while on', kind: 'opts', o: [[0, 'Highest level'], [1, 'Turbo'], [2, 'Highest, or turbo if already there']] },
    { id: 'ui', t: 'Leave the light in', why: 'Simple hides strobes, menus and turbo.', kind: 'opts', o: [['unsure', 'Whatever it ends up in'], ['advanced', 'Advanced'], ['simple', 'Simple']] },
  ]],
];
const PRESETS = [
  ['Night stand', 'Dim red glow so you can find it. Starts at the very lowest and stays there.', { pattern: 'low', color: 'red', smoothFloor: 1, moonStay: 1, glow: 0 }],
  ['Pocket', 'Locks itself after 5 minutes. Glows with the battery colour when locked.', { autolock: 5, lockPattern: 'low', lockColor: 'voltage' }],
  ['Months in a drawer', 'All glow off, so the battery lasts as long as it can.', { pattern: 'off', lockPattern: 'off', glow: 0, auxOn: 0 }],
  ['Same every time', 'Always turns on at level 50, about 40 lm. Holding climbs in steps.', { memory: 'always', memLevel: 50, style: 1 }],
  ['Full send', 'Glides all the way to turbo. Heat limit up to 60 °C.', { smoothCeil: 150, heat: 60, turbo: 1, style: 0 }],
];
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const isReset = () => !fresh && same(now, FACTORY);            // straight after a reset nobody chose Simple, so don't end in it
const base = () => fresh || isReset() ? { ...FACTORY, ui: 'unsure' } : now;
want = { ...base() };
const label = (it, id, v) => { const t = String(named(it, id, v)); return /^\d|°/.test(t) ? t : t[0].toLowerCase() + t.slice(1); };
const named = (it, id, v) => it.kind === 'opts' || it.kind === 'sel' ? (it.o.find(o => o[0] === v) || [0, v])[1] : it.kind === 'step' ? it.f(v) : it.kind === 'many' ? (v.length > 1 ? it.o.filter(o => v.includes(o[1])).map(o => o[0]).join(', ') : 'nothing') : id === 'memory' ? { auto: 'the last brightness', always: 'a saved brightness', timer: 'a saved brightness after a while' }[v] : id === 'memMinutes' ? `${v} min` : `level ${v}`;
const btn = (id, v, text, on, extra = '') => `<button class="opt" data-set="${id}" data-v='${JSON.stringify(v)}' aria-pressed="${on}">${extra}${text}</button>`;
const sw = c => `<i class="sw" style="background:${LED[c] || 'conic-gradient(#ff3b30,#ffd60a,#34d058,#2fd9ea,#3a6bff,#c04bff,#ff3b30)'}"></i>`;
const stepper = (id, text) => `<span class="step"><button data-nudge="${id}" data-d="-1" aria-label="Less">−</button><output>${text}</output><button data-nudge="${id}" data-d="1" aria-label="More">+</button></span>`;
const pc = v => (v - 1) / 149 * 100;
const barHtml = (a, b, dots) => `<div class="bar" style="--tint:${TINTS[dev.tint]}"><div class="track"></div><div class="cut a" style="width:${pc(want[a])}%"></div><div class="cut b" style="width:${100 - pc(want[b])}%"></div>${dots ? stepLevels(want[a], want[b], want[dots]).map(v => `<i class="dotp" style="left:calc(13px + (100% - 26px) * ${pc(v) / 100})"></i>`).join('') : ''}<input type="range" min="1" max="150" value="${want[a]}" data-bar="${a}" aria-label="Lowest level"><input type="range" min="1" max="150" value="${want[b]}" data-bar="${b}" aria-label="Highest level"></div><div class="ends"><span><b>Level ${want[a]}</b> ${lm(want[a])}</span><span><b>Level ${want[b]}</b> ${lm(want[b])}</span></div>`;
function control(it) {
  if (it.kind === 'opts') return it.o.map(([v, t]) => btn(it.id, v, t, same(want[it.id], v), it.sw ? sw(v) : '')).join('');
  if (it.kind === 'sel') return `<select class="pick" data-sel="${it.id}">${it.o.some(o => same(o[0], want[it.id])) ? '' : `<option selected value='${JSON.stringify(want[it.id])}'>Level ${want[it.id]}</option>`}${it.o.map(([v, t]) => `<option value='${JSON.stringify(v)}' ${same(want[it.id], v) ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
  if (it.kind === 'step') return stepper(it.id, it.f(want[it.id]));
  if (it.kind === 'many') return it.o.map(([t, i]) => `<button class="opt" data-many="${i}" aria-pressed="${want.channels.includes(i)}">${sw(t)}${cap(t)}</button>`).join('');
  if (it.kind === 'bar') return barHtml(...it.ids, it.dots);
  const [f, c] = memRange(), m = want.memory;                                  // memory
  return ['auto', 'always', 'timer'].map(v => btn('memory', v, { auto: 'The last brightness', always: 'Always the same', timer: 'The same after a while' }[v], m === v)).join('') +
    (m === 'auto' ? '' : `<div class="bar" style="--tint:${TINTS[dev.tint]}"><div class="track"></div><input type="range" min="1" max="150" value="${want.memLevel}" data-bar="memLevel" aria-label="Starting level"></div><div class="ends"><span><b>Level ${want.memLevel}</b> ${lm(want.memLevel)}</span><span class="dim">you’ll set it by eye</span></div>`) +
    (m === 'timer' ? `<span class="lbl">Off for this long, then it forgets the last brightness</span>${stepper('memMinutes', `${want.memMinutes} min`)}` : '');
}
const memRange = () => want.style ? [want.stepFloor, want.stepCeil] : [want.smoothFloor, want.smoothCeil];
function snapMem() { const [f, c] = memRange(); want.memLevel = clamp(want.memLevel, f, c); if (want.style) { const l = stepLevels(f, c, want.steps); want.memLevel = l.reduce((a, v) => Math.abs(v - want.memLevel) < Math.abs(a - want.memLevel) ? v : a, l[0]); } }
const pickNow = (id, opts) => `<select class="pick" data-now="${id}">${opts.map(([v, t]) => `<option value='${JSON.stringify(v)}' ${same(now[id], v) ? 'selected' : ''}>${t}</option>`).join('')}</select>`;

let made = null, cards = [];
function makePlan() {
  if (want.memory !== 'auto') snapMem();
  made = plan(want, now, dev.version, fresh);
  cards = []; let wait = [];
  for (const s of made.steps) {
    if (s.id === 'off' || (s.move && s.id === 'spin' && /^Back/.test(s.title))) { if (wait.length) wait.push(s); else cards[cards.length - 1].steps.push(s); }
    else if (s.move) wait.push(s); else { cards.push({ title: s.title, main: s, steps: [...wait, s] }); wait = []; }
  }
  if (wait.length && cards.length) cards[cards.length - 1].steps.push(...wait);
  for (const c of cards) { c.parts = c.steps.flatMap(s => s.parts); c.score = score(c.parts); }
}
const total = () => cards.reduce((a, c) => a + c.score.length, 0), pressCount = () => cards.reduce((a, c) => a + c.score.notes.length, 0);

function renderSetup() {
  const from = base();
  const row = it => { const ids = it.ids || [it.id], bad = ids.filter(id => !same(want[id], from[id]) && !(it.kind === 'memory' && want.memory === 'auto' && id !== 'memory') && !(it.kind === 'memory' && id === 'memMinutes' && want.memory !== 'timer'));
    return `<div class="set${bad.length ? ' changed' : ''}"><div><h3>${it.t}</h3>${it.why ? `<p class="why">${it.why}</p>` : ''}${bad.length ? `<span class="was">was ${bad.map(id => label(it, id, from[id])).join(' to ')} <button data-undo="${ids.join(',')}">undo</button></span>` : ''}</div><div class="ctl">${control(it)}</div></div>`; };
  $('#setup').innerHTML = `<div><h1>Pick what you want, get the presses</h1><p class="dim" style="margin-top:8px">Change anything below. The light on this page shows your choices as you go. Then press along and your real one will match.</p></div>
    <div class="card"><h2>What your light does now</h2>
      <div><button class="opt" data-act="isreset" aria-pressed="${isReset()}">I just factory reset it</button></div>
      ${savedOn ? `<p class="dim">Saved here on ${savedOn}, after your last sequence.</p>` : ''}
      ${fresh ? '' : `<p class="nowline">When it’s off it glows ${pickNow('pattern', looks())} in ${pickNow('color', hues())}. When I hold the button it ${pickNow('style', [[0, 'glides'], [1, 'climbs in steps']])}. It’s in ${pickNow('ui', [['unsure', 'I don’t know which'], ['advanced', 'Advanced'], ['simple', 'Simple']])} mode.</p><p class="dim">Some presses mean “next one”, so the count depends on where you start. For Simple or Advanced: click 3 times from off. If it blinks the voltage once and stops, it’s Simple. If it keeps going, it’s Advanced.</p>`}
      <label class="check"><input type="checkbox" id="fresh" ${fresh ? 'checked' : ''}><span><b>Start with a factory reset</b><br><span class="dim">Best if you’ve changed things and don’t remember what. Everything you don’t pick below goes back to standard.</span></span></label>
    </div>
    <div><h2 style="margin-bottom:12px">Start from an idea</h2><div class="presets">${PRESETS.map((p, i) => `<button data-preset="${i}"><b>${p[0]}</b><span>${p[1]}</span></button>`).join('')}</div></div>
    ${GROUPS().map(([t, l]) => `<div class="card"><h2>${t}</h2>${l.map(row).join('')}</div>`).join('')}
    <div class="dock">${dockHtml()}</div>`;
}
function dockHtml() {
  makePlan(); const n = cards.length;
  return `<div><b>${n ? `${n} step${n > 1 ? 's' : ''}, about ${secs(total() * 1.25)}` : 'Nothing changed yet'}</b><span>${n ? `${pressCount()} presses, one step at a time` : 'Pick something and the presses show up here'}</span></div><div class="row">${n ? '<button class="ghost clr" data-act="clear" style="background:none;border-color:#8886">Clear</button>' : ''}<button class="go" data-act="sequence" ${n ? '' : 'disabled'}>Show me the presses</button></div>`;
}
let previewTimer;
function preview(look) {
  clearTimeout(previewTimer);
  previewTimer = setTimeout(() => later(async () => {
    job = null; hits = []; live.back(bases.off); setup(live, { ...want, ui: 'advanced' });
    if (look === 'low' || look === 'high') live.poke('auxrgb_off_mode', (look === 'low' ? 1 : 2) << 4 | COLORS[dev.version].indexOf('white'));
    await quick(live, [tap(1), tap(1, '', '', 700)]);
    if (look === 'lockout') await quick(live, [tap(4, '', '', 5200)]); else if (look) await quick(live, [{ k: 'wait', wait: 5000 }]);
  }), 60);
}
function change(id, v, look) {
  want[id] = v;
  const pair = { smoothFloor: 'smoothCeil', stepFloor: 'stepCeil', simpleFloor: 'simpleCeil' };
  for (const f in pair) { const c = pair[f]; if (id === f) want[f] = Math.min(want[f], want[c] - 5); if (id === c) want[c] = Math.max(want[c], want[f] + 5); }
  if (id === 'memLevel') snapMem();
  renderSetup(); preview(look);
}
const lookOf = id => GROUPS().flatMap(g => g[1]).find(i => i.id === id)?.look;

// ---------- The guide ----------
const partCode = p => p.k === 'number' ? `<span class="code"></span>${p.v ? numGlyph(p.v) : ''}` : `<span class="code">${p.n}${p.k === 'hold' ? 'H' : 'C'}</span>${glyph(p.n, p.k === 'hold')}`;
const partText = p => p.k === 'number' ? (p.v ? `when it flickers: ${numWords(p.v)}` : 'when it flickers: hands off, wait until it’s dark') : p.k === 'hold' ? p.say : p.say;
function rows(parts) {                                          // the same press several times in a row becomes one line
  const out = []; for (const p of parts) { const l = out[out.length - 1]; if (l && p.k === 'tap' && l.p.k === 'tap' && l.p.n === p.n && l.p.say === p.say) l.x++; else out.push({ p, x: 1 }); }
  return out;
}
function plain() {
  return [`Emisar D4KC, ${cards.length} steps`, '3C = 3 clicks. 3H = 3 clicks, hold the last one.', ''].concat(cards.flatMap((c, i) => [`${i + 1}. ${c.title}`, ...rows(c.parts).map(({ p, x }) => `   ${p.k === 'number' ? '' : p.n + (p.k === 'hold' ? 'H' : 'C') + (x > 1 ? ` x${x}` : '') + ': '}${partText(p)}`), ...(c.main.eye ? [`   ${c.main.eye}`] : [])])).join('\n');
}
let checkRun = 0;
function openSequence() {
  makePlan(); if (!cards.length) return; go('guide'); const run = ++checkRun;
  $('#guide').innerHTML = `<div class="head"><div><h1>Your sequence</h1><p>${cards.length} step${cards.length > 1 ? 's' : ''}, ${pressCount()} presses, about ${secs(total() * 1.25)} with the light in your hand.</p><p class="okline" id="proof" style="margin-top:10px">Trying it on the virtual light…</p></div></div>
    <div class="row noprint"><button class="go" data-act="playall">Press along with me</button><button class="ghost" data-act="copy">Copy as text</button><button class="ghost" data-act="print">Print</button><button class="ghost" data-act="backsetup">Change something</button></div>
    <ol class="list steps">${cards.map(c => `<li class="stp"><div><h3>${c.title}</h3></div>${rows(c.parts).map(({ p, x }) => `<div class="do">${partCode(p)}${x > 1 ? `<b>${x} times</b>` : ''}<div>${partText(p)}</div></div>`).join('')}${c.main.note || c.main.eye ? `<p class="note">${[c.main.note, c.main.eye].filter(Boolean).join(' ')}</p>` : ''}</li>`).join('')}</ol>
    <p class="dim">A dot is a click, a bar is a hold. Clicks can be any speed as long as there’s no gap longer than a quarter of a second. After a number, don’t touch it until the flicker stops.</p>`;
  inLab(async () => {
    const l = new Light(mods[dev.version]), miss = [...await rehearse(l, made, now, dev.version, fresh, 1), ...(now.ui === 'unsure' ? await rehearse(l, made, now, dev.version, fresh, 0) : [])];
    if (run !== checkRun || !$('#proof')) return;
    $('#proof').innerHTML = miss.length ? `<span style="color:var(--bad)">On the virtual light this didn’t fully work (${miss.map(m => m[0].replace(/_/g, ' ')).join(', ')}). Try a factory reset start, or split it in two.</span>` : `${TICK}<span>Tried on the real firmware just now. Every setting ended up right.</span>`;
  });
}

let at = 0, G = null, auto = false, beep = false, actx;
const LEAD = 2400, PX = .18;
async function startGuide() {
  const l = new Light(mods[dev.version]); await l.power(); await l.run(5200);
  if (!fresh) setup(l, now); await l.run(300);
  for (const c of cards) { c.snap = l.snap(); await play(l, c.score.notes, c.score.length); }
  at = 0; showCard();
}
function showCard() {
  const c = cards[at], s = c.score;
  $('#guide').innerHTML = `<div class="deck"><div class="prog" aria-hidden="true">${cards.map((_, i) => `<i class="${i < at ? 'd' : i === at ? 'c' : ''}"></i>`).join('')}</div>
    <div><p class="dim">Step ${at + 1} of ${cards.length}</p><h2>${c.title}</h2></div>
    <div class="cue" id="cue"><b></b><span></span></div>
    <div class="lane" aria-hidden="true"><div class="hit" id="hit"><i></i></div><div class="run" id="run"></div></div>
    <div class="row"><button class="go" data-act="go"></button><button class="ghost" data-act="again" hidden>Do it again</button><button class="ghost" data-act="list">Back to the list</button></div>
    <div class="tell" id="tell"></div>
    <div class="toggles"><label class="check"><input type="checkbox" id="auto" ${auto ? 'checked' : ''}><span>Hands-free: carry on by itself</span></label><label class="check"><input type="checkbox" id="beep" ${beep ? 'checked' : ''}><span>Beep with each press</span></label></div></div>`;
  $('#run').innerHTML = s.notes.map((n, i) => {
    const p = c.parts[n.part]; let marks = '', tail = '';
    if (n.hold && n.blinks) { for (let k = 1; k <= n.blinks; k++) marks += `<em style="left:${((c.main.id === 'beacon' && n.n === 1 ? 375 + 969 * (k - 1) : 471 + 1453 * (k - 1)) * PX).toFixed(0)}px">blink ${k}</em>`; }
    if (n.hold && n.changes) for (let k = 1; k <= n.changes; k++) marks += `<em style="left:${((375 + 1000 * (k - 1)) * PX).toFixed(0)}px">${p.names ? p.names[k - 1] : k}</em>`;
    if (n.hold && n.ten) marks = `<em style="left:${n.d * PX / 2}px">+10</em>`;
    return `<div class="n${n.hold ? ' hold' : ''}" data-i="${i}" style="left:${n.t * PX}px;width:${Math.max(34, n.d * PX)}px">${marks}</div>`;
  }).join('');
  const first = rows(c.parts).map(({ p, x }) => p.k === 'number' ? (p.v ? numWords(p.v) : 'hands off') : words(p.n, p.k === 'hold') + (x > 1 ? `, ${x} times` : '')).join(' … ');
  setCue('', 'Ready?', cap(first) + '.');
  $('#tell').innerHTML = `${c.main.note ? `<p>${c.main.note}</p>` : ''}${c.main.eye ? `<p>${c.main.eye}</p>` : ''}<p class="dim">Hold your light and press start. When a mark reaches the circle, press, and let go when the mark ends. The light on this page does it with you, so yours should look the same.</p><p class="dim">Fell behind? Finish at your own pace, there’s a pause after each set. Just don’t let go for more than a quarter of a second between clicks, or the light thinks you’re done.</p>`;
  G = { c, phase: 'ready' }; laneAt(-LEAD); goLabel(`Start (space)`);
  later(() => { job = null; hits = []; if (c.snap) live.back(c.snap); });
}
const goLabel = t => { const b = $('[data-act=go]'); if (b) b.textContent = t; };
function setCue(cls, big, small) { const q = $('#cue'); if (!q) return; const k = cls + big + small; if (q._k === k) return; q._k = k; q.className = 'cue ' + cls; q.children[0].textContent = big; q.children[1].textContent = small; }
function laneAt(t) { const r = $('#run'); if (r) r.style.transform = `translateX(calc(${r.parentNode.clientWidth * .22 - 15}px - ${(t * PX).toFixed(1)}px))`; }
function tone(on, hold) { if (!beep || !actx) return; if (!on) { if (tone.g) { tone.g.gain.setTargetAtTime(0, actx.currentTime, .012); tone.g = null; } return; } const o = actx.createOscillator(), g = actx.createGain(); o.frequency.value = hold ? 520 : 780; g.gain.value = .12; o.connect(g).connect(actx.destination); o.start(); o.stop(actx.currentTime + 60); tone.g = g; }
function runCard() {
  const { c } = G, s = c.score; G.phase = 'run'; goLabel('Stop'); $('[data-act=again]').hidden = true;
  if (beep && !actx) actx = new (window.AudioContext || window.webkitAudioContext)();
  let was = -1; const els = $$('#run .n');
  perform(s.notes, s.length, { from: c.snap, lead: LEAD, end: () => { tone(false); finishCard(); }, tick: t => {
    laneAt(t); const i = s.notes.findIndex(n => t < n.t + n.d), n = s.notes[i], down = n && t >= n.t;
    $('#hit')?.classList.toggle('on', !!down); if (down && was !== i) { tone(false); tone(true, n.hold); was = i; } if (!down && was >= 0 && tone.g) tone(false);
    els.forEach((e, j) => e.classList.toggle('gone', i < 0 || j < i));
    cueAt(c, t, n, down);
  } });
}
function cueAt(c, t, n, down) {
  const s = c.score;
  if (t < 0) { const p = c.parts[0]; return setCue('', String(Math.ceil(-t / 800)), p.k === 'number' ? '' : cap(words(p.n, p.k === 'hold')) + '.'); }
  const pi = s.spans.findIndex(x => t < x.next), sp = s.spans[pi], p = c.parts[pi]; if (!p) return;
  if (t < sp.end) {
    const cur = n && n.part === pi ? n : null; if (!cur) return;
    if (cur.ten && t < cur.t - 40) return setCue('free', 'Let go', `then hold ${cur.c} of ${cur.n}`);
    if (cur.hold && t >= cur.t - 40) {
      const h = t - cur.t; if (cur.ten) return setCue('hold', 'Hold', `${cur.c} of ${cur.n}, each hold is 10`);
      const last = cur.blinks ? (c.main.id === 'beacon' && p.n === 1 ? 375 + 969 * (cur.blinks - 1) : 471 + 1453 * (cur.blinks - 1)) : cur.changes ? 375 + 1000 * (cur.changes - 1) : cur.d - 250;
      if (h > last + 160) return setCue('free', 'Let go', cur.changes && p.names ? `it’s ${p.names[cur.changes - 1]}` : '');
      const step = cur.blinks ? Math.floor((h - 471) / 1453) + 1 : 0;
      return setCue('hold', 'Hold', cur.blinks ? `let go right after blink ${cur.blinks}${h > 471 && step ? `, that was ${step}` : ''}` : cur.changes ? (p.names ? `let go on ${p.names[cur.changes - 1]}` : `let go after change ${cur.changes}`) : p.say);
    }
    return setCue('', `Click ${cur.c}`, cur.hold ? 'hold this one' : p.k === 'number' ? `of ${cur.n}` : p.k === 'hold' ? `of ${cur.n}, hold the last one` : `of ${cur.n}`);
  }
  const next = c.parts[pi + 1], left = sp.next - t;
  if (p.k === 'number' && !p.v) return setCue('wait', 'Hands off', 'don’t press until it stops flickering');
  if (next && left < 1000) return setCue('', 'Ready', next.k === 'number' ? (next.v ? numWords(next.v) : 'hands off') : words(next.n, next.k === 'hold'));
  if (next?.k === 'number' && !next.v) return setCue('wait', 'Hands off', 'let it flicker, don’t press');
  setCue('wait', 'Wait', next?.k === 'number' ? 'it starts to flicker, that means it wants a number' : p.k === 'number' ? 'it flickers for 3 seconds, then it’s saved' : p.see || '');
}
function finishCard() {
  if (tab !== 'guide' || !G) return; G.phase = 'done'; const last = at === cards.length - 1, { c } = G, see = c.main.parts[c.main.parts.length - 1].see;
  setCue('free', 'Done', see || 'It’s saved.'); goLabel(last ? 'Finish (space)' : 'Next step (space)'); $('[data-act=again]').hidden = false;
  const live0 = G; if (auto) setTimeout(() => { if (G === live0 && G.phase === 'done' && auto) next(); }, 1800);
}
function next() { if (at < cards.length - 1) { at++; showCard(); if (auto) setTimeout(() => G?.phase === 'ready' && auto && runCard(), 1500); } else finish(); }
function finish() {
  G = null; const p = made.after;
  $('#guide').innerHTML = `<div class="deck"><div class="cue free"><b>All set</b><span>Does your light do what the one on this page does?</span></div><p>If yes, this page can remember it, so next time you only get the presses for what’s different.</p><div class="row"><button class="go" data-act="remember">Yes, remember it</button><button class="ghost" data-act="playall">Run it again</button><button class="ghost" data-act="tofresh">Something’s off, start from a reset</button></div></div>`;
  later(async () => { job = null; live.back(bases.off); setup(live, { ...p, ui: p.ui === 'unsure' ? 'advanced' : p.ui }); await quick(live, [tap(1), tap(1, '', '', 700)]); });
}
