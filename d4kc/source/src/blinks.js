// ---------- Read the blinks ----------
// You say what is blinking and tap along. Nobody taps in step with the light, so only the count matters: a pause that's long for this person starts a new number.
// A 0 is one very quick flash, so it gets counted as 1. Battery asks which it was, firmware works it out from the versions that exist.
const READ = {
  batt: { name: 'Battery', size: 3, wait: 2300, how: 'From off, <b class="code">3C</b>.', ok: v => v >= 250 && v <= 425 },
  temp: { name: 'Temperature', size: 2, wait: 1700, how: 'In Advanced mode, from off: <b class="code">3C</b>, then <b class="code">2C</b> while it blinks the battery.', ok: v => v < 86 },
  fw: { name: 'Firmware', wait: 3600, how: 'From off, <b class="code">15C</b>.' },
};
function countTaps(taps) {                                      // -> [{ n: taps, gap: the pause before it }, ...]
  const gaps = taps.slice(1).map((t, i) => t - taps[i]).sort((a, b) => a - b), usual = gaps[(gaps.length - 1) >> 1], far = usual < 900 ? clamp(usual * 1.6, 350, 900) : 680, out = [];
  taps.forEach((t, i) => { const gap = i ? t - taps[i - 1] : 0; if (i && gap < far) out.at(-1).n++; else out.push({ n: 1, gap }); });
  return out;
}
function countRounds(d, size) {                                 // -> [[3, 9, 4], ...]. The pause before a repeat is longer
  const gaps = d.slice(1).map(x => x.gap).sort((a, b) => a - b), usual = gaps[(gaps.length - 1) >> 2], out = [];
  d.forEach((x, i) => { if (!i || d.length > size && x.gap > usual * 1.6) out.push([]); out.at(-1).push(x.n); });
  return out.flatMap(g => g.length % size ? [g] : Array.from({ length: g.length / size }, (_, i) => g.slice(i * size, i * size + size)));
}
function readNumber(d, { size, ok }) {                          // the count you tapped most often, or else the last one
  const seen = {}; countRounds(d, size).forEach((g, i) => { const text = g.join(''); if (g.length === size && text.length === size && ok(+text)) { seen[text] ||= { text, times: 0 }; seen[text].times++; seen[text].last = i; } });
  const [top, next] = Object.values(seen).sort((a, b) => b.times - a.times || b.last - a.last);
  return top && { ...top, rival: next?.times === top.times ? next.text : '', ask: size === 3 && top.text[1] === '1' };
}
function readVersion(d) {                                       // the version that needs the fewest changes to what you tapped
  const dates = ['2026.09.12.12', '2026.09.12', '2026.10.26', '2026.12.11'].map(t => [t, 0]);   // out for this light. After those, any day up to today
  for (let t = Date.UTC(2026, 11, 12); t < Date.now(); t += 864e5) dates.push([new Date(t).toISOString().slice(0, 10).replace(/-/g, '.'), 2]);
  const skip = w => w ? 3 : 1, extra = n => n > 1 ? 3 : 1;       // a 0 is easy to miss, and a flicker is easy to tap
  const [top, next] = ['0283', '0284'].flatMap((m, k) => dates.map(([t, odds]) => [`${m}.${t}`, odds + k / 2])).map(([text, odds]) => {
    const want = [...text.replace(/\./g, '')].map(Number); let row = [0]; for (const w of want) row.push(row.at(-1) + skip(w));
    for (const { n } of d) { const now = [row[0] + extra(n)]; want.forEach((w, j) => now.push(Math.min(row[j] + Math.min(3, Math.abs(n - (w || 1))), row[j + 1] + extra(n), now[j] + skip(w)))); row = now; }
    return { text, cost: row.at(-1) + odds };
  }).sort((a, b) => a.cost - b.cost);
  return top.cost < 7 && { text: top.text, rival: next.cost - top.cost <= 1 ? next.text : '' };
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
  clearTimeout(quietTimer); const d = countTaps(taps); reading = (kind === 'fw' ? readVersion(d) : readNumber(d, READ[kind])) || {};
  blinked = reading.text ? reading.text.split('.').map(g => [...g].map(v => ({ v: +v }))) : []; showBlinks();
}
const tapped = () => { const d = countTaps(taps); return kind === 'fw' ? d.map(x => x.n) : countRounds(d, READ[kind].size).at(-1); };   // what you're on now
function showBlinks(tapping) {
  $$('.opt', $('#blinkBox')).forEach(b => b.setAttribute('aria-pressed', b.dataset.kind === kind)); $('#blinkHow').innerHTML = `${READ[kind].how} Then tap along. Late or uneven is fine, just leave a gap between the numbers.`;
  $('#blinkOut').innerHTML = `${tapping ? `<p class="dim">Counting… ${tapped().join(' ')}</p>` : ''}${blinked.length ? `<div class="digits">${blinked.map((g, a) => `<span>${g.map((d, i) => `<span class="dg"><button type="button" data-cell="${a},${i}" data-d="1" aria-label="More">+</button><output>${d.v}</output><button type="button" data-cell="${a},${i}" data-d="-1" aria-label="Less">−</button></span>`).join('')}</span>`).join('')}</div>` : ''}${blinked.length || reading && !tapping ? `<div class="res">${blinkResult()}</div>` : ''}`;
}
function blinkResult() {
  const { rival, ask, times } = reading, fw = kind === 'fw';
  if (!blinked.length) {
    const n = tapped(), so = `<b>${n.join(' ')}</b>`;
    if (n.length < (fw ? 10 : READ[kind].size)) return `<span>${so} so far. ${fw ? 'Keep going, or start over with 15 clicks.' : `There ${kind === 'batt' ? 'are three numbers' : 'are two numbers'}, so keep going. A 0 is one very quick flash, easy to miss.`}</span>`;
    return `<span>You tapped ${so}, and that’s not ${{ batt: 'a voltage this light can have', temp: 'a temperature it can have', fw: 'a version I know' }[kind]}. ${fw ? 'Click 15 times and go again.' : 'Tap the next round.'}</span>`;
  }
  const other = rival && `<p class="askline">Not sure, it could also be ${fw ? rival.replace('.', ', ').replace(/\.(\d\d)\.(\d\d)/, '-$1-$2').replace('.', ' +') : kind === 'temp' ? `${rival} °C` : `${(rival / 100).toFixed(2)} V`}. ${fw ? 'Go again' : 'Tap another round'} to check.</p>`;
  if (fw) return other + readFirmware();
  const v = +num(blinked[0]);
  return other + (ask ? `<p class="askline">Was the middle one a very quick flash? Then it’s a 0.</p><button type="button" class="ghost" data-cell="0,1" data-d="-1">Yes, make it 0</button>` : '')
    + (kind === 'batt' ? readVolts(v / 100) : `<span><b>${v} °C</b>, how hot the light is</span>`) + (rival || ask ? '' : `<span class="dim">${times > 1 ? `You tapped that ${times > 2 ? `${times} times` : 'twice'}.` : 'If it repeats, keep tapping to double-check.'}</span>`);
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
