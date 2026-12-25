// Turns a wanted setup into button presses. Everything on the page (the guide, the demo,
// the cheat card and the self-check) reads the same list of steps made here.

const PATTERNS = ['off', 'low', 'high', 'breathing', 'fast breathing', 'heavy breathing', 'blinking', 'double blink', 'single blink'];
const COLORS = {
  latest: ['black', 'red', 'yellow', 'green', 'cyan', 'blue', 'purple', 'white', 'disco', 'rainbow', 'voltage', 'voltage again'],
  shipped: ['red', 'yellow', 'green', 'cyan', 'blue', 'purple', 'white', 'disco', 'rainbow', 'voltage', 'voltage again'],
};
const CHANNELS = ['main light', 'any colour', 'red', 'yellow', 'green', 'cyan', 'blue', 'purple', 'white'];
const STROBES = ['party strobe', 'tactical strobe', 'police strobe', 'lightning', 'candle', 'bike flasher'];

const FACTORY = {
  ui: 'simple', style: 0,
  smoothFloor: 4, smoothCeil: 130, smoothSpeed: 1, stepFloor: 10, stepCeil: 130, steps: 7,
  turbo: 1, moonStay: 0, fade: 1, memory: 'auto', memLevel: 50, memMinutes: 10,
  channels: [0],
  pattern: 'breathing', color: 'rainbow', auxLow: 2, auxHigh: 8, lockPattern: 'fast breathing', lockColor: 'voltage',
  glow: 4, auxOn: 1, auxFrom: 0, auxBright: 25, blinkWith: 0,
  autolock: 0, heat: 50, room: null, voltFix: 0,
  tac1: 120, tac2: 30, tac3: 152, beacon: 2, strobe: 4,
  simpleFloor: 10, simpleCeil: 110, simpleSteps: 5, simpleTurbo: 0,
};

// The light gives up on a gap over 281 ms and calls 375 ms a hold, so slow clicks need long presses, not long gaps.
const T = { down: 230, up: 160, settle: 1500, tick: 15.625 };
const HOLD = 375;                                              // a press this long counts as a hold
const menuHold = k => HOLD + 96 + 1453 * (k - 1) + 620;         // let go a bit after blink k
const changeHold = n => HOLD + 1000 * (n - 1) + 480;            // let go between two changes
const beaconHold = n => HOLD + 969 * (n - 1) + 480;

// building blocks
const tap = (n, say, see, wait = T.settle) => ({ k: 'tap', n, say, see, wait });
const tapHold = (n, ms, say, see, x = {}) => ({ k: 'hold', n, ms, say, see, wait: T.settle, ...x });
const number = (v, say) => ({ k: 'number', v, say, wait: 3900 });
const menu = (n, item, v, what) => [
  tapHold(n, menuHold(item), `hold through ${item} blink${item > 1 ? 's' : ''}, then let go`, 'It glows dim and blinks while you hold.', { blinks: item }),
  number(v, what),
];

// presses for one number: a hold is ten, a click is one
const digits = v => ({ holds: Math.floor(v / 10), clicks: v % 10 });

// press times for a list of parts, in milliseconds from the start
function score(parts) {
  const notes = [], spans = [];
  let t = 0;
  const press = (d, gap, x) => { notes.push({ t, d, ...x }); t += d + gap; };
  parts.forEach((p, i) => {
    const start = t;
    if (p.k === 'tap') for (let c = 1; c <= p.n; c++) press(T.down, T.up, { part: i, c, n: p.n });
    if (p.k === 'hold') {
      for (let c = 1; c < p.n; c++) press(T.down, T.up, { part: i, c, n: p.n });
      press(p.ms, 0, { part: i, c: p.n, n: p.n, hold: true, blinks: p.blinks, changes: p.changes });
    }
    if (p.k === 'number') {
      const { holds, clicks } = digits(p.v);
      for (let c = 1; c <= holds; c++) press(750, 550, { part: i, c, n: holds, hold: true, ten: true });
      for (let c = 1; c <= clicks; c++) press(T.down, 370, { part: i, c, n: clicks });
    }
    const end = t;
    t += p.wait;
    spans.push({ start, end, next: t });
  });
  return { notes, spans, length: t };
}

// Smooth climb from off: how long to hold to reach a level. (Checked against the firmware.)
const climb = (level, floor, speed) => 2 * HOLD + 30 + Math.max(0, level - floor) * T.tick * speed;
const stepLevels = (floor, ceil, n) => n < 2 ? [floor] : Array.from({ length: n }, (_, i) => Math.round(floor + i * (ceil - floor) / (n - 1)));

function plan(want, before, version, fresh) {
  const now = { ...(fresh ? FACTORY : before) };
  now.channels = [...now.channels];
  const colors = COLORS[version], steps = [];
  let at = 'off';
  const add = (id, title, from, parts, x = {}) => { steps.push({ id, title, from, parts: parts.flat(), ...x }); at = x.to || from; };
  const diff = id => JSON.stringify(want[id]) !== JSON.stringify(now[id]);
  const done = id => { now[id] = want[id]; };
  const goOff = () => { if (at !== 'off') add('off', at === 'lockout' ? 'Unlock' : at === 'tactical' ? 'Leave tactical mode' : 'Turn it off', at, [at === 'lockout' ? tap(3, 'unlock', 'It blinks once and goes off.') : at === 'tactical' ? tap(6, 'leave', 'It blinks once and goes off.') : tap(1, 'off', 'It goes dark.')], { to: 'off', move: true }); };

  if (fresh) add('reset', 'Back to factory settings', 'off', [tapHold(13, 4600, 'keep holding for about 4 seconds', 'It flickers faster and brighter, then stops. Keep holding until it does.', { wait: 3200 })],
    { note: 'Do this with the light at room temperature. A reset makes it assume it is 21 °C right now.' });

  // looks that work in both Simple and Advanced
  const look = (from, pid, cid, name) => {
    if (diff(pid)) {
      const n = (PATTERNS.indexOf(want[pid]) - PATTERNS.indexOf(now[pid]) + PATTERNS.length) % PATTERNS.length;
      add(pid, `${name}: ${want[pid]}`, from, Array.from({ length: n }, (_, i) => tap(7, 'next pattern', i === n - 1 ? `It should now be ${want[pid]}.` : `Now ${PATTERNS[(PATTERNS.indexOf(now[pid]) + i + 1) % PATTERNS.length]}. Keep going.`, 1100)), { eye: `Stop when it’s ${want[pid]}, even if the count is off.` });
      done(pid);
    }
    if (diff(cid) && want[pid] !== 'off') {
      const n = (colors.indexOf(want[cid]) - colors.indexOf(now[cid]) + colors.length) % colors.length;
      add(cid, `${name}: ${want[cid]}`, from, [tapHold(7, changeHold(n), `hold through ${n} colour${n > 1 ? 's' : ''}, let go on ${want[cid]}`, `The colour changes once a second. Let go on ${want[cid]}.`, { changes: n, names: Array.from({ length: n }, (_, i) => colors[(colors.indexOf(now[cid]) + i + 1) % colors.length]) })], { eye: `Let go when you see ${want[cid]}, even if the count is off.` });
      done(cid);
    }
  };
  look('off', 'pattern', 'color', 'Glow when off');
  if (diff('lockPattern') || (diff('lockColor') && want.lockPattern !== 'off')) {
    add('lock', 'Lock it', 'off', [tap(4, 'lock', 'It blinks once. Now it’s locked.')], { to: 'lockout', move: true });
    look('lockout', 'lockPattern', 'lockColor', 'Glow when locked');
    goOff();
  }

  // everything below needs the Advanced interface
  const simpleMenu = ['simpleFloor', 'simpleCeil', 'simpleSteps', 'simpleTurbo'], ramp = [['smoothFloor', 'smoothCeil', 'smoothSpeed'], ['stepFloor', 'stepCeil', 'steps']];
  const memory = diff('memory') || (want.memory !== 'auto' && (diff('memLevel') || (want.memory === 'timer' && diff('memMinutes'))));
  const on = diff('style') || ramp.flat().some(diff) || memory || ['turbo', 'moonStay', 'fade', 'channels'].some(diff);
  const batt = ['voltFix', 'glow', 'auxFrom', 'auxBright', 'auxOn', 'blinkWith'].some(diff);
  const temp = want.room != null || diff('heat');
  const tac = ['tac1', 'tac2', 'tac3'].some(diff);
  const auxRows = ['auxLow', 'auxHigh'].some(diff);
  const advanced = simpleMenu.some(diff) || on || batt || temp || tac || auxRows || diff('beacon') || diff('autolock') || diff('strobe');
  const endUi = want.ui;
  // 10H is harmless if the light was in Advanced all along, as long as nothing is pressed for 4 seconds after
  if (now.ui !== 'advanced' && (advanced || endUi === 'advanced')) {
    const sure = now.ui === 'simple';
    add('ui', 'Open the Advanced interface', 'off', [tapHold(10, 1100, 'hold for a second, then let go', sure ? 'It blinks once.' : 'One blink, or a flicker if it was already open. Don’t touch it until it’s dark.', { wait: sure ? 1200 : 4600 })]);
    now.ui = 'advanced';
  }

  const invert = v => 151 - v, L = v => `level ${v}`;
  if (diff('simpleFloor')) { add('simpleFloor', `Simple mode, lowest: ${L(want.simpleFloor)}`, 'off', menu(10, 1, want.simpleFloor)); done('simpleFloor'); }
  if (diff('simpleCeil')) { add('simpleCeil', `Simple mode, highest: ${L(want.simpleCeil)}`, 'off', menu(10, 2, invert(want.simpleCeil))); done('simpleCeil'); }
  if (diff('simpleSteps')) { add('simpleSteps', `Simple mode: ${want.simpleSteps} brightness steps`, 'off', menu(10, 3, want.simpleSteps)); done('simpleSteps'); }
  if (diff('simpleTurbo')) { add('simpleTurbo', `Simple mode, double click: ${['highest step', 'full turbo', 'highest step, or turbo from there'][want.simpleTurbo]}`, 'off', menu(10, 4, want.simpleTurbo)); done('simpleTurbo'); }

  // brightness of the coloured LEDs when off. The light has one setting for dim looks and one for bright looks,
  // and changes the one the current pattern uses.
  if (auxRows) {
    const dimLook = p => p === 'off' || p === 'low';
    const row = (id, name) => { const n = (want[id] - now[id] + 15) % 15; add(id, `${name}: ${want[id] + 1} of 15`, 'off', [tapHold(8, changeHold(n), `hold through ${n} change${n > 1 ? 's' : ''}, then let go`, 'It shows white and changes brightness once a second.', { changes: n })], { eye: 'Let go when you like the brightness.' }); done(id); };
    const first = dimLook(want.pattern) ? 'auxLow' : 'auxHigh', names = { auxLow: 'Dim glow brightness', auxHigh: 'Bright glow brightness' };
    if (diff(first)) row(first, names[first]);
    const second = first === 'auxLow' ? 'auxHigh' : 'auxLow';
    if (diff(second)) {
      const target = second === 'auxLow' ? 1 : 2, here = PATTERNS.indexOf(want.pattern), go = (target - here + 9) % 9;
      const spin = (n, title, move) => add('spin', title, 'off', Array.from({ length: n }, () => tap(7, 'next pattern', '', 1100)), { move });
      spin(go, `Switch to ${PATTERNS[target]} for a moment`, true);
      row(second, names[second]);
      spin((here - target + 9) % 9, `Back to ${want.pattern}`, true);
    }
  }

  if (on) {
    const turnOn = () => { if (at !== 'on') add('on', 'Turn it on', 'off', [tap(1, 'on', 'It lights up.')], { to: 'on', move: true }); };
    const flip = () => { turnOn(); now.style ^= 1; add('style', now.style ? 'Switch to steps' : 'Switch to smooth', 'on', [tap(6, 'switch', 'It blinks or jumps a little.')], { move: now.style !== want.style }); };
    const tune = s => {
      const [f, c, n] = ramp[s], name = s ? 'Steps' : 'Smooth';
      if (diff(f)) { turnOn(); add(f, `${name}, lowest: ${L(want[f])}`, 'on', menu(7, 1, want[f])); done(f); }
      if (diff(c)) { turnOn(); add(c, `${name}, highest: ${L(want[c])}`, 'on', menu(7, 2, invert(want[c]))); done(c); }
      if (diff(n)) { turnOn(); add(n, s ? `${want[n]} steps` : `Ramp speed: ${['', 'normal', 'half', 'a third', 'a quarter'][want[n]]}`, 'on', menu(7, 3, want[n])); done(n); }
    };
    tune(now.style);
    if (ramp[now.style ^ 1].some(diff)) { flip(); tune(now.style); }
    if (now.style !== want.style) flip();

    if (memory) {
      if (want.memory === 'auto') { turnOn(); add('memory', 'Remember the last brightness', 'on', menu(10, 1, 0)); }
      else {
        if (now.memory === 'auto' || diff('memLevel')) {
          goOff();
          const floor = want.style ? want.stepFloor : want.smoothFloor, s = want.style;
          const levels = stepLevels(want.stepFloor, want.stepCeil, want.steps);
          const i = s ? levels.reduce((a, v, j) => Math.abs(v - want.memLevel) < Math.abs(levels[a] - want.memLevel) ? j : a, 0) : 0;
          const up = s ? (i ? HOLD * (i + 1) + 190 : 500) : climb(want.memLevel, floor, want.smoothSpeed);
          const say = s ? `hold, let go on step ${i + 1}` : 'hold until it’s as bright as you want', see = s ? `It climbs one step at a time. Step ${i + 1} is the one you want.` : 'It starts low and climbs.';
          const parts = now.moonStay
            ? [tapHold(1, 520, 'hold until it lights, let go', 'It stays at the lowest level.', { wait: 1500 }), ...(up > 800 ? [tapHold(1, s ? HOLD * i + 190 : HOLD + 20 + Math.max(0, want.memLevel - floor) * T.tick * want.smoothSpeed, say, see, { wait: 1300 })] : [])]
            : [tapHold(1, up, say, see, { wait: 1300 })];
          add('memLevel', `Starting brightness: level ${s ? levels[i] : want.memLevel}`, 'off', [...parts, tap(10, 'save it', 'It blinks. That brightness is saved.', 1200)], { to: 'on', eye: 'Not quite right? Hold again to adjust, then do the 10 clicks.', level: s ? levels[i] : want.memLevel });
        }
        const minutes = want.memory === 'always' ? 0 : want.memMinutes, had = now.memory === 'timer' ? now.memMinutes : 0;
        if (minutes !== had) { turnOn(); add('memMinutes', minutes ? `Go back to it after ${minutes} min off` : 'Always start at that brightness', 'on', menu(10, 2, minutes)); }
      }
      now.memory = want.memory; now.memLevel = want.memLevel; if (want.memory === 'timer') now.memMinutes = want.memMinutes;
    }
    const extra = (id, item, title) => { if (diff(id)) { turnOn(); add(id, title, 'on', menu(10, item, want[id])); done(id); } };
    extra('moonStay', 3, want.moonStay ? 'Hold from off: stay at the lowest' : 'Hold from off: keep climbing');
    extra('turbo', 4, `Double click when on: ${['highest level only', 'full turbo', 'highest level, or turbo from there'][want.turbo]}`);
    extra('fade', 5, want.fade ? 'Fade between brightnesses' : 'Jump straight between brightnesses');

    if (diff('channels')) {
      turnOn();
      const has = new Set(now.channels), need = new Set(want.channels);
      const set = (i, v) => { add('channels', `${v ? 'Add' : 'Remove'} ${CHANNELS[i]}`, 'on', menu(9, i + 1, v), { channel: i }); if (v) has.add(i); else { has.delete(i); if (i < 8) has.delete(8); } };
      // Firmware quirk: removing any of items 1-8 also removes white (item 9), and white can't be removed on its own.
      for (const i of [...has].sort((a, b) => a - b)) if (i < 8 && !need.has(i)) set(i, 0);
      if (has.has(8) && !need.has(8)) set([1, 2, 3, 4, 5, 6, 7].find(i => !has.has(i)) ?? 1, 0);
      for (const i of [...need].sort((a, b) => a - b)) if (!has.has(i)) set(i, 1);
      done('channels');
    }
    goOff();
  }

  if (diff('autolock')) {
    add('lock', 'Lock it', 'off', [tap(4, 'lock', 'It blinks once. Now it’s locked.')], { to: 'lockout', move: true });
    add('autolock', want.autolock ? `Lock itself after ${want.autolock} min` : 'Never lock itself', 'lockout', menu(10, 1, want.autolock)); done('autolock');
    goOff();
  }

  if (batt || temp || diff('beacon')) {
    add('batt', 'Open the battery check', 'off', [tap(3, 'battery check', 'It blinks the voltage. You don’t have to wait for it.')], { to: 'batt', move: true });
    const v = (id, item, value, title) => { if (diff(id)) { add(id, title, 'batt', menu(7, item, value)); done(id); } };
    v('voltFix', 1, 20 + want.voltFix, want.voltFix ? `Battery reading ${want.voltFix > 0 ? '+' : '−'}${(Math.abs(want.voltFix) / 100).toFixed(2)} V` : 'Battery reading: no correction');
    v('glow', 2, want.glow, want.glow ? `Battery colour for ${want.glow} s after switching off` : 'No battery colour after switching off');
    v('auxFrom', 3, want.auxFrom + 1, want.auxFrom < 0 ? 'Dim side glow: never' : `Dim side glow from level ${want.auxFrom}`);
    v('auxBright', 4, want.auxBright + 1, want.auxBright < 0 ? 'Bright side glow: never' : `Bright side glow from level ${want.auxBright}`);
    v('auxOn', 5, want.auxOn, `While the light is on: ${['no glow', 'button glow', 'front glow', 'button and front glow'][want.auxOn]}`);
    if (diff('blinkWith')) { const n = (want.blinkWith - now.blinkWith + 9) % 9; add('blinkWith', `Blink numbers with ${CHANNELS[want.blinkWith]}`, 'batt', Array.from({ length: n }, () => tap(3, 'next LED', 'The blinks change colour.', 1100)), { eye: 'Stop when the blinks have the colour you want.' }); done('blinkWith'); }
    if (temp || diff('beacon')) {
      add('temp', 'On to the temperature check', 'batt', [tap(2, 'next', 'It blinks the temperature.')], { to: 'temp', move: true });
      if (want.room != null) { add('room', `Tell it: it’s ${want.room} °C now`, 'temp', menu(7, 1, want.room), { note: 'The light has to be at that temperature. Let it sit for an hour first.' }); }
      if (diff('heat')) { add('heat', `Heat limit ${want.heat} °C`, 'temp', menu(7, 2, want.heat - 29)); done('heat'); }
      if (diff('beacon')) {
        add('beaconGo', 'On to the beacon', 'temp', [tap(2, 'next', 'A flash every couple of seconds.', 1600)], { to: 'beacon', move: true });
        add('beacon', `Beacon every ${want.beacon} s`, 'beacon', [tapHold(1, beaconHold(want.beacon), `hold through ${want.beacon} blink${want.beacon > 1 ? 's' : ''}, then let go`, 'It blinks once a second while you hold.', { blinks: want.beacon, wait: 1500 })]); done('beacon');
      }
    }
    goOff();
  }

  if (tac) {
    add('tacGo', 'Open tactical mode', 'off', [tap(6, 'tactical', 'It blinks once and looks locked.')], { to: 'tactical', move: true });
    [1, 2, 3].forEach(i => { const id = 'tac' + i, v = want[id]; if (diff(id)) { add(id, `${['One', 'Two', 'Three'][i - 1]}-press hold: ${v > 150 ? STROBES[v - 151] : L(v)}`, 'tactical', menu(7, i, v)); done(id); } });
    goOff();
  }
  if (diff('strobe')) {
    const n = (want.strobe - now.strobe + 6) % 6, back = n > 3;
    add('strobeGo', 'Open the strobes', 'off', [tapHold(3, 700, 'hold until it starts', `It starts with ${STROBES[now.strobe]}.`)], { to: 'strobe', move: true });
    add('strobe', `Strobe on 3H: ${STROBES[want.strobe]}`, 'strobe', Array.from({ length: back ? 6 - n : n }, () => tap(back ? 4 : 2, back ? 'previous' : 'next', '', 1100)), { eye: `Stop at ${STROBES[want.strobe]}.` }); done('strobe');
    goOff();
  }
  if (endUi === 'simple' && now.ui !== 'simple') { add('ui', 'Leave it in Simple mode', 'off', [tap(10, 'simple mode', 'It blinks once.')]); now.ui = 'simple'; }
  now.room = null;

  steps.forEach(s => { s.score = score(s.parts); });
  return { steps, after: now };
}

// the same setup, as the firmware stores it
function toConfig(p, version) {
  const never = v => v < 0 ? 255 : v, look = (a, b) => PATTERNS.indexOf(a) << 4 | COLORS[version].indexOf(b);
  return {
    ramp_style: p.style, ramp_2c_style: p.turbo, ramp_floors: [p.smoothFloor, p.stepFloor, p.simpleFloor], ramp_ceils: [p.smoothCeil, p.stepCeil, p.simpleCeil],
    ramp_stepss: [p.smoothSpeed, p.steps, p.simpleSteps], simple_ui_active: +(p.ui === 'simple'), ramp_2c_style_simple: p.simpleTurbo, dont_ramp_after_moon: p.moonStay,
    manual_memory: p.memory === 'auto' ? 0 : p.memLevel, manual_memory_timer: p.memory === 'timer' ? p.memMinutes : 0,
    channel_modes_enabled: p.channels.reduce((a, i) => a | 1 << i, 0), blink_channel: p.blinkWith, smooth_steps_style: p.fade, strobe_type: p.strobe, beacon_seconds: p.beacon,
    voltage_correction: 20 + p.voltFix, therm_ceil: p.heat, aux_low_ramp_level: never(p.auxFrom), aux_high_ramp_level: never(p.auxBright),
    auxrgb_off_mode: look(p.pattern, p.color), auxrgb_lockout_mode: look(p.lockPattern, p.lockColor), post_off_voltage: p.glow, aux_while_on: p.auxOn,
    aw2016_level_lo: p.auxLow, aw2016_level_hi: p.auxHigh, autolock_time: p.autolock, tactical_levels: [p.tac1, p.tac2, p.tac3],
  };
}

// Perform a plan on a virtual light and list anything that didn't land.
async function rehearse(light, made, before, version, fresh, reallyAdvanced) {
  await light.power(); await light.run(5200);
  if (!fresh) for (const [k, v] of Object.entries(toConfig(before, version))) light.poke(k, v);
  if (!fresh && before.ui === 'unsure') light.poke('simple_ui_active', reallyAdvanced ? 0 : 1);
  await light.run(200);
  for (const s of made.steps) {
    let t = 0;
    for (const n of s.score.notes) {
      while (t < n.t) { const d = Math.min(15, n.t - t); await light.run(d); t += d; }
      light.button(true); const end = n.t + n.d;
      while (t < end) { const d = Math.min(15, end - t); await light.run(d); t += d; }
      light.button(false);
    }
    while (t < s.score.length) { const d = Math.min(15, s.score.length - t); await light.run(d); t += d; }
    if (s.parts.length) s.ended = light.state;
  }
  const have = light.cfg, wanted = toConfig(made.after, version), bad = [];
  for (const k in wanted) {
    if (k === 'simple_ui_active' && made.after.ui === 'unsure') continue;
    if (k === 'manual_memory' && wanted[k] && have[k]) { if (Math.abs(have[k] - wanted[k]) > 12) bad.push([k, wanted[k], have[k]]); continue; }
    if (k === 'manual_memory_timer' && !wanted.manual_memory) continue;
    if (JSON.stringify(have[k]) !== JSON.stringify(wanted[k])) bad.push([k, wanted[k], have[k]]);
  }
  return bad;
}
