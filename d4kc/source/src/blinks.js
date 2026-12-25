// ---------- Read the blinks ----------
// Inside a digit it blinks every 428 ms. The next digit starts 1092 ms after the last blink (1392 in the firmware number),
// 156 ms sooner after a zero, which is one very quick blink. A flicker or a repeat makes a longer pause.
const KNOWN = ['2026091212', '20260912', '20261026', '20261211'];   // firmware for this light, as it blinks it
function decode(taps) {                                         // -> groups of { v: digit, ask: could be 0 or 1 }
  const all = [];
  taps.forEach((t, i) => { const gap = i ? t - taps[i - 1] : Infinity; if (gap < 680) all.at(-1).n++; else all.push({ n: 1, t, gap }); });
  const split = far => all.reduce((a, d) => { if (d.gap > far) a.push([]); a.at(-1).push(d); return a; }, []), count = g => g.map(d => d.n).join('');
  const fw = /^128[34]/.test(count(all)) || split(1700).some(g => g.length > 3), pause = fw ? 1392 : 1092, groups = split(fw ? 2200 : 1700);
  // first tap to first tap, so it doesn't matter how late somebody is. The longer digits show how fast this light's clock runs.
  all.forEach((d, i) => { if (all[i + 1]) d.took = all[i + 1].t - d.t; });
  const sure = groups.flatMap(g => g.slice(0, -1)).filter(d => d.n > 1), sum = f => sure.reduce((a, d) => a + f(d), 0);
  const pace = sure.length ? clamp(sum(d => d.took) / sum(d => (d.n - 1) * 428 + pause), .93, 1.07) : 1;
  const out = groups.map(g => g.map((d, i) => {
    if (d.n > 1) return { v: Math.min(d.n, 9) };
    const seen = (fw ? [g] : groups.filter(x => count(x) === count(g))).map(x => x[i].took).filter(Boolean), more = i < g.length - 1 ? 0 : fw ? 1475 : g.length === 3 ? 2004 : 1004;
    const late = seen.length ? seen.reduce((a, b) => a + b) / seen.length - (pause + more - 78) * pace : 0;   // under 0 it was a zero
    return { v: late < 0 ? 0 : 1, ask: Math.abs(late) < 60 && (fw || i < 2) };   // the third battery digit is only 0.01 V
  }));
  if (!fw) return out;
  const parts = [], size = [4, 4, 2, 2];                         // model, year, month, day, and sometimes a plus. A tapped flicker looks like an extra digit
  for (let g of out) for (;;) { const s = size[parts.length] || 9; parts.push(g.slice(0, s)); if (g.length <= s + 1) break; g = g.slice(s + 1); }
  const [model, year, month] = parts, date = parts.slice(1).flat(), zero = d => { if (d?.v < 2) { d.v = 0; d.ask = false; } };
  zero(model[0]); zero(year?.[1]); if (month?.[1]?.v > 2) zero(month[0]);
  const hit = KNOWN.find(k => k.length === date.length && date.every((d, i) => (d.v || 1) === (+k[i] || 1)));
  if (hit) date.forEach((d, i) => { d.v = +hit[i]; d.ask = false; });
  return parts;
}

let taps = [], blinked = [], quiet = false, quietTimer;
const isFw = () => blinked.some(g => g.length > 3), num = g => g.map(d => d.v).join('');
function openBlinks() {
  $('#blinkBox').innerHTML = `<form method="dialog"><h2>Read the blinks</h2>
    <p class="dim">Get your light blinking, then tap along, once per blink. From off, <b class="code">15C</b> is the firmware, <b class="code">3C</b> is the battery, and <b class="code">3C</b> then <b class="code">2C</b> is the temperature.</p>
    <button type="button" class="tap" id="tap"><b>${phone.matches ? 'Tap here' : 'Press space'}</b><span>once per blink, ignore the flickers</span></button>
    <div id="blinkOut" aria-live="polite"></div>
    <div class="row"><button class="go">Done</button><button type="button" class="ghost" data-act="blinksclear">Start over</button></div></form>`;
  clearBlinks(); if (!$('#blinkBox').open) $('#blinkBox').showModal(); $('#tap').focus();
}
function clearBlinks() { clearTimeout(quietTimer); taps = []; blinked = []; quiet = false; showBlinks(); }
function blinkTap(e) {
  if (e.timeStamp - taps.at(-1) > 6000) taps = [];
  taps.push(e.timeStamp); blinked = decode(taps); quiet = false; showBlinks();
  const pad = $('#tap'); pad.classList.add('lit'); setTimeout(() => pad.classList.remove('lit'), 110);
  clearTimeout(quietTimer); quietTimer = setTimeout(() => { quiet = true; showBlinks(); }, isFw() && blinked.length === 4 ? 3600 : 1700);
}
// the readings that are finished: while tapping, the last one is still being counted
function finished() { const size = blinked.some(g => g.length === 3) ? 3 : 2; return blinked.filter((g, i) => g.length === size && (quiet || i < blinked.length - 1)); }
function showBlinks() {
  const from = isFw() ? 0 : quiet && finished().length ? blinked.lastIndexOf(finished().at(-1)) : blinked.length - 1, shown = isFw() ? blinked : blinked.slice(from, from + 1), ask = quiet && shown.flat().some(d => d.ask);
  $('#blinkOut').innerHTML = blinked.length ? `<div class="digits">${shown.map((g, a) => `<span>${g.map((d, i) => `<span class="dg${quiet && d.ask ? ' ask' : ''}"><button type="button" data-cell="${from + a},${i}" data-d="1" aria-label="More">+</button><output>${d.v}</output><button type="button" data-cell="${from + a},${i}" data-d="-1" aria-label="Less">−</button></span>`).join('')}</span>`).join('')}</div>
    <div class="res">${ask ? '<p class="askline">Was the outlined one a very quick blink? Then it’s a 0. A normal one is a 1.</p>' : ''}${blinkResult()}</div>` : '';
}
function blinkResult() {
  if (isFw()) return quiet || blinked.length > 4 ? readFirmware() : '<span class="dim">Firmware. Keep going…</span>';
  const full = finished(), last = full.at(-1);
  if (!last) return `<span class="dim">${quiet ? 'That’s not a whole number yet. Keep going, it repeats.' : 'Counting…'}</span>`;
  const v = num(last), times = full.filter(g => num(g) === v).length;
  const again = `<span class="dim">${times > 1 ? `Read the same ${times} times.` : 'In Advanced mode it repeats, so you can tap along again to double-check.'}</span>`;
  return (last.length === 3 ? readVolts(v / 100) : `<span><b>${+v} °C</b>, how hot the light is</span>`) + again;
}
function readVolts(v) {
  const k = [...VOLTS].reverse().find(x => v >= +x[0] - .0001);
  if (v > 4.25 || v < 2.5) return `<span><b>${v.toFixed(2)} V</b> can’t be right</span>`;
  return `<span class="volt"><i style="background:${k ? LED[k[1]] : '#444'}"></i><span><b>${v.toFixed(2)} V</b>, ${k ? k[2] : 'empty'}<br><span class="dim">${k ? `the glow would be ${k[1]}` : 'charge it now'}</span></span></span>`;
}
function readFirmware() {
  const [model, y, m, d, plus] = blinked.map(num), day = `${y}-${m}-${d}`, when = new Date(`${day}T12:00`), fix = 'Fix a digit with + and −, or start over.';
  if (model !== '0283' && model !== '0284') return `<span><b>Model ${model}</b> isn’t a D4KC. ${fix}</span>`;
  if (!d) return `<span><b>Model ${model}</b>. Keep going, the date comes next.</span>`;
  if (day.length !== 10 || isNaN(when) || day < '2026-09-12') return `<span><b>Model ${model}</b>, but that date can’t be right. ${fix}</span>`;
  const first = day === '2026-09-12' && !plus, set = day < '2026-12-11' ? 'shipped' : 'latest';
  return `<span><b>${when.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}${plus ? ` +${plus}` : ''}</b>, model ${model}${model === '0284' ? ', the 32 W version' : ''}</span>
    <span class="dim">${first ? 'The very first release for this light. It has no breathing glows, so the glow presses on this page won’t match it.' : day === '2026-12-11' ? 'That’s the newest one this page knows.' : set === 'latest' ? 'Newer than this page knows. December is the closest.' : 'There’s a newer one, from 11 December 2026.'}</span>
    ${first ? '' : dev.version === set ? `<span class="okline">${TICK}<span>This page is set to it.</span></span>` : `<button type="button" class="ghost" data-dev="version" data-v="${set}">Set this page to it</button>`}`;
}
