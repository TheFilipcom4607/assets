// headless Chrome over CDP with its own empty profile. import { open } from './drive.mjs'
import { spawn } from 'child_process'; import fs from 'fs'; import os from 'os'; import path from 'path';
export async function open(file, { w = 1280, h = 860, dark = false, mobile = false, hash = '' } = {}) {
  const dir = fs.mkdtempSync(path.join(process.env.TMPDIR || os.tmpdir(), 'd4kc-'));
  const p = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-background-networking', '--mute-audio', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const url = await new Promise((r, j) => { let s = ''; p.stderr.on('data', d => { s += d; const m = s.match(/ws:\/\/\S+/); if (m) r(m[0]); }); setTimeout(() => j(new Error('chrome did not start')), 15000); });
  const port = url.match(/:(\d+)\//)[1], tabs = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => { ws.onopen = r; });
  let id = 0; const wait = {}, errors = [];
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id) { wait[d.id]?.(d); delete wait[d.id]; } else if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text); else if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') errors.push(d.params.args.map(a => a.description || a.value).join(' ')); };
  const cmd = (method, params = {}) => new Promise((r, j) => { const n = ++id; wait[n] = d => d.error ? j(new Error(method + ' ' + d.error.message)) : r(d.result); ws.send(JSON.stringify({ id: n, method, params })); });
  await cmd('Runtime.enable'); await cmd('Page.enable');
  const size = (W, H) => cmd('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile });
  await size(w, h); if (mobile) await cmd('Emulation.setTouchEmulationEnabled', { enabled: true });
  await cmd('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: dark ? 'dark' : 'light' }] });
  const js = async e => { const r = await cmd('Runtime.evaluate', { expression: `(async()=>{${e}})()`, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'eval'); return r.result.value; };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  await cmd('Page.navigate', { url: 'file://' + file + hash });
  for (let i = 0; i < 100; i++) { await sleep(60); if (await js('try{return !!live && !!live.x}catch{return false}')) break; }
  await sleep(500);
  const key = async (down, code = 'Space', k = ' ') => cmd('Input.dispatchKeyEvent', { type: down ? 'keyDown' : 'keyUp', code, key: k, windowsVirtualKeyCode: k === ' ' ? 32 : 0 });
  const where = async s => js(`const r=document.querySelector(${JSON.stringify(s)}).getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]`);
  const mouse = (type, [x, y]) => cmd('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
  return { cmd, js, sleep, size, errors, key, where, mouse,
    async click(s) { await js(`document.querySelector(${JSON.stringify(s)}).scrollIntoView({block:'center'})`); const at = await where(s); await mouse('mousePressed', at); await mouse('mouseReleased', at); await sleep(120); },
    async shot(name, full) { const r = await cmd('Page.captureScreenshot', { format: 'png', captureBeyondViewport: !!full }); fs.writeFileSync(new URL(`shots/${name}.png`, import.meta.url), Buffer.from(r.data, 'base64')); },
    async close() { try { await cmd('Browser.close'); } catch {} p.kill(); await sleep(200); fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }); } };
}
