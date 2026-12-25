// The manual. Every entry is also a test: `to` is the mode the real firmware must end up in.
// p = presses (7H = press 7 times and hold the last), adv = Advanced interface only, ms = how long to hold in the demo
const MODES = {
  off: { name: 'Off', line: 'Where everything starts. The coloured LEDs may still be glowing.' },
  on: { name: 'On', line: 'Normal light. Hold to change brightness.' },
  lockout: { name: 'Locked', line: 'Safe for a pocket. The button only gives a tiny bit of light while you hold it.' },
  batt: { name: 'Battery check', line: 'Blinks the voltage: 3 blinks, 9 blinks, 5 blinks means 3.95 V.' },
  temp: { name: 'Temperature', line: 'Blinks how hot the light is, in °C.', adv: 1 },
  beacon: { name: 'Beacon', line: 'One flash every few seconds, at the brightness you last used.', adv: 1 },
  sos: { name: 'SOS', line: 'Three short, three long, three short, over and over.', adv: 1 },
  strobe: { name: 'Strobes and candle', line: 'Six animated modes. It remembers the last one you used.', adv: 1 },
  tactical: { name: 'Tactical', line: 'Light only while you hold, with three presets.', adv: 1 },
  momentary: { name: 'Momentary', line: 'Light only while you hold. Nothing else works, not even switching modes.', adv: 1 },
};

const ENTRIES = {
  off: [
    ['1C', 'Turn on', 'At the brightness you used last, or your saved one.', { to: 'on', main: 1 }],
    ['1H', 'Start at the lowest', 'Keep holding and it climbs. Let go early to stay low.', { to: 'on', ms: 1500, main: 1 }],
    ['2C', 'Straight to bright', 'Your highest normal level, not turbo.', { to: 'on', main: 1 }],
    ['2H', 'Full power while held', 'Turbo for as long as you hold. In Simple mode it’s your highest normal level.', { to: 'off', ms: 1200, main: 1 }],
    ['3C', 'Battery check', 'Blinks the voltage. In Simple mode it reads once and turns off, in Advanced it repeats.', { to: 'batt', tail: 6500, main: 1, read: 'batt' }],
    ['4C', 'Lock', 'Blinks once. 3 clicks unlock it.', { to: 'lockout', main: 1 }],
    ['3H', 'Strobes and candle', 'Opens whichever one you used last.', { to: 'strobe', adv: 1, ms: 700, tail: 2500 }],
    ['7C', 'Next glow pattern', 'Off, low, high, three kinds of breathing, three kinds of blinking.', { to: 'off', tail: 3500 }],
    ['7H', 'Next glow colour', 'Changes once a second while you hold. Let go on the one you like.', { to: 'off', ms: 3700, tail: 1500 }],
    ['8H', 'Glow brightness', 'Steps through 15 levels while you hold. Dim looks and bright looks are saved separately.', { to: 'off', adv: 1, ms: 5000, tail: 1200 }],
    ['5C', 'Momentary', 'Light only while held. The only way out is to loosen the tailcap.', { to: 'momentary', adv: 1 }],
    ['6C', 'Tactical', 'Three hold presets: bright, dim, strobe. 6 clicks to leave.', { to: 'tactical', adv: 1 }],
    ['10C', 'Go to Simple mode', 'Hides the risky and fiddly stuff. Good before lending it to someone.', { to: 'off', adv: 1 }],
    ['10H', 'Go to Advanced', 'From Simple, this opens everything. Already in Advanced, it opens the menu for Simple’s own brightness range.', { to: 'off', ms: 1000, simple: 1 }],
    ['13H', 'Factory reset', 'Keep holding about 4 seconds, until the flicker stops.', { to: 'off', ms: 4600, tail: 2500 }],
    ['15C', 'Firmware version', 'Blinks the model and date. 15 or more clicks, so no need to count exactly.', { to: 'version', tail: 9000, read: 'fw' }],
  ],
  on: [
    ['1C', 'Turn off', '', { to: 'off', main: 1 }],
    ['1H', 'Brighter', 'Let go and hold again within a second to go the other way. It blips at the top.', { to: 'on', ms: 1500, main: 1 }],
    ['2H', 'Dimmer', '', { to: 'on', ms: 1500, main: 1 }],
    ['2C', 'Turbo', 'Same again to go back to where you were.', { to: 'on', main: 1 }],
    ['4C', 'Lock', 'Works straight from on.', { to: 'lockout', main: 1 }],
    ['4H', 'Turbo while held', '', { to: 'on', adv: 1, ms: 1200 }],
    ['6C', 'Smooth or steps', 'Switches how holding changes the brightness.', { to: 'on', main: 1 }],
    ['5H', 'Sleep timer', 'Each blink while you hold adds 5 minutes. It fades down, then turns off.', { to: 'on', ms: 2600 }],
    ['3C', 'Next light colour', 'Only does this after you’ve added colours in the 9H menu. Before that, it switches smooth or steps like 6C.', { to: 'on' }],
    ['5C', 'Momentary', 'Light only while held. The only way out is to loosen the tailcap.', { to: 'momentary', adv: 1 }],
    ['10C', 'Save this brightness', 'From now on it always turns on like this.', { to: 'on', adv: 1 }],
    ['7H', 'Brightness menu', 'Lowest, highest, and speed or number of steps.', { to: 'on', adv: 1, ms: 2500, tail: 4500, menu: ['Lowest level: click the level', 'Highest level: click 151 minus the level', 'Smooth: ramp speed 1 to 4. Steps: how many'] }],
    ['9H', 'Light colours menu', 'Choose which coloured LEDs 3 clicks can switch to. 1 click adds, no click removes.', { to: 'on', adv: 1, ms: 2500, tail: 4500, menu: ['Main light', 'Any colour (hold 3 to change it)', 'Red', 'Yellow', 'Green', 'Cyan', 'Blue', 'Purple', 'White'] }],
    ['10H', 'Memory and turbo menu', 'Start-up brightness, turbo style, fading.', { to: 'on', adv: 1, ms: 2500, tail: 4500, menu: ['Forget the saved brightness, remember the last one again', 'Minutes until it goes back to the saved brightness (0: always)', 'Hold from off: 0 climbs, 1 stays low', 'Double click: 0 highest level, 1 turbo, 2 highest, or turbo if it’s already there', 'Fading: 0 off, 1 on'] }],
  ],
  lockout: [
    ['1H', 'A little light', 'Your lowest level, only while held.', { to: 'lockout', ms: 1000, main: 1 }],
    ['2H', 'A bit more light', 'The higher of your two lowest levels, or your saved brightness.', { to: 'lockout', ms: 1000, main: 1 }],
    ['3C', 'Unlock', 'Goes to off.', { to: 'off', main: 1 }],
    ['4C', 'Unlock and turn on', '', { to: 'on', main: 1 }],
    ['4H', 'Unlock at the lowest level', 'Handy at night.', { to: 'on', ms: 700, main: 1 }],
    ['5C', 'Unlock at the highest level', '', { to: 'on', main: 1 }],
    ['7C', 'Next glow pattern when locked', 'Separate from the off glow, so you can tell them apart.', { to: 'lockout', tail: 3500 }],
    ['7H', 'Next glow colour when locked', '', { to: 'lockout', ms: 3700, tail: 1500 }],
    ['10H', 'Auto-lock menu', 'Click the number of minutes, or nothing to switch it off.', { to: 'lockout', adv: 1, ms: 1100, tail: 4500, menu: ['Minutes until it locks itself (0: never)'] }],
  ],
  batt: [
    ['1C', 'Turn off', '', { to: 'off', main: 1 }],
    ['1H', 'Show it as a colour instead', 'The front LEDs show the charge as a colour. Same again to go back to blinking.', { to: 'batt', ms: 800, tail: 2500, main: 1 }],
    ['2C', 'On to temperature', 'Then beacon, then SOS, then back here.', { to: 'temp', adv: 1, tail: 4000 }],
    ['3C', 'Blink with another LED', 'Red is easier on the eyes at night.', { to: 'batt', adv: 1, tail: 5000 }],
    ['8H', 'Brightness of the colour display', 'Only works while it’s showing a colour.', { to: 'batt', adv: 1, ms: 4500, color: 1 }],
    ['7H', 'Battery and glow menu', '', { to: 'batt', adv: 1, ms: 2500, tail: 4500, menu: ['Reading correction: 20 is none, 21 is +0.01 V, 19 is −0.01 V', 'Seconds of battery colour after switching off', 'Dim side glow while on, from this level minus 1 (0: never)', 'Bright side glow while on, from this level minus 1 (0: never)', 'Glow while on: 0 none, 1 button, 2 front, 3 both'] }],
  ],
  temp: [
    ['1C', 'Turn off', '', { to: 'off', main: 1 }],
    ['2C', 'On to the beacon', '', { to: 'beacon', tail: 3000, main: 1 }],
    ['7H', 'Temperature menu', '', { to: 'temp', ms: 2500, tail: 4500, menu: ['What the temperature is right now', 'Heat limit: click the limit minus 29 (21 clicks for 50 °C)'] }],
  ],
  beacon: [
    ['1C', 'Turn off', '', { to: 'off', main: 1 }],
    ['1H', 'Set the gap', 'It blinks once a second while you hold. Let go after as many blinks as you want seconds.', { to: 'beacon', ms: 3700, tail: 7000, main: 1 }],
    ['2C', 'On to SOS', '', { to: 'sos', tail: 6000, main: 1 }],
  ],
  sos: [
    ['1C', 'Turn off', '', { to: 'off', main: 1 }],
    ['2C', 'Back to battery check', '', { to: 'batt', tail: 5000, main: 1 }],
  ],
  strobe: [
    ['1C', 'Turn off', '', { to: 'off', main: 1 }],
    ['2C', 'Next one', 'Party, tactical, police, lightning, candle, bike.', { to: 'strobe', tail: 2500, main: 1 }],
    ['4C', 'Previous one', '', { to: 'strobe', tail: 2500, main: 1 }],
    ['1H', 'Faster or brighter', 'Strobes get faster, candle and bike get brighter.', { to: 'strobe', ms: 1500, tail: 1500, main: 1 }],
    ['2H', 'Slower or dimmer', '', { to: 'strobe', ms: 1500, tail: 1500, main: 1 }],
    ['5H', 'Sleep timer, candle only', 'Each blink adds 5 minutes, then it sputters out.', { to: 'strobe', ms: 1600, tail: 1500 }],
    ['5C', 'Strobe while held', 'Momentary mode with this strobe. The only way out is to loosen the tailcap.', { to: 'momentary' }],
  ],
  tactical: [
    ['1H', 'Preset 1', 'Bright, unless you’ve changed it.', { to: 'tactical', ms: 1000, main: 1 }],
    ['2H', 'Preset 2', 'Dim.', { to: 'tactical', ms: 1000, main: 1 }],
    ['3H', 'Preset 3', 'Strobe.', { to: 'tactical', ms: 1000, main: 1 }],
    ['6C', 'Leave', 'Back to off.', { to: 'off', main: 1 }],
    ['7H', 'Presets menu', 'Click a brightness level, or 151 to 156 for a strobe. The settings maker is easier.', { to: 'tactical', ms: 2500, tail: 4500, menu: ['Preset 1', 'Preset 2', 'Preset 3'] }],
  ],
  momentary: [
    ['1H', 'Light while held', '', { to: 'momentary', ms: 1000, main: 1 }],
  ],
};
const entryParts = ([p, name, , x]) => { const n = parseInt(p), hold = p.endsWith('H'); return [hold ? tapHold(n, x.ms || 800, name, '', { wait: x.tail ?? 1500 }) : tap(n, name, '', x.tail ?? 1500)]; };

// How to get a fresh virtual light into each mode (Advanced interface, default settings)
const WAY_IN = { off: [], on: ['1C'], lockout: ['4C'], batt: ['3C'], temp: ['3C', '2C'], beacon: ['3C', '2C', '2C'], sos: ['3C', '2C', '2C', '2C'], strobe: ['3H'], tactical: ['6C'], momentary: ['5C'] };

async function play(light, notes, length, watch, step = 15) {
  let t = 0;
  const to = async end => { while (t < end - 0.01) { const d = Math.min(step, end - t); await light.run(d); t += d; if (watch) watch(t); } };
  for (const n of notes) { await to(n.t); light.button(true); await to(n.t + n.d); light.button(false); }
  await to(length);
}
async function enter(light, mode) {
  for (const p of WAY_IN[mode]) { const s = score(entryParts([p, '', '', { ms: 600, tail: 900 }])); await play(light, s.notes, s.length); }
}
