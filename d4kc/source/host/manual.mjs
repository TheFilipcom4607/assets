import fs from 'fs'; import vm from 'vm';
const S = new URL('..', import.meta.url).pathname, V = process.argv[2];
const ctx = vm.createContext({ WebAssembly, Uint8Array, Uint16Array, console });
vm.runInContext(['engine', 'planner', 'manual'].map(f => fs.readFileSync(S + `src/${f}.js`, 'utf8')).join('\n') + ';Object.assign(globalThis,{Light,ENTRIES,entryParts,score,play,enter,FACTORY,STROBES})', ctx);
const { Light, ENTRIES, entryParts, score, play, enter, STROBES } = ctx;
const mod = await WebAssembly.compile(fs.readFileSync(S + `host/build/${V}.wasm`));
let bad = 0;
for (const mode in ENTRIES) for (const e of ENTRIES[mode]) {
  const l = new Light(mod); await l.power(); await l.run(5200); l.poke('simple_ui_active', e[3].simple ? 1 : 0); await enter(l, mode);
  const at = l.state === 'povd' ? l.under : l.state; if (at !== (mode === 'on' ? 'ramp' : mode)) { bad++; console.log('BAD start', mode, at); }
  if (e[3].color) { const s = score(entryParts(['1H', '', '', {}])); await play(l, s.notes, s.length); }
  const before = JSON.stringify(l.cfg), b = l.cfg, s = score(entryParts(e)); let lo = 999, hi = 0; const held = [];
  await play(l, s.notes, s.length, t => { const v = l.x.level(); lo = Math.min(lo, v); hi = Math.max(hi, v); if (t > s.notes.at(-1).t && t < s.notes.at(-1).t + s.notes.at(-1).d) held.push(v); });
  const a = l.cfg, changed = Object.keys(a).filter(k => JSON.stringify(a[k]) !== JSON.stringify(b[k])).map(k => `${k} ${JSON.stringify(b[k])}>${JSON.stringify(a[k])}`);
  const st = l.state === 'povd' ? l.under : l.state, want = e[3].to === 'on' ? 'ramp' : e[3].to, ok = st === want; if (!ok) bad++;
  console.log(ok ? 'ok ' : 'BAD', mode.padEnd(9), e[0].padEnd(4), e[1].padEnd(34), '->', st, `lvl ${lo}-${hi} end ${l.x.level()} heldmax ${Math.max(0, ...held)}`, l.x.sunset() ? 'sunset ' + l.x.sunset() : '', mode === 'strobe' || st === 'strobe' ? STROBES[l.x.strobe()] : '', changed.join(' '));
}
console.log(V, 'bad:', bad); process.exit(bad ? 1 : 0);
