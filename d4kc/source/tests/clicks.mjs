import { open } from './drive.mjs'; const p = await open(new URL('../../index.html', import.meta.url).pathname, { w: 1280, h: 860 });
const st = () => p.js("return [modeNow(), live.x.level(), view].join(' ')");
// freeze the page 60 ms out of every 120 while clicking, so presses land in slow frames
await p.js("window.Z=setInterval(()=>{const e=performance.now()+60;while(performance.now()<e);},120)");
const tap = async (n, ms = 40, gap = 60) => { for (let i = 0; i < n; i++) { p.key(true); await p.sleep(ms); p.key(false); await p.sleep(gap); } await p.sleep(900); };
const got = []; for (const [n, want] of [[1, 'on'], [4, 'lockout'], [3, 'off'], [3, 'batt'], [1, 'off'], [6, 'tactical'], [6, 'off'], [1, 'on'], [1, 'off'], [4, 'lockout'], [4, 'on']]) { await tap(n); const s = await st(); got.push((s.startsWith(want + ' ') && s.endsWith(want) ? 'ok ' : 'BAD ') + n + 'C -> ' + s); }
console.log(got.join('\n'), p.errors); await p.close();
