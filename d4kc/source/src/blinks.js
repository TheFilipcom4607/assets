// ---------- Read the blinks ----------
// You say what is blinking, and your taps get compared with every reading it could be. The best match wins, so a missed or extra tap doesn't ruin it.
// Times are from the firmware: 428 ms inside a digit, 1092 from the last blink to the next digit (1392 in the firmware number), 156 less after a zero,
// which is one very quick blink. `rest` comes on top: before a repeat, or for a flicker (the dots) in the firmware number.
const READ = {
  batt: { name: 'Battery', gap: 1092, rest: 2004, wait: 2300, how: 'From off, <b class="code">3C</b>.', list: () => Array.from({ length: 176 }, (_, i) => [String(250 + i), i < 50 || i > 172 ? 3 : 0]) },
  temp: { name: 'Temperature', gap: 1092, rest: 1004, wait: 1700, how: 'In Advanced mode, from off: <b class="code">3C</b>, then <b class="code">2C</b> while it blinks the battery.', list: () => Array.from({ length: 86 }, (_, i) => [String(i), 0]) },
  // only versions that exist: the ones out for this light, then any day after the last one up to today
  fw: { name: 'Firmware', gap: 1392, rest: 1475, wait: 3600, how: 'From off, <b class="code">15C</b>.', once: true, list: () => ['0283', '0284'].flatMap((m, k) => {
    const all = ['2026.09.12.12', '2026.09.12', '2026.10.26', '2026.12.11'].map(d => [`${m}.${d}`, k * 4]);
    for (let t = Date.UTC(2026, 11, 12); t < Date.now(); t += 864e5) all.push([`${m}.${new Date(t).toISOString().slice(0, 10).replace(/-/g, '.')}`, k * 4 + 5]);
    return all;
  }) },
};
const MISS = 4.5, EXTRA = 3.5;                                  // what a missed blink and an extra tap cost
function rhythm(taps) {                                         // how fast this light blinks, and how late this person is on a digit's first blink
  const runs = []; taps.forEach((t, i) => { if (i && t - taps[i - 1] < 680) runs.at(-1).push(t); else runs.push([t]); });
  const long = runs.filter(r => r.length > 3), mean = a => a.reduce((x, y) => x + y) / a.length;
  let sxx = 1e6, sxy = 1e6, late = 180;                         // starts from normal values, worth a few taps
  for (const r of long.map(r => r.slice(1))) { const mid = (r.length - 1) / 2, avg = mean(r); r.forEach((t, i) => { sxx += ((i - mid) * 428) ** 2; sxy += (i - mid) * 428 * (t - avg); }); }
  const pace = clamp(sxy / sxx, .92, 1.1);
  for (const r of long) late += clamp(r[0] - mean(r.slice(1)) + r.length / 2 * 428 * pace, 0, 420);
  return { pace, late: late / (long.length + 1) };
}
function match(taps, b, starts, { pace, late }) {               // the cheapest way to pair taps with blinks
  const n = taps.length, K = b.at.length, at = i => i * K, D = new Float64Array(n * K).fill(1e9), from = new Int32Array(n * K).fill(-1);
  const v = k => b.first[k] ? 11000 : 5000, when = k => b.at[k] * pace + (b.first[k] ? late : 0), missed = k => b.zero[k] ? 1.5 : MISS, joined = k => k ? b.first[k] ? 1.5 : 3 : 0;
  for (let i = 0; i < n; i++) for (let k = 0; k < K && k < i + 21; k++) {
    let c = b.digit[k] < starts ? i * EXTRA + joined(k) : 1e9, f = -1;
    for (let j = k - 1, skip = 0; j >= 0 && j > k - 5; skip += missed(j--)) for (let h = i - 1; h >= 0 && h > i - 4; h--) {
      const p = D[at(h) + j] + skip; if (p >= c) continue;
      const o = taps[i] - taps[h] - when(k) + when(j), x = p + (i - h - 1) * EXTRA + o * o / 2 / (v(k) + v(j)); if (x < c) { c = x; f = at(h) + j; }
    }
    D[at(i) + k] = c; from[at(i) + k] = f;
  }
  const open = k => { let c = 0; while (++k < K && b.digit[k] === b.digit[k - 1]) c += MISS; return c; };   // the last digit wasn't finished
  let best = 1e9, end = 0; for (let i = Math.max(0, n - 3); i < n; i++) for (let k = 0; k < K; k++) { const c = D[at(i) + k] + (n - 1 - i) * EXTRA + open(k); if (c < best) { best = c; end = at(i) + k; } }
  // then score that pairing as a whole, with one shift and one pace for everything
  const pairs = []; for (let s = end; s >= 0; s = from[s]) pairs.unshift([Math.floor(s / K), s % K]);
  const start = pairs[0][1], last = pairs.at(-1)[1]; let cost = (n - pairs.length) * EXTRA + open(last) + joined(start), sw = 0, sx = 0, sy = 0, sxx = 0, sxy = 0, next = start;
  for (const [i, k] of pairs) {
    while (next < k) cost += missed(next++); next++;
    const w = 1 / v(k), x = b.at[k], y = taps[i] - when(k); sw += w; sx += w * x; sy += w * y; sxx += w * x * x; sxy += w * x * y;
  }
  const more = (sxy - sx * sy / sw) / (sxx - sx * sx / sw + 2500), shift = (sy - more * sx) / sw; cost += more * more * 1250;
  for (const [i, k] of pairs) cost += Math.min(EXTRA + MISS, (taps[i] - when(k) - shift - more * b.at[k]) ** 2 / 2 / v(k));
  return { cost, start, last };
}
function blinkTimes(text, { gap, rest, once }) {                // when it blinks, which digit that is, if it's the digit's first blink, and if it's a zero
  const at = [], digit = [], first = [], zero = []; let t = 0, n = 0;
  do {
    for (const c of text) {
      if (c === '.') { t += rest; continue; }
      for (let i = 0; i < (+c || 1); i++) { at.push(t + i * 428); digit.push(n); first.push(!i); zero.push(c === '0'); }
      t += ((+c || 1) - 1) * 428 + gap - (c === '0' ? 156 : 0); n++;
    }
    t += rest;
  } while (!once && t < 40000);
  return { at, digit, first, zero, size: text.replace(/\./g, '').length };
}
const readings = {};
function readTaps(taps, kind) {                                 // -> the best text, how many whole rounds, if it fits, and the rival: what else it could be
  const r = READ[kind], t = taps.filter(x => r.once || x > taps.at(-1) - 27000).map((x, _, a) => x - a[0]), feel = rhythm(t);
  const found = (readings[kind] ||= r.list().map(([text, odds]) => ({ text, odds, b: blinkTimes(text, r) }))).map(({ text, odds, b }) => {
    const m = match(t, b, r.once ? 3 : b.size, feel), first = r.once ? 0 : b.digit[m.start] + (b.first[m.start] ? 0 : 1), seen = b.digit[m.last] - first + 1;
    return { text, rounds: Math.floor(seen / b.size), cost: m.cost + odds + Math.min(12, 3 * Math.max(0, b.size - seen)) };
  }).sort((a, b) => a.cost - b.cost);
  const top = found[0], rival = found.find(f => kind === 'batt' ? f.text.slice(0, 2) !== top.text.slice(0, 2) : f !== top);   // 0.01 V doesn't matter
  return { text: top.text, rounds: top.rounds, fits: top.cost < 4 + t.length * 1.1, rival: rival.cost - top.cost < 3.5 ? rival.text : '' };
}

let kind = 'batt', taps = [], blinked = [], reading = null, quietTimer;
const num = g => g.map(d => d.v).join('');
function openBlinks(b) {
  kind = b.dataset.kind;
  $('#blinkBox').innerHTML = `<form method="dialog"><h2>What’s blinking?</h2>
    <div class="kinds">${kindButtons('blinkskind')}</div>
    <p class="dim" id="blinkHow"></p>
    <button type="button" class="tap" id="tap"><b>${phone.matches ? 'Tap here' : 'Press space'}</b><span>once per blink, ignore the flickers</span></button>
    <div id="blinkOut" aria-live="polite"></div>
    <div class="row"><button class="go">Done</button><button type="button" class="ghost" data-act="blinksclear">Start over</button></div></form>`;
  clearBlinks(); if (!$('#blinkBox').open) $('#blinkBox').showModal(); $('#tap').focus();
}
const kindButtons = act => Object.entries(READ).map(([k, r]) => `<button type="button" class="opt" data-act="${act}" data-kind="${k}">${r.name}</button>`).join('');
function clearBlinks() { clearTimeout(quietTimer); taps = []; blinked = []; reading = null; showBlinks(); }
function setKind(k) { kind = k; if (taps.length) readBlinks(); else showBlinks(); $('#tap').focus(); }
function blinkTap(e) {
  if (e.timeStamp - taps.at(-1) > 6000) clearBlinks();
  taps.push(e.timeStamp); showBlinks(true);
  const pad = $('#tap'); pad.classList.add('lit'); setTimeout(() => pad.classList.remove('lit'), 110);
  clearTimeout(quietTimer); quietTimer = setTimeout(readBlinks, READ[kind].wait);
}
function readBlinks() {
  clearTimeout(quietTimer); reading = readTaps(taps, kind);
  blinked = reading.fits && reading.rounds ? reading.text.split('.').map(g => [...g].map(v => ({ v: +v }))) : []; showBlinks();
}
function tapped() {                                             // the taps of this round, digit by digit
  const { wait, once } = READ[kind]; let out = [];
  taps.forEach((t, i) => { const gap = t - taps[i - 1]; if (gap < 680) out[out.length - 1]++; else out = gap > wait && !once ? [1] : [...out, 1]; }); return out.join(' ');
}
function showBlinks(tapping) {
  $$('.opt', $('#blinkBox')).forEach(b => b.setAttribute('aria-pressed', b.dataset.kind === kind)); $('#blinkHow').innerHTML = `${READ[kind].how} Then tap along.`;
  $('#blinkOut').innerHTML = `${tapping ? `<p class="dim">Counting… ${tapped()}</p>` : ''}${blinked.length ? `<div class="digits">${blinked.map((g, a) => `<span>${g.map((d, i) => `<span class="dg"><button type="button" data-cell="${a},${i}" data-d="1" aria-label="More">+</button><output>${d.v}</output><button type="button" data-cell="${a},${i}" data-d="-1" aria-label="Less">−</button></span>`).join('')}</span>`).join('')}</div>` : ''}${blinked.length || reading && !tapping ? `<div class="res">${blinkResult()}</div>` : ''}`;
}
function blinkResult() {
  const { fits, rival, rounds } = reading, fw = kind === 'fw';
  if (!blinked.length) return `<span>${fits ? `That’s not all of it yet. ${fw ? 'Keep going, or start over with 15 clicks.' : 'Keep going if it repeats, or get it blinking again.'}` : `That doesn’t look like ${{ batt: 'a battery voltage', temp: 'a temperature', fw: 'a firmware version' }[kind]}. Check that you picked the right one, then start over.`}</span>`;
  const other = rival && `<p class="askline">Not sure, it could also be ${fw ? rival.replace('.', ', ').replace(/\.(\d\d)\.(\d\d)/, '-$1-$2').replace('.', ' +') : kind === 'temp' ? `${rival} °C` : `${(rival / 100).toFixed(2)} V`}. ${fw ? 'Go again' : 'Tap another round'} to check.</p>`;
  if (fw) return other + readFirmware();
  const v = +num(blinked[0]);
  return other + (kind === 'batt' ? readVolts(v / 100) : `<span><b>${v} °C</b>, how hot the light is</span>`) + (rival ? '' : `<span class="dim">${rounds > 1 ? `Fits ${rounds} rounds in a row.` : 'If it repeats, keep tapping to double-check.'}</span>`);
}
function readVolts(v) {
  const k = [...VOLTS].reverse().find(x => v >= +x[0] - .0001);
  if (v > 4.25 || v < 2.5) return `<span><b>${v.toFixed(2)} V</b> can’t be right</span>`;
  return `<span class="volt"><i style="background:${k ? LED[k[1]] : '#444'}"></i><span><b>${v.toFixed(2)} V</b>, ${k ? k[2] : 'empty'}<br><span class="dim">${k ? `the glow would be ${k[1]}` : 'charge it now'}</span></span></span>`;
}
function readFirmware() {
  const [model, y, m, d, plus] = blinked.map(num), day = `${y}-${m}-${d}`, when = new Date(`${day}T12:00`), fix = 'Fix a digit with + and −, or start over.';
  if (model !== '0283' && model !== '0284') return `<span><b>Model ${model}</b> isn’t a D4KC. ${fix}</span>`;
  if (isNaN(when) || day < '2026-09-12') return `<span><b>Model ${model}</b>, but that date can’t be right. ${fix}</span>`;
  const first = day === '2026-09-12' && !plus, set = day < '2026-12-11' ? 'shipped' : 'latest';
  return `<span><b>${when.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}${plus ? ` +${plus}` : ''}</b>, model ${model}${model === '0284' ? ', the 32 W version' : ''}</span>
    <span class="dim">${first ? 'The very first release for this light. It has no breathing glows, so the glow presses on this page won’t match it.' : day === '2026-12-11' ? 'That’s the newest one this page knows.' : set === 'latest' ? 'Newer than this page knows. December is the closest.' : 'There’s a newer one, from 11 December 2026.'}</span>
    ${first ? '' : dev.version === set ? `<span class="okline">${TICK}<span>This page is set to it.</span></span>` : `<button type="button" class="ghost" data-dev="version" data-v="${set}">Set this page to it</button>`}`;
}
