// node plan.mjs <version> <shard> <shards> <random count>
import fs from 'fs'; import vm from 'vm';
const S = new URL('..', import.meta.url).pathname, [, , V, sh, of, N, sloppy] = process.argv;
const ctx = vm.createContext({ WebAssembly, Uint8Array, Uint16Array, console });
vm.runInContext(fs.readFileSync(S + 'src/engine.js', 'utf8') + fs.readFileSync(S + 'src/planner.js', 'utf8') + ';Object.assign(globalThis,{Light,plan,rehearse,FACTORY,PATTERNS,COLORS,toConfig})', ctx);
const { Light, plan, rehearse, FACTORY, PATTERNS, COLORS, toConfig } = ctx;
const mod = await WebAssembly.compile(fs.readFileSync(S + `host/build/${V}.wasm`));
let seed = 7 + +sh * 1000; const rnd = n => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return (seed >> 8) % n; };
const pick = a => a[rnd(a.length)];
const lv = () => 1 + rnd(150), values = {
  ui: ['simple', 'advanced'], style: [0, 1], smoothFloor: [1, 2, 9, 10, 11, 25, 40], smoothCeil: [60, 100, 120, 141, 150], smoothSpeed: [1, 2, 3, 4], stepFloor: [1, 5, 20, 30], stepCeil: [80, 110, 131, 150], steps: [1, 2, 3, 5, 9, 10, 12],
  turbo: [0, 1, 2], moonStay: [0, 1], fade: [0, 1], memory: ['auto', 'always', 'timer'], memLevel: [30, 50, 70, 90, 110], memMinutes: [1, 5, 10, 35, 60],
  channels: [[0], [0, 2], [0, 8], [0, 1, 2, 8], [0, 1, 2, 3, 4, 5, 6, 7], [0, 1, 2, 3, 4, 5, 6, 7, 8], [0, 7]], pattern: PATTERNS, color: COLORS[V].slice(0, -1), auxLow: [...Array(15).keys()], auxHigh: [...Array(15).keys()], lockPattern: PATTERNS, lockColor: COLORS[V].slice(0, -1),
  glow: [0, 1, 4, 10], auxOn: [0, 1, 2, 3], auxFrom: [-1, 0, 1, 20], auxBright: [-1, 0, 25, 60], blinkWith: [0, 1, 2, 5, 8], autolock: [0, 1, 5, 30], heat: [35, 45, 50, 55, 60, 65, 70], room: [null, 18, 21, 24, 30], voltFix: [-19, -10, -3, 0, 4, 10, 20],
  tac1: [1, 50, 120, 150, 151, 156], tac2: [1, 30, 99, 155], tac3: [10, 152, 153], beacon: [1, 2, 3, 5, 10, 20], strobe: [0, 1, 2, 3, 4, 5], simpleFloor: [1, 10, 20], simpleCeil: [90, 120, 150], simpleSteps: [1, 3, 5, 7], simpleTurbo: [0, 1, 2],
};
const jobs = [];
const base = { ...FACTORY, ui: 'advanced' };
for (const id in values) for (const v of values[id]) {
  jobs.push([{ ...base, [id]: v, ...(id.startsWith('mem') && id !== 'memory' ? { memory: id === 'memMinutes' ? 'timer' : 'always' } : {}) }, base, false]);
  jobs.push([{ ...base, [id]: v }, { ...base, ui: 'simple' }, false]);
  if (id !== 'ui') jobs.push([{ ...base, ui: pick(['unsure', 'simple', 'advanced']), [id]: v }, { ...base, ui: 'unsure' }, false]);
  jobs.push([{ ...base }, { ...base, [id]: v }, false]);
}
const random = () => { const p = { ...base }; const k = 1 + rnd(12); for (let i = 0; i < k; i++) { const id = pick(Object.keys(values)); p[id] = pick(values[id]); } const fl = p.style ? p.stepFloor : p.smoothFloor, ce = p.style ? p.stepCeil : p.smoothCeil; p.memLevel = Math.min(ce, Math.max(fl, p.memLevel)); return p; };
for (let i = 0; i < +N; i++) jobs.push([random(), { ...random(), room: null }, rnd(3) === 0]);
const off = []; let bad = 0, run = 0, steps = 0, worst = 0;
for (let i = +sh; i < jobs.length; i += +of) {
  const [want, before, fresh] = jobs[i];
  const temp = 14 + rnd(20);
  const l = new Light(mod); l.cv = 330 + rnd(85); await l.power(); l.temp = temp;
  const made = plan(want, before, V, fresh);
  if (sloppy) for (const st of made.steps) {            // press like a person: uneven clicks, holds up to 0.35 s off
    let shift = 0; const len = st.score.length;
    st.score.notes.forEach((n, j, a) => { const was = n.d, gap = a[j + 1] ? a[j + 1].t - n.t - n.d : 0;
      n.t += shift; n.d = !n.hold ? 60 + rnd(180) : n.ten ? 500 + rnd(500) : n.n === 13 ? n.d : Math.max(460, n.d - 350 + rnd(700)); let g = gap;
      if (gap && gap < 300) g = 60 + rnd(190); shift += n.d - was + g - gap; });
    st.score.length = len + shift + rnd(1500);
  }
  const miss = (await rehearse(l, made, before, V, fresh, i % 2)).filter(m => !(sloppy && m[0] === "manual_memory")); run++; steps += made.steps.length;
  if (want.room != null && l.cfg.therm_cal_offset !== want.room - temp) miss.push(['room', want.room - temp, l.cfg.therm_cal_offset]);
  if (want.memory !== 'auto' && made.steps.some(s => s.id === 'memLevel')) { const st = made.steps.find(s => s.id === 'memLevel'); off.push(l.cfg.manual_memory - st.level); }
  const len = made.steps.reduce((a, s) => a + s.score.length, 0); worst = Math.max(worst, len);
  const notOff = made.steps.length && l.state !== 'off' && !(l.state === 'povd') && !(l.state === 'lockout' && want.autolock);
  if (miss.length || notOff) { bad++; if (bad < 7) console.log(V, 'FAIL', notOff ? 'ended in ' + l.state : '', JSON.stringify(miss), '\n   want', JSON.stringify(Object.fromEntries(Object.entries(want).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(before[k])))), fresh ? 'fresh' : '', '\n   before', JSON.stringify(Object.fromEntries(Object.entries(before).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(base[k])))), '\n   ', made.steps.map(s => s.id + ':' + s.ended).join(' ')); }
}
console.log(V, `shard ${sh}: ${run} setups, ${steps} steps, ${bad} failed, longest ${(worst / 1000).toFixed(0)}s`);
console.log('   memory level miss: min', Math.min(...off), 'max', Math.max(...off), 'n', off.length);
process.exit(bad ? 1 : 0);
